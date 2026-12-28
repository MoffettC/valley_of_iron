import { UNITS, QUOTES, FLAVOUR } from '../data/flavour.js';
import { CARDS, EARLY, deckFor, resupplyFor, detachment } from '../data/cards.js';
import { POINTS, RULES, OUTER_LINE, PACKED, groupOf, isHQ } from '../data/strongpoints.js';

function buildDeck(list) {
  // Shuffled. Early units are weighted towards the end, which is drawn first.
  return Object.entries(list).flatMap(([id, n]) => Array(n).fill(id))
    .map(id => [Math.random() + (EARLY.includes(id) ? 0.6 : 0), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}

// One card off the top of a deck, with the formation and quote on that copy. The French are flown more when theirs runs out.
function pull(state, side) {
  if (!state.decks[side].length) {
    if (side !== 'F') return null;
    state.decks.F = buildDeck(resupplyFor(state.detach?.F));
  }
  const id = state.decks[side].pop();
  const copy = state.drawn[id] || 0;
  state.drawn[id] = copy + 1;
  return { id, name: { title: UNITS[id]?.[copy] || (side === 'F' && copy && CARDS[id].type === 'unit' ? 'Replacements' : ''), quote: QUOTES[id]?.[copy] || FLAVOUR[id] || '' } };
}

export function draw(state, side, n) {
  while (n-- > 0 && state.hands[side].length < 10) {
    const card = pull(state, side);
    if (!card) return;
    // names[side] runs parallel to hands[side].
    state.hands[side].push(card.id);
    state.names[side].push(card.name);
  }
}

// Draw and choose: the French see a few cards and keep some. The rest go to the bottom of the deck.
export function offerCards(state) {
  const n = RULES.offer + (holds(state, 'annemarie') ? 1 : 0);
  state.offer = [];
  for (let k = 0; k < n; k++) {
    const card = pull(state, 'F');
    if (card) state.offer.push(card);
  }
}
export function keepOffer(state, picks) {
  const offer = state.offer || [];
  const keep = [...new Set(picks)].filter(i => offer[i]).slice(0, RULES.keep);
  offer.forEach((card, i) => {
    if (keep.includes(i) && state.hands.F.length < 10) { state.hands.F.push(card.id); state.names.F.push(card.name); }
    else state.decks.F.unshift(card.id);
  });
  state.offer = null;
  return keep.map(i => offer[i].id);
}

// Removes a card from a hand and returns its formation.
export function take(state, side, index) {
  state.hands[side].splice(index, 1);
  return state.names[side].splice(index, 1)[0];
}

export function newState(me = 'F', detach = {}, yomi = false) {
  const state = {
    yomi, effort: null, orders: [], me, flak: 0, vpBank: 0, offer: null, guns: 0, offensive: null,
    // How the computer French mean to fight this battle (aiFrench.js); a test run may set it.
    style: { F: ['outer', 'inner', 'depth', 'points'][Math.floor(Math.random() * 4)],
      V: { how: ['rush', 'buildup', 'artillery'][Math.floor(Math.random() * 3)], where: ['wide', 'deep', 'grind'][Math.floor(Math.random() * 3)] } }, detach: { F: detachment('F', detach.F)?.id || '', V: detachment('V', detach.V)?.id || '' }, weather: 'Clear', played: [], turn: 1, over: '', ammo: 10, supply: 8, aiPlan: '',
    decks: { F: buildDeck(deckFor('F', detach.F)), V: buildDeck(deckFor('V', detach.V)) },
    hands: { F: [], V: [] }, names: { F: [], V: [] }, drawn: {},
    points: POINTS.map(p => ({
      id: p.id, hp: p.hp, maxHp: p.hp, def: p.def, sap: 0, maxSap: p.sap + (RULES.sapExtra || 0),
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
// Whether the French hold a position, or any position of a strongpoint (group).
export const holds = (state, id) => state.points.some(p => (p.id === id || groupOf(p.id) === id) && p.owner === 'F');
// Whether the Viet Minh can attack a position. After taking a neighbour they need a full turn
// to consolidate, unless it is the next position of the same strongpoint: once inside, they roll it up.
// `from` is the turn it opens, while they are still waiting.
export function gate(points, id, turn) {
  const after = pointInfo(id).after;
  if (!after.length) return { open: true };
  const taken = points.filter(p => after.includes(p.id) && p.owner === 'V');
  if (!taken.length) return { open: false };
  // A main-effort read there (yomi.js) shortens or lengthens the wait if the position fell within two turns of it.
  const wait = p => {
    const usual = groupOf(p.id) === groupOf(id) ? 0 : RULES.consolidate;
    if (p.readV !== undefined && p.since - p.readV >= 0 && p.since - p.readV <= 2) return 0;
    if (p.readF !== undefined && p.since - p.readF >= 0 && p.since - p.readF <= 2) return usual + 1;
    return usual;
  };
  const from = Math.min(...taken.map(p => (p.since === undefined ? 0 : p.since + 1 + wait(p))));
  return turn >= from ? { open: true } : { open: false, from };
}
export const isOpen = (state, id) => gate(state.points, id, state.turn).open;
export const other = side => (side === 'F' ? 'V' : 'F');
export const rollWeather = () => {
  const r = Math.random();
  return r < 0.5 ? 'Clear' : r < 0.75 ? 'Monsoon' : 'Fog';
};
// French supplies come by air. The outer strongpoints guard the drop zones: the more are held, the more arrives.
export function airdropSize(state, _turn, weather = 'Clear') {
  const parts = [['drop', RULES.dropBase]];
  const outer = Math.floor(state.points.filter(p => OUTER_LINE.includes(p.id) && p.owner === 'F').length / 2);
  if (outer && RULES.dropOuter) parts.push(['outer line held', outer]);
  // A steady extra lift: the big transport run lands every few turns, on a timetable the player can plan around.
  if (RULES.convoyEvery && _turn % RULES.convoyEvery === 0) parts.push(['transport run', 1]);
  // The airstrip: while any Huguette position holds, the transports can land as well as drop.
  if (RULES.dropAirstrip && state.points.some(p => groupOf(p.id) === 'huguette' && p.owner === 'F')) parts.push(['airstrip held', RULES.dropAirstrip]);
  if (holds(state, 'gabrielle')) parts.push(['northern drop zone', 1]);
  if ((state.flak || 0) >= 4) parts.push(['flak', -1]);
  if (weather === 'Monsoon') parts.push(['monsoon', -1]);
  const sum = parts.reduce((n, x) => n + x[1], 0);
  if (sum < RULES.dropFloor) parts.push(['emergency sorties', RULES.dropFloor - sum]);
  return { total: Math.max(0, RULES.dropFloor, sum), parts };
}
// Without the airstrip the wounded cannot be flown out, and no one gets better.
export const airstripLost = state => !holds(state, 'huguette');
// A strongpoint only just lost can be struck back before the Viet Minh dig in.
export const freshLoss = (state, p) => p.owner === 'V' && p.since !== undefined && state.turn - p.since <= RULES.freshTurns;
// How clear a victory it was, judged when the battle ends.
export function grade(state) {
  const margin = Math.abs((state.final?.F ?? 0) - (state.final?.V ?? 0));
  if (state.over === 'Viet Minh' && !state.final) return state.turn <= RULES.turns - 3 ? 'Decisive' : 'Clear';
  return margin >= 8 ? (state.over === 'French' ? 'Heroic' : 'Decisive') : margin >= 3 ? 'Clear' : 'Narrow';
}
// With few strongpoints left the lines are short, and what there is goes further.
export const shortLines = state => state.points.filter(p => p.owner === 'F').length <= RULES.shortAt;
export const frenchUnits = state => state.points.reduce((n, p) => n + p.F.length, 0);
// Units one side can stand on a strongpoint.
export const room = (p, side) => (side === 'V' ? (p.wide ? PACKED : RULES.roomV || 3) : 3);
export const addAmmo = (state, n) => { state.ammo = Math.max(0, Math.min(RULES.ammoCap, state.ammo + n)); };
export const vietSupply = turn => Math.min(19, 9 + turn);
export const vietDraw = () => 6;
