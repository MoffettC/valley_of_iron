// The second ability on every card: once a turn each side may play a card for it instead of the printed text.
import { CARDS, RANGED, GUNS, SHELLING, contested, CONTESTED_ONLY } from '../data/cards.js';
import { SECONDS } from '../data/seconds.js';
import { RULES, isHQ } from '../data/strongpoints.js';
import { take, draw, addAmmo, isOpen, other, pointInfo, room } from './state.js';
import { neighbours, overrun } from './retreat.js';
import { hit, sweep, absorb, cleanUp, pushSaps } from './combat.js';
import { weatherBlock } from './effects.js';
import { log } from './logger.js';

const WHO = { F: 'French', V: 'Viet Minh' };
const POOL = { F: 'ammo', V: 'supply' };
export const hasSecond = (state, side) => state.seconded?.[side] === state.turn;
const hurt = units => units.some(u => u.hp < u.maxHp);

// Whether one effect would do anything at this strongpoint.
// Call up the reserve: the strongest unit at another Claudine position that has not moved, for a French position with room.
function reserveUnit(state, p) {
  if (p.owner !== 'F' || p.F.length >= room(p, 'F')) return null;
  return state.points.filter(x => isHQ(x.id) && x !== p && x.owner === 'F')
    .flatMap(from => from.F.filter(u => !u.hidden && u.atk > 0 && u.moved !== state.turn && u.stun !== state.turn).map(u => ({ u, from })))
    .sort((a, b) => b.u.atk - a.u.atk)[0] || null;
}

function works(state, side, id, p, { kind }) {
  const mine = p[side], theirs = p[other(side)];
  if (kind === 'draw') return true;
  if (kind === 'pool') return side === 'V' || state.ammo < RULES.ammoCap;
  if (kind === 'drain') return state.ammo > 0;
  if (kind === 'heal') return hurt(mine);
  if (kind === 'march') return mine.some(u => u.moved === state.turn || u.entered === state.turn);
  // Somewhere to fall back to: a strongpoint next door that is still held and has room.
  if (kind === 'callup') return !!reserveUnit(state, p);
  if (kind === 'withdraw') return mine.length > 0 && neighbours(p.id).some(to => {
    const q = state.points.find(x => x.id === to);
    return q.owner === 'F' && q.F.length < room(q, 'F');
  });
  // Guns and aircraft reach anywhere. Everything else needs ground that can be got at.
  const reach = RANGED.includes(id) || (p.owner === 'F' && (side === 'F' || isOpen(state, p.id)));
  if (!reach) return false;
  if (kind === 'shot' || kind === 'volley') return theirs.length > 0;
  if (p.owner !== 'F') return false;
  if (kind === 'raid') return p.sap > 0 && !p.V.some(u => u.id === 'd308');
  if (kind === 'works') return p.def < RULES.maxDef;
  if (kind === 'shore') return p.hp < p.maxHp;
  if (kind === 'dig') return p.sap < p.maxSap;
  if (kind === 'breach') return p.def > 0;
  return p.hp > 0;
}

// Returns why the second ability cannot be used here, or an empty string.
export function secondBlocked(state, id, p) {
  const side = CARDS[id].side, s = SECONDS[id];
  if (!s || !RULES.secondMax) return 'This card has no second ability.';
  if (state.over) return 'The game is over.';
  if (hasSecond(state, side)) return 'Only one second ability a turn.';
  if (state[POOL[side]] < RULES.secondCost) return side === 'F' ? 'Not enough Ammo.' : 'Not enough supply.';
  if (weatherBlock(state, id)) return weatherBlock(state, id);
  if (RULES.shellContested && SHELLING.includes(id) && !contested(p)) return CONTESTED_ONLY;
  if (!s.effects.some(e => works(state, side, id, p, e))) return `${s.name} would do nothing here.`;
  return '';
}

const APPLY = {
  raid: (state, side, p, n) => pushSaps(state, p, n),
  dig: (state, side, p, n) => pushSaps(state, p, -n),
  works: (state, side, p, n) => { p.def = Math.min(RULES.maxDef, p.def + n); },
  breach: (state, side, p, n) => { p.def = Math.max(0, p.def - n); },
  shore: (state, side, p, n) => { p.hp = Math.min(p.maxHp, p.hp + n); },
  wreck: (state, side, p, n) => { p.hp = Math.max(0, p.hp - n); },
  heal: (state, side, p, n) => p[side].forEach(u => { u.hp = Math.min(u.maxHp, u.hp + n); }),
  // Viet Minh fire has to get through the Defences first, like any shelling.
  shot(state, side, p, n) {
    const stopped = side === 'V' ? Math.min(p.def, n) : 0;
    if (stopped) absorb(state, 'Card effects', p, stopped);
    if (n > stopped) hit(state, 'Card effects', p, p[other(side)].slice(0, 1), n - stopped, 'Aimed fire');
  },
  volley(state, side, p, n) {
    const stopped = side === 'V' ? Math.min(p.def, n * p.F.length) : 0;
    if (stopped) absorb(state, 'Card effects', p, stopped);
    if (side === 'F' || !stopped) sweep(state, p, other(side), n, 'Harassing fire');
  },
  draw: (state, side, p, n) => draw(state, side, n),
  pool: (state, side, p, n) => { if (side === 'F') addAmmo(state, n); else state.supply += n; },
  drain: (state, side, p, n) => addAmmo(state, -n),
  march: (state, side, p) => p[side].forEach(u => { delete u.moved; delete u.entered; }),
  withdraw(state, side, p) { p.withdraw = state.turn; APPLY.march(state, side, p); },
  callup(state, side, p) {
    const pick = reserveUnit(state, p);
    if (!pick) return;
    pick.from.F.splice(pick.from.F.indexOf(pick.u), 1);
    pick.u.moved = state.turn;
    p.F.push(pick.u);
    log(state, 'Card effects', `${CARDS[pick.u.id].name} come up from ${pointInfo(pick.from.id).name} to ${pointInfo(p.id).name}.`, { point: p.id, fx: 'march', move: 'F' });
  },
};

export function playSecond(state, index, p) {
  const id = state.hands[state.me]?.[index];
  return use(state, state.me, index, p, id);
}

export function use(state, side, index, p, id = state.hands[side][index]) {
  if (!id) return 'No card picked.';
  const reason = secondBlocked(state, id, p);
  if (reason) return reason;
  const s = SECONDS[id];
  take(state, side, index);
  state[POOL[side]] -= RULES.secondCost;
  (state.seconded ||= {})[side] = state.turn;
  log(state, `${WHO[side]} cards`, `${WHO[side]} use ${CARDS[id].name} to ${s.name.toLowerCase().replace(/!$/, '')} at ${pointInfo(p.id).name} (cost ${RULES.secondCost}). ${s.text}`,
    { second: id, side, point: p.id, fx: 'card' });
  s.effects.filter(e => works(state, side, id, p, e)).forEach(e => APPLY[e.kind](state, side, p, e.n));
  cleanUp(p);
  return '';
}

// Cards where head-to-head runs (tools/balance.mjs --seconds) showed the computer passing over a second ability
// that wins more than the printed text. Added to its score.
const LEAN = { salvage: 5, porters: 6, wave: 4, d308: 2 };

// How much the computer wants it here, on the same scale as its card scores.
export function secondScore(state, id, p) {
  if (secondBlocked(state, id, p)) return 0;
  const side = CARDS[id].side, mine = p[side], theirs = p[other(side)];
  const key = isHQ(p.id) ? 1 : 0;
  const fought = p.F.length && p.V.length;
  const value = ({ kind, n }) => {
    if (!works(state, side, id, p, { kind, n })) return 0;
    if (kind === 'raid') return Math.min(n, p.sap) * 1.8 + (p.sap >= RULES.sapClose ? 1.5 : 0) + key;
    if (kind === 'dig') return Math.min(n, p.maxSap - p.sap) * 1.8 + (mine.some(u => !GUNS.includes(u.id)) ? 1.5 : 0) + key;
    if (kind === 'works') return Math.min(n, RULES.maxDef - p.def) * (fought ? 1.8 : mine.length && isOpen(state, p.id) ? 1.2 : 0.3) + key;
    if (kind === 'shore') return Math.min(n, p.maxHp - p.hp) * (fought ? 2.2 : 1.5) + key;
    if (kind === 'breach') return Math.min(n, p.def) * (p.V.length ? 1.8 : 0.8) + key;
    if (kind === 'wreck') return Math.min(n, p.hp) * (p.V.length ? 2.2 : 1.4) + key;
    if (kind === 'heal') return mine.reduce((a, u) => a + Math.min(n, u.maxHp - u.hp), 0);
    if (kind === 'shot') return Math.min(n, theirs[0].hp) * 1.3 + (n >= theirs[0].hp ? 2 : 0);
    if (kind === 'volley') return theirs.reduce((a, u) => a + Math.min(n, u.hp) + (n >= u.hp ? 1.5 : 0), 0);
    // Worth it only to save a garrison about to be overrun. Claudine is never given up.
    if (kind === 'withdraw') return overrun(p) && !isHQ(p.id) ? mine.length * 4 : 0;
    if (kind === 'draw') return 2.3 * n;
    if (kind === 'pool') return state[POOL[side]] < 3 ? n * 1.8 : n * 0.7;
    if (kind === 'drain') return state.ammo >= n ? 4 : 1.5;
    return side === 'V' ? mine.filter(u => u.entered === state.turn).length * 2.5 : mine.filter(u => u.moved === state.turn).length;
  };
  const total = SECONDS[id].effects.reduce((a, e) => a + value(e), 0);
  return total && total + (LEAN[id] || 0);
}
