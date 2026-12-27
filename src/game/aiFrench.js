// French judgement, used when the player commands the Viet Minh and for balance testing.
import { CARDS, RANGED, strategyOf } from '../data/cards.js';
import { RULES, GROUPS, isHQ, isOuter } from '../data/strongpoints.js';
import { isOpen, freshLoss } from './state.js';
import { wants, besieged } from './retreat.js';
import { needed, airCut } from './effects.js';
import { canTake } from './combat.js';

const missing = p => p.F.reduce((n, u) => n + u.maxHp - u.hp, 0);
const attack = units => units.reduce((n, u) => n + (u.hidden ? 2 : u.atk), 0);

// Viet Minh cards played face-up in the last two turns.
const seen = (state, ids) => state.played.filter(x => x.side === 'V' && x.turn >= state.turn - 1
  && ids.includes(x.id) && !CARDS[x.id].hidden && !CARDS[x.id].trap).length;
const SHELLS = ['barrage', 'katyusha', 'mine', 'howitzer', 'leaflet', 'gun75', 'vmortar'];
const DIGGING = ['sapper', 'nightdig'];
const MASSED = ['regional', 'bodoi', 'wave'];

// Point defence picks its strongpoints once a battle: one on the outer line and two inside.
function pickPoints(state) {
  if (state.style?.F !== 'points' || state.style.points) return;
  const shuffle = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  state.style.points = [...shuffle(['gabrielle', 'annemarie', 'beatrice']).slice(0, 1), ...shuffle(['huguette', 'dominique', 'eliane']).slice(0, 2)];
}

export function frenchPlan(state) {
  pickPoints(state);
  const threatened = state.points.filter(p => p.owner === 'F' && p.V.length).length;
  const lost = state.points.filter(p => p.owner === 'V').length;
  if (lost >= 2) return { name: 'counter-attack', why: `${lost} strongpoints are lost` };
  if (seen(state, SHELLS)) return { name: 'repair', why: 'you have been shelling, so it is patching up and hunting your guns' };
  if (seen(state, DIGGING)) return { name: 'clear the saps', why: 'your sappers are digging closer' };
  if (seen(state, MASSED) > 2) return { name: 'break the wave', why: 'you are massing infantry' };
  if (threatened > 1) return { name: 'hold', why: `${threatened} strongpoints are under attack` };
  return { name: 'fortify', why: 'the front is still quiet' };
}

export function frenchScore(state, id, p, plan) {
  const c = CARDS[id];
  const key = isHQ(p.id) ? 3 : 0;
  // The strategy: men and works go where this battle is to be fought.
  const aim = RANGED.includes(id) ? 0 : wants(state, p.id) ? 2 : -1.5;
  // A second card of a strategy already played this turn earns its bonus.
  const kind = strategyOf(id), pair = kind && state.tagTurn === state.turn && state.tags?.[kind] ? 1.5 : 0;
  // The French see the dummy saps as real.
  const seen = p.fake ? { ...p, sap: p.sap + p.fake } : p;
  const [base, why] = rate(state, id, seen, plan, c, key);
  return [base > 0 ? base + aim + pair : base, why];
}

function rate(state, id, p, plan, c, key) {
  const threat = attack(p.V);
  const open = isOpen(state, p.id);
  if (c.type === 'unit') {
    const counter = ['clear the saps', 'break the wave'].includes(plan.name) && ['para', 'chaffee', 'bigeard', 'mortar'].includes(id) && p.V.length ? 2 : 0;
    // Guns want something in front of them and something to shoot at.
    if (id === 'bty105') return [p.F.length ? 2 + p.V.length * 2 + key : p.V.length - 2, 'ranging the guns'];
    if (id === 'quad50') return [1 + key + (p.V.length >= 2 ? 5 : p.V.length) - p.F.length, 'covering the wire'];
    const empty = !p.F.length && open ? 6 : 0;
    const later = !open && !p.F.length ? 1 : 0;
    const rescue = p.claim?.side === 'V' && !p.F.length ? 5 : 0;
    return [1 + counter + empty + rescue + later + key + threat / 2 - p.F.length * 2 + (c.hidden && threat ? 2 : 0), 'holding the line'];
  }
  const table = {
    b26: () => (p.V.length ? 4 + p.V.length * 1.5 + (p.sap ? 1 : 0) - airCut(state) : 0),
    packet: () => (state.ammo < 5 ? 7 : 4),
    spotter: () => (p.F.length ? p.V.filter(u => ['howitzer', 'gun75'].includes(u.id)).length * 4 + (seen(state, SHELLS) ? 3 : 0) + p.V.filter(u => u.hidden).length * 1.5 : 0),
    patrol: () => (p.sap ? 1.5 + p.sap : 0),
    salvage: () => (open && p.def < RULES.maxDef - 1 ? 5 + (p.V.length ? 1 : 0) : 3),
    strafe: () => (p.V.length ? 2 + p.V.length * (airCut(state) >= 2 ? 0.5 : 2) + (p.sap ? 1 : 0) : 0),
    wire: () => (p.V.length && p.F.length ? (4 - p.def) * 1.5 + (p.hp < p.maxHp ? 1 : 0) : open && p.F.length && p.def < 2 ? 2.5 : 0),
    triage: () => (missing(p) >= 2 ? missing(p) + 2 : 0),
    galard: () => (missing(p) >= 3 ? missing(p) : 0),
    airdrop: () => (p.F.length ? 5 + missing(p) : 3),
    counterbty: () => (p.V.length ? 2 + Math.max(...p.V.map(u => (u.hidden ? 2 : u.atk))) : 0),
    flaksup: () => ((state.flak || 0) >= 2 ? 1 + state.flak : 0),
    bayonet: () => (p.V.length ? 1 + Math.min(p.V.length * 2, attack(p.F.filter(u => !u.hidden))) : 0),
    tanksortie: () => p.V.length * 2.5 + (p.sap ? 1 : 0),
    standfast: () => (p.V.filter(canTake).length >= 2 && p.F.length ? 3 + p.V.length : 0),
    demolish: () => p.sap * 2 + (p.def < RULES.maxDef ? 1 : 0),
    reserve: () => (p.owner === 'V' && freshLoss(state, p) ? 7 + key : besieged(p) ? 3 + p.V.length : 0),
    napalm: () => p.V.length * (airCut(state) >= 2 ? 1.5 : 3) - 2,
    sally: () => (attack(p.F) >= 3 ? attack(p.F) + 1 : 0),
    flare: () => (p.V.length ? 2 + p.sap + p.V.filter(u => u.hidden).length : 0),
    searchlight: () => state.points.reduce((n, x) => n + x.V.filter(u => u.hidden).length, 0) * 1.5,
    trap: () => (open && !p.traps.includes('trap') ? 3 + key : 0),
    feign: () => (p.F.length && p.V.length > 1 ? 5 + p.V.length : 0),
  };
  const favoured = {
    repair: ['wire', 'triage', 'galard', 'counterbty', 'spotter'],
    'clear the saps': ['patrol', 'sally', 'flare', 'para', 'chaffee', 'bigeard'],
    'break the wave': ['strafe', 'b26', 'mortar', 'napalm', 'trap', 'feign'],
  }[plan.name]?.includes(id);
  // A strike on lost ground breaks up the next assault, but matters less than one on the men in front.
  const score = (table[id]?.() || 0) * (p.owner === 'V' && ['counterbty', 'napalm', 'strafe', 'b26'].includes(id) ? 0.6 : 1);
  return [score > 0 && favoured ? score + 2 : score, favoured ? `to ${plan.name}` : 'answering the pressure'];
}
