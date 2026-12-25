import { UNITS, QUOTES, FLAVOUR } from '../data/flavour.js';
import { CARDS, EARLY, deckFor, resupplyFor } from '../data/cards.js';
import { POINTS, RULES } from '../data/strongpoints.js';

function buildDeck(list) {
  // Shuffled. Early units are weighted towards the end, which is drawn first.
  return Object.entries(list).flatMap(([id, n]) => Array(n).fill(id))
    .map(id => [Math.random() + (EARLY.includes(id) ? 0.6 : 0), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}

export function draw(state, side, n) {
  while (n-- > 0 && state.hands[side].length < 10) {
    if (!state.decks[side].length) {
      if (side !== 'F') return;
      state.decks.F = buildDeck(resupplyFor(state.detach?.F));
    }
    const id = state.decks[side].pop();
    state.hands[side].push(id);
    // names[side] runs parallel to hands[side]: the formation and quote on each copy.
    const copy = state.drawn[id] || 0;
    state.drawn[id] = copy + 1;
    state.names[side].push({ title: UNITS[id]?.[copy] || (side === 'F' && copy && CARDS[id].type === 'unit' ? 'Replacements' : ''), quote: QUOTES[id]?.[copy] || FLAVOUR[id] || '' });
  }
}

// Removes a card from a hand and returns its formation.
export function take(state, side, index) {
  state.hands[side].splice(index, 1);
  return state.names[side].splice(index, 1)[0];
}

export function newState(me = 'F', detach = {}) {
  const state = {
    me, detach: { F: !!detach.F, V: !!detach.V }, weather: 'Clear', countered: {}, played: [], turn: 1, over: '', ammo: 10, supply: 8, aiPlan: '',
    decks: { F: buildDeck(deckFor('F', detach.F)), V: buildDeck(deckFor('V', detach.V)) },
    hands: { F: [], V: [] }, names: { F: [], V: [] }, drawn: {},
    points: POINTS.map(p => ({
      id: p.id, hp: p.hp, maxHp: p.hp, def: p.def, sap: 0, maxSap: p.sap,
      owner: 'F', F: [], V: [], traps: [],
    })),
  };
  draw(state, 'F', 8);
  draw(state, 'V', 7);
  return state;
}

export const makeUnit = (id, tag = {}) => ({ id, title: tag.title || '', quote: tag.quote || '', atk: CARDS[id].atk, hp: CARDS[id].hp, maxHp: CARDS[id].hp, hidden: CARDS[id].hidden });
// Who has stood where, for the battle report.
export function serve(state, p, u) {
  u.uid ||= (state.serial = (state.serial || 0) + 1);
  const served = (state.served ||= []);
  if (!served.some(x => x.uid === u.uid && x.point === p.id)) served.push({ uid: u.uid, id: u.id, title: u.title, point: p.id, turn: state.turn });
}
export const pointInfo = id => POINTS.find(p => p.id === id);
export const holds = (state, id) => state.points.find(p => p.id === id).owner === 'F';
// Whether the Viet Minh can attack a strongpoint. After taking a neighbour they need a full turn
// to consolidate. `from` is the turn it opens, while they are still waiting.
export function gate(points, id, turn) {
  const after = pointInfo(id).after;
  if (!after.length) return { open: true };
  const taken = points.filter(p => after.includes(p.id) && p.owner === 'V');
  if (!taken.length) return { open: false };
  const from = Math.min(...taken.map(p => (p.since === undefined ? 0 : p.since + 1 + RULES.consolidate)));
  return turn >= from ? { open: true } : { open: false, from };
}
export const isOpen = (state, id) => gate(state.points, id, state.turn).open;
export const other = side => (side === 'F' ? 'V' : 'F');
export const rollWeather = () => {
  const r = Math.random();
  return r < 0.5 ? 'Clear' : r < 0.75 ? 'Monsoon' : 'Fog';
};
// French supplies come by air, and dwindle as the camp shrinks or the monsoon closes in.
export function airdropSize(state, _turn, weather = 'Clear') {
  const parts = [['drop', 3]];
  if (state.points.filter(p => p.owner === 'V').length >= 3) parts.push(['drop zone shrinking', -1]);
  if (weather === 'Monsoon') parts.push(['monsoon', -1]);
  return { total: Math.max(0, parts.reduce((n, x) => n + x[1], 0)), parts };
}
export const frenchUnits = state => state.points.reduce((n, p) => n + p.F.length, 0);
export const upkeep = state => Math.max(0, frenchUnits(state) - RULES.freeUnits);
export const addAmmo = (state, n) => { state.ammo = Math.max(0, Math.min(RULES.ammoCap, state.ammo + n)); };
export const vietSupply = turn => Math.min(18, 8 + turn);
export const vietDraw = () => 6;
