// Orders that use no card: marching between strongpoints, and digging in.
import { CARDS, GUNS } from '../data/cards.js';
import { RULES, POINTS } from '../data/strongpoints.js';
import { pointInfo, isOpen, other, serve } from './state.js';
import { sweep } from './combat.js';
import { log } from './logger.js';

// Units march along the lines drawn on the map. Isabelle has none: it is cut off.
export const neighbours = id => POINTS.filter(x => x.id !== id && (pointInfo(id).after.includes(x.id) || x.after.includes(id))).map(x => x.id);
const POOL = { F: 'ammo', V: 'supply' };
const WHO = { F: 'French', V: 'Viet Minh' };

// Leaving a fight costs more, and men are hit on the way out.
export function moveCost(p, side) {
  // Distant guns do not pin men in place.
  const engaged = p[other(side)].some(u => !GUNS.includes(u.id));
  return { engaged, cost: engaged ? RULES.moveEngaged : RULES.moveCost, loss: engaged ? RULES['moveLoss' + side] : 0 };
}

// Where one unit can march this turn.
export function moveOptions(state, p, side, index) {
  const unit = p[side][index];
  if (state.over || !unit || unit.entered === state.turn || unit.moved === state.turn || unit.stun === state.turn) return [];
  if (state[POOL[side]] < moveCost(p, side).cost) return [];
  return neighbours(p.id).map(id => state.points.find(x => x.id === id))
    .filter(to => to[side].length < 3 && (side === 'F' || to.owner === 'V' || isOpen(state, to.id)));
}

export function march(state, p, side, index, toId) {
  const to = moveOptions(state, p, side, index).find(x => x.id === toId);
  if (!to) return 'That unit cannot march there.';
  const { engaged, cost, loss } = moveCost(p, side);
  const [unit] = p[side].splice(index, 1);
  serve(state, p, unit);
  unit.moved = state.turn;
  if (engaged) {
    unit.stun = unit.marched = state.turn;
    unit.hp = Math.max(1, unit.hp - loss);
    if (side === 'F') state.retreats = (state.retreats || 0) + 1;
  }
  state[POOL[side]] -= cost;
  to[side].push(unit);
  serve(state, to, unit);
  if (to.claim && to.claim.side !== side) to.claim = null;
  const label = unit.hidden && state.me !== side ? 'A face-down unit' : CARDS[unit.id].name;
  log(state, `${WHO[side]} orders`, `${label} ${engaged ? 'falls back' : 'marches'} from ${pointInfo(p.id).name} to ${pointInfo(to.id).name} (cost ${cost}${engaged ? `, ${unit.hp}/${unit.maxHp} HP` : ''}).`,
    { point: to.id, from: p.id, fx: 'march', move: side });
  const flare = to.traps.indexOf('trap');
  if (side === 'V' && flare >= 0) {
    to.traps.splice(flare, 1);
    sweep(state, to, 'V', 3, 'Trip-Flares');
  }
  return '';
}

// An order that is always to hand: spend Ammo to fill sandbags, once a turn.
export const canDig = (state, p) => !state.over && state.dug !== state.turn && p.owner === 'F' && p.F.length > 0
  && p.def < RULES.maxDef && state.ammo >= RULES.digCost;

export function digIn(state, p) {
  if (!canDig(state, p)) return 'Your men cannot dig in there now.';
  p.def += 1;
  state.ammo -= RULES.digCost;
  state.dug = state.turn;
  log(state, 'French orders', `The garrison digs in at ${pointInfo(p.id).name}: +1 Defences (${p.def} now, cost ${RULES.digCost} Ammo).`, { point: p.id, fx: 'block' });
  return '';
}

const value = u => CARDS[u.id].cost + u.hp / 2;
const attack = units => units.reduce((n, u) => n + (u.hidden ? 2 : u.atk), 0);

// Every march open to a side right now.
const moves = (state, side) => state.points.flatMap(p => p[side].flatMap((u, index) =>
  moveOptions(state, p, side, index).map(to => ({ p, to, u, index }))));

function frenchMoveScore(state, { p, to, u }) {
  const open = isOpen(state, to.id);
  const engaged = p.V.length > 0;
  const spare = !engaged && (p.F.length >= 2 || !isOpen(state, p.id) || p.owner === 'V');
  if (to.owner === 'V') return spare && attack(to.F) + u.atk >= to.V.reduce((n, x) => n + x.hp, 0) / 2 ? 5 + u.atk : 0;
  // Pull a wounded veteran out of a crumbling position.
  if (engaged) {
    if (p.hp > 1 || u.hp >= u.maxHp || p.id === 'claudine') return 0;
    return value(u) + (to.id === 'claudine' ? 3 : 0) + (to.F.length ? 0 : 2) - 1;
  }
  if (!spare) return 0;
  if (!to.F.length && open) return 7 + u.atk / 2;
  if (to.id === 'claudine' && to.V.length) return 7 + u.atk - to.F.length;
  if (to.V.length > to.F.length) return 5 + u.atk / 2 - to.F.length;
  return 0;
}

function vietMoveScore(state, plan, { p, to, u }) {
  const engaged = p.F.length > 0;
  if (to.owner === 'V') {
    // A stepping stone towards the command post.
    const nearer = !engaged && neighbours(to.id).includes('claudine') && !neighbours(p.id).includes('claudine') && isOpen(state, 'claudine');
    return nearer ? 5 : to.F.length && !to.V.length ? 6 : 0;
  }
  let score = (plan.targets.includes(to.id) ? 3 : 0) + (to.id === 'claudine' ? 8 : 0) - to.V.length * 1.5;
  if (!to.F.length && !GUNS.includes(u.id)) score += 6;
  if (GUNS.includes(u.id) && !to.F.length) return 0;
  if (engaged) return to.id === 'claudine' || !to.F.length || p.V.length >= 3 ? score - 2 : 0;
  return score + (p.owner === 'V' ? 4 : 1) - (pointInfo(p.id).after.length ? 2 : 0);
}

// The computer marches its best candidates one at a time, keeping something back for cards.
export function aiMarch(state, side, plan) {
  for (let n = 0; n < 4; n++) {
    const best = moves(state, side)
      .map(m => ({ ...m, score: side === 'F' ? frenchMoveScore(state, m) : vietMoveScore(state, plan, m) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best || best.score < 4) return;
    if (state[POOL[side]] - moveCost(best.p, side).cost < (side === 'F' ? 1 : 0)) return;
    march(state, best.p, side, best.index, best.to.id);
  }
}

export function aiDig(state) {
  const best = state.points.filter(p => canDig(state, p) && p.V.length)
    .sort((a, b) => (b.id === 'claudine') - (a.id === 'claudine') || a.def - b.def)[0];
  if (best && state.ammo >= RULES.digCost + 1) digIn(state, best);
}
