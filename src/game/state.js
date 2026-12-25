import { UNITS, QUOTES, FLAVOUR } from '../data/flavour.js';
import { CARDS, DECKS, EARLY, RESUPPLY } from '../data/cards.js';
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
      state.decks.F = buildDeck(RESUPPLY);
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

export function newState(me = 'F') {
  const state = {
    me, weather: 'Clear', countered: {}, played: [], turn: 1, over: '', ammo: 10, supply: 4, aiPlan: '',
    decks: { F: buildDeck(DECKS.F), V: buildDeck(DECKS.V) },
    hands: { F: [], V: [] }, names: { F: [], V: [] }, drawn: {},
    points: POINTS.map(p => ({
      id: p.id, hp: p.hp, maxHp: p.hp, def: p.def, sap: 0, maxSap: p.sap,
      owner: 'F', F: [], V: [], traps: [],
    })),
  };
  draw(state, 'F', 8);
  draw(state, 'V', 4);
  return state;
}

export const makeUnit = (id, tag = {}) => ({ id, title: tag.title || '', quote: tag.quote || '', atk: CARDS[id].atk, hp: CARDS[id].hp, maxHp: CARDS[id].hp, hidden: CARDS[id].hidden });
export const pointInfo = id => POINTS.find(p => p.id === id);
export const holds = (state, id) => state.points.find(p => p.id === id).owner === 'F';
export const isOpen = (state, id) => {
  const after = pointInfo(id).after;
  return !after.length || after.some(a => state.points.find(p => p.id === a).owner === 'V');
};
export const other = side => (side === 'F' ? 'V' : 'F');
export const rollWeather = () => {
  const r = Math.random();
  return r < 0.5 ? 'Clear' : r < 0.75 ? 'Monsoon' : 'Fog';
};
// French supplies come by air, and dwindle as the camp shrinks.
export function airdropSize(state, turn, weather = 'Clear') {
  const parts = [['drop', turn < 5 ? 3 : turn < 8 ? 2 : 1]];
  if (state.points.filter(p => p.owner === 'V').length >= 3) parts.push(['drop zone shrinking', -1]);
  if (weather === 'Monsoon') parts.push(['monsoon', -1]);
  return { total: Math.max(0, parts.reduce((n, x) => n + x[1], 0)), parts };
}
export const frenchUnits = state => state.points.reduce((n, p) => n + p.F.length, 0);
export const upkeep = state => Math.max(0, frenchUnits(state) - RULES.freeUnits);
export const addAmmo = (state, n) => { state.ammo = Math.max(0, Math.min(RULES.ammoCap, state.ammo + n)); };
export const vietSupply = turn => Math.min(9, 4 + Math.floor(turn / 2));
export const vietDraw = () => 4;
