// Orders ("yomi"): once a turn the Viet Minh name a main effort, and both sides secretly choose how to fight there.
// Each order beats one of the other side's, loses to one and is even with the third. The stakes are not equal
// and grow with the men on the ground, so the right choice depends on the board and on what the enemy tends to do.
import { GUNS } from '../data/cards.js';
import { isHQ, RULES } from '../data/strongpoints.js';
import { pointInfo, isOpen, draw } from './state.js';
import { log } from './logger.js';
import { takes } from './level.js';

export const ORDERS = {
  V: { rush: { name: 'Rush', cost: 0 }, bombard: { name: 'Bombard', cost: 2 }, infiltrate: { name: 'Infiltrate', cost: 1 } },
  F: { stand: { name: 'Stand to', cost: 1 }, cover: { name: 'Close up', cost: 0 }, sortie: { name: 'Sortie', cost: 0 } },
};
const DEFAULT = { V: 'rush', F: 'cover' };
const WHO = { F: 'French', V: 'Viet Minh' };
const pool = side => (side === 'F' ? 'ammo' : 'supply');
const infantry = units => units.filter(u => !GUNS.includes(u.id) && u.atk > 0).length;

// Who comes out ahead: 'V', 'F' or '' for an even exchange.
const WINNER = {
  rush: { stand: 'F', cover: 'V', sortie: '' },
  bombard: { stand: 'V', cover: '', sortie: 'F' },
  infiltrate: { stand: '', cover: 'F', sortie: 'V' },
};
export const winner = (v, f) => WINNER[v][f];

// The size of each effect with n attackers and m defenders.
export const stakes = (n, m) => ({ charge: Math.min(3, n), killing: Math.min(5, m + 2) });

export function effect(v, f, n, m) {
  const s = stakes(n, m);
  return {
    rush: { stand: `French fire +${s.killing}`, cover: `Assault +${s.charge}`, sortie: 'A straight fight' },
    bombard: { stand: '1 damage to every French unit there', cover: 'French lose 1 Defences but draw a card', sortie: '2 damage to every Viet unit there, saps −1' },
    infiltrate: { stand: 'A straight fight', cover: '2 damage to every attacker, and French draw a card', sortie: 'French trenches −1, saps +1, front unit takes 2' },
  }[v][f];
}

// What each side gets out of one pairing, split by side, for the order picker. '' means nothing.
export function gains(v, f, n, m) {
  const s = stakes(n, m);
  return {
    rush: { stand: { F: `French fire +${s.killing} at the assault`, V: '' }, cover: { F: '', V: `Assault +${s.charge}` }, sortie: { F: '', V: '' } },
    bombard: { stand: { F: '', V: '1 damage to every French unit there' }, cover: { F: 'Draw a card', V: 'French lose 1 Defence' }, sortie: { F: '2 damage to every Viet Minh unit there, saps −1', V: '' } },
    infiltrate: { stand: { F: '', V: '' }, cover: { F: '2 damage to every attacker, and draw a card', V: '' }, sortie: { F: '', V: 'French trenches −1, saps +1, French front unit takes 2' } },
  }[v][f];
}

// What a side may order: it must be able to pay, and a sortie needs infantry to send.
export function legal(state, side, p) {
  const paid = state.effort?.[side.toLowerCase()];
  const funds = state[pool(side)] + (paid ? ORDERS[side][paid].cost : 0);
  return Object.keys(ORDERS[side]).filter(k => ORDERS[side][k].cost <= funds && (k !== 'sortie' || infantry(p.F) > 0));
}

const effortPoint = state => state.points.find(p => p.id === state.effort?.point);

// Sets or changes one side's order. The price of the old one comes back.
export function order(state, side, key) {
  const p = effortPoint(state), k = side.toLowerCase();
  if (!p) return 'No main effort has been named.';
  if (!legal(state, side, p).includes(key)) return 'That order cannot be given now.';
  if (state.effort[k]) state[pool(side)] += ORDERS[side][state.effort[k]].cost;
  state[pool(side)] -= ORDERS[side][key].cost;
  state.effort[k] = key;
  return '';
}

export function nameEffort(state, pointId) {
  const p = state.points.find(x => x.id === pointId);
  if (p.owner !== 'F' || !isOpen(state, p.id)) return 'The main effort must fall on a French strongpoint open to assault.';
  if (state.effort) {
    if (state.effort.v) state.supply += ORDERS.V[state.effort.v].cost;
    if (state.effort.f) state.ammo += ORDERS.F[state.effort.f].cost;
  }
  state.effort = { point: pointId, v: null, f: null };
  log(state, 'Viet Minh orders', `The Viet Minh are massing against ${pointInfo(pointId).name}: their main effort this turn.`, { point: pointId, fx: 'warn' });
  return '';
}

// How good each pairing is for the Viet Minh, judged from what both sides can see.
function value(v, f, p) {
  const n = Math.max(2, infantry(p.V)), m = Math.max(1, p.F.length), s = stakes(n, m);
  const gain = {
    rush: { stand: -1.5 * s.killing, cover: 1.5 * s.charge, sortie: 0 },
    bombard: { stand: 1.2 * m, cover: p.def ? 1 : 0, sortie: -(1.5 * n + 1) },
    infiltrate: { stand: 0, cover: -2 * n, sortie: 3 + (p.hp ? 1.5 : 0) },
  }[v][f];
  // A garrison that closes up and is not rushed also gets a card.
  const card = f === 'cover' && v !== 'rush' ? 1.5 : 0;
  // A read also pays stores and changes when the next positions open.
  const won = winner(v, f), read = won === 'V' ? 2.5 + 0.7 * ORDERS.V[v].cost : won === 'F' ? -(2.5 + 0.7 * ORDERS.F[f].cost) : 0;
  return gain - card - 0.7 * ORDERS.V[v].cost + 0.7 * ORDERS.F[f].cost + read;
}

// The best mix against a thinking opponent, found by letting both sides answer each other many times.
export function balance(rows, cols, score) {
  const r = rows.map(() => 0), c = cols.map(() => 0);
  const rv = rows.map(() => 0), cv = cols.map(() => 0);
  let i = 0, j = 0;
  for (let k = 0; k < 400; k++) {
    r[i]++; c[j]++;
    rows.forEach((row, x) => { rv[x] += score(row, cols[j]); });
    cols.forEach((col, y) => { cv[y] += score(rows[i], col); });
    i = rv.indexOf(Math.max(...rv));
    j = cv.indexOf(Math.min(...cv));
  }
  return { rows: r.map(n => n / 400), cols: c.map(n => n / 400) };
}

// How often each order has been seen this battle.
export function seen(state, side) {
  const count = Object.fromEntries(Object.keys(ORDERS[side]).map(k => [k, 0]));
  (state.orders || []).forEach(o => { count[o[side.toLowerCase()]]++; });
  return count;
}

// The computer mostly plays the balanced mix, and leans a little against what the enemy has shown.
// It never looks at the order the player has given.
function choose(state, side, p) {
  const rows = legal({ ...state, effort: state.effort }, 'V', p), cols = legal(state, 'F', p);
  const mine = side === 'V' ? rows : cols.length ? cols : [DEFAULT.F];
  const mix = balance(rows.length ? rows : [DEFAULT.V], cols.length ? cols : [DEFAULT.F], (v, f) => value(v, f, p));
  let weights = side === 'V' ? mix.rows : mix.cols;
  const foe = side === 'V' ? 'F' : 'V', count = seen(state, foe), total = Object.values(count).reduce((a, b) => a + b, 0);
  if (total >= 2) {
    const answer = mine.map(a => Object.entries(count).reduce((sum, [b, n]) => sum + n / total * (side === 'V' ? value(a, b, p) : -value(b, a, p)), 0));
    const best = answer.indexOf(Math.max(...answer));
    weights = weights.map((w, x) => 0.7 * w + (x === best ? 0.3 : 0));
  }
  let left = Math.random() * weights.reduce((a, b) => a + b, 0);
  return mine[weights.findIndex(w => (left -= w) < 0)] || DEFAULT[side];
}

export function aiOrder(state, side) {
  const p = effortPoint(state);
  if (!p || state.effort[side.toLowerCase()]) return;
  const any = Object.keys(ORDERS[side]);
  order(state, side, takes(state, side) ? choose(state, side, p) : any[Math.floor(Math.random() * any.length)]);
}

// The computer's Viet Minh name their main effort as the turn opens: where their men are, or where the line is thinnest.
export function declareEffort(state) {
  state.effort = null;
  if (!state.yomi || state.over) return;
  const open = state.points.filter(p => p.owner === 'F' && isOpen(state, p.id));
  const weight = p => 3 * Math.min(4, infantry(p.V)) + p.sap + (isHQ(p.id) ? 4 : 0)
    - p.F.reduce((n, u) => n + u.hp, 0) / 6 - p.def / 2 + Math.random() * 3;
  // Where there are defenders. With none in reach (as on the first turn) any position not already falling.
  const manned = open.filter(p => p.F.length);
  // The first night's blow falls on Béatrice.
  const first = state.turn === 1 && open.find(p => p.id === 'beatrice' && p.V.length);
  const target = first || (manned.length ? manned : open.filter(p => !p.claim)).map(p => [weight(p), p]).sort((a, b) => b[0] - a[0])[0]?.[1];
  if (!target) return;
  nameEffort(state, target.id);
  aiOrder(state, 'V');
}

// Both orders are shown as the assault goes in. Returns them, or null if there is nothing to settle here.
export function reveal(state, p, n = 0) {
  if (!state.yomi || state.effort?.point !== p.id || state.effort.done) return null;
  if (!state.effort.v) state.effort.v = DEFAULT.V;
  // The computer's French answer now, from the board alone.
  if (state.me === 'V') aiOrder(state, 'F');
  const v = state.effort.v, f = state.effort.f || DEFAULT.F, win = winner(v, f);
  state.effort.done = true;
  (state.orders ||= []).push({ turn: state.turn, point: p.id, v, f, win });
  log(state, 'Orders', `Orders revealed at ${pointInfo(p.id).name}: Viet Minh ${ORDERS.V[v].name}, French ${ORDERS.F[f].name}. ${win ? `${WHO[win]} read it right` : 'An even exchange'}.`,
    { point: p.id, fx: 'warn', orders: { v, f, win }, effect: effect(v, f, n, p.F.length) });
  if (win) {
    // Stores: the side that read it right gets its order paid back and a little more.
    const back = ORDERS[win][win === 'F' ? f : v].cost, extra = win === 'F' ? RULES.readAmmo : RULES.readSupply;
    state[pool(win)] += back + extra;
    if (win === 'F') state.ammo = Math.min(RULES.ammoCap, state.ammo);
    log(state, 'Orders', `${WHO[win]} stores: the order is paid back and ${extra} ${win === 'F' ? 'Ammo' : 'supply'} more comes in.`, { point: p.id, fx: 'drop' });
    // Access: a Viet Minh read lets them push on from here without the usual pause; a French read keeps the
    // positions behind it shut a turn longer. Either lasts if the position falls within two turns.
    if (win === 'V') p.readV = state.turn; else p.readF = state.turn;
    log(state, 'Orders', win === 'V' ? `If ${pointInfo(p.id).name} falls in the next two turns, the positions behind it open at once.`
      : `If ${pointInfo(p.id).name} falls in the next two turns, the positions behind it stay shut a turn longer.`, { point: p.id });
  }
  // Keeping their heads down pays later: a garrison that is not rushed uses the pause.
  if (f === 'cover' && v !== 'rush') {
    const held = state.hands.F.length;
    draw(state, 'F', 1);
    if (state.hands.F.length > held) log(state, 'Orders', `The garrison at ${pointInfo(p.id).name} stayed under cover and used the lull: the French draw 1 card.`, { point: p.id, fx: 'drop' });
  }
  return { v, f, win };
}

// An order with no assault to settle it is still shown, and its price is spent.
export function closeOrders(state) {
  if (!state.yomi || !state.effort) return;
  if (!state.effort.done) {
    const { point, v, f } = state.effort;
    log(state, 'Orders', `No assault reaches ${pointInfo(point).name}: the orders come to nothing (Viet Minh ${ORDERS.V[v || DEFAULT.V].name}, French ${ORDERS.F[f || DEFAULT.F].name}).`, { point });
  }
  state.effort = null;
}
