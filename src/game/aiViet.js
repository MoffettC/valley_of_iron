// Viet Minh judgement. It never looks at what a face-down French card is.
import { CARDS, GUNS } from '../data/cards.js';
import { digging } from './effects.js';
import { isOpen, pointInfo, room } from './state.js';
import { isHQ, DIST } from '../data/strongpoints.js';
import { neighbours } from './retreat.js';

const DEFENCE = ['wire', 'engineer', 'legion'];
const STRIKES = ['counterbty', 'napalm', 'sally', 'mortar'];
const recent = (state, ids) => state.played.filter(x => x.side === 'F' && x.turn >= state.turn - 1 && ids.includes(x.id)).length;

// Lower = easier to take. The road to Claudine counts for extra: it must fall to win outright.
const strength = p => p.F.reduce((n, u) => n + (u.hidden ? 4 : u.hp), 0) + p.def + p.hp
  - (isHQ(p.id) ? 4 : 0) - p.sap - 2 * p.V.length - Math.max(0, 4 - DIST[p.id]) * 1.5;

export function vietPlan(state) {
  const open = state.points.filter(p => p.owner === 'F' && isOpen(state, p.id)).sort((a, b) => strength(a) - strength(b));
  const units = open.reduce((n, p) => n + p.F.length, 0);
  const defences = open.reduce((n, p) => n + p.def, 0);
  let plan;
  if (open.some(p => !p.F.length)) plan = { name: 'exploit', why: 'an open strongpoint has no defender' };
  else if (recent(state, STRIKES)) plan = { name: 'deceive', why: 'you have been striking with guns and sorties, so it wants to waste the next one' };
  else if (recent(state, DEFENCE) || defences > open.length * 2) plan = { name: 'bombard', why: `you are building up Defences (${defences} on open strongpoints)` };
  else if (units > open.length * 1.5) plan = { name: 'sap', why: `you are dug in with ${units} units` };
  else plan = { name: 'mass', why: `you are thinly held with ${units} units` };
  plan.targets = open.slice(0, plan.name === 'mass' ? 2 : 3).map(p => p.id);
  plan.why += `; aiming at ${plan.targets.map(id => pointInfo(id).name).join(', ') || 'nothing yet'}`;
  return plan;
}

// How the computer Viet Minh mean to fight (state.style.V): how (rush, buildup, artillery) and where (wide, deep, grind).
const SAPPING = ['sapper', 'nightdig', 'zigzag', 'assembly', 'bangalore', 'fakesap', 'mine'];
const ARTILLERY = ['barrage', 'katyusha', 'vmortar', 'howitzer', 'gun75', 'observers', 'flakpit', 'porters'];
function leaning(state, id, p, plan) {
  const { how, where } = state.style?.V || {};
  const c = CARDS[id], infantry = c.type === 'unit' && c.atk > 0 && !GUNS.includes(id) && !c.hidden;
  let n = 0;
  if (how === 'rush') n += (infantry ? 1.5 : 0) + (id === 'wave' ? 3 : 0) - (SAPPING.includes(id) ? 2 : 0);
  if (how === 'buildup') n += (SAPPING.includes(id) ? 2.5 : 0) + (infantry && p.owner === 'F' && !p.sap ? -2 : 0);
  if (how === 'artillery') n += (ARTILLERY.includes(id) ? 2.5 : 0) + (infantry && p.owner === 'F' && p.F.length && p.def > 0 ? -1.5 : 0);
  if (p.owner === 'F') {
    if (where === 'wide') n += !p.V.length ? 1.5 : -0.5 * p.V.length;
    if (where === 'deep') n += plan.targets.slice(0, 1).includes(p.id) ? 2.5 : -1.5;
    if (where === 'grind') n += 0.6 * p.F.filter(u => !u.hidden).length + (id === 'sniper' ? 2 : 0);
  }
  return n;
}

export function vietScore(state, id, p, plan) {
  const [score, why] = rate(state, id, p, plan);
  return [score > 0 ? score + leaning(state, id, p, plan) : score, why];
}

function rate(state, id, p, plan) {
  const c = CARDS[id];
  if (p.owner === 'V') { // hold what has been taken
    if (c.type === 'unit' && p.claim?.side === 'F') return [7 + c.hp / 2, 'stopping your counter-attack'];
    // A captured outer position is where the next assault gathers.
    const onward = state.points.some(x => neighbours(p.id).includes(x.id) && x.owner === 'F' && isOpen(state, x.id));
    if (c.type === 'unit' && onward && !c.hidden && p.V.length < room(p, 'V')) return [3 + c.atk - p.V.length, 'massing for the next assault'];
    const threatened = p.F.length || recent(state, ['legion', 'para', 'bigeard', 'chaffee']);
    return c.type === 'unit' && threatened && p.V.length < 2 ? [3 + c.hp / 2, 'holding captured ground'] : [0, ''];
  }
  // A garrison seen pulling out (for real, or feigning) invites the rush.
  const target = (plan.targets.includes(p.id) ? 3 : 0) + (isHQ(p.id) ? 6 : 0) + (p.pullout === state.turn ? 3 : 0);
  const masked = p.F.some(u => u.hidden) || p.traps.some(t => CARDS[t].side === 'F');
  // Behind the line only the guns reach: worth it when there are men there to hit.
  if (c.type === 'unit' && !isOpen(state, p.id)) return [p.F.length && !p.V.length ? 2 + p.F.length + (isHQ(p.id) ? 2 : 0) : 0, 'shelling the rear'];
  if (c.type === 'unit') {
    if (c.hidden) return plan.name === 'deceive' && p.V.length ? [7 + target, 'bluff'] : [1 + target, 'bluff'];
    let score = 2 + c.atk + target - p.V.length * 1.5 - (masked && c.cost > 1 ? 2 : 0);
    let why = target ? 'pressing a chosen target' : 'spreading the siege';
    if (!p.F.length && !GUNS.includes(id)) { score += 6; why = 'walking into an undefended position'; }
    if (id === 'sapper' && plan.name === 'sap') { score += 3; why = 'digging toward your trenches'; }
    if (id === 'pioneer') { score += p.def * 1.5 - 3; why = 'blowing the wire'; }
    if (id === 'observers') score += p.F.length * 2 - 2;
    if (GUNS.includes(id) && !p.F.length) score -= 4;
    if (id === 'sniper') score += p.F.some(u => u.hp <= 2) ? 3 : 1;
    if (id === 'gun75') score += p.F.length ? 2 : 0;
    return [score, why];
  }
  const wounded = p.F.filter(u => u.hp < u.maxHp).length;
  const table = {
    commissar: () => [p.F.length && p.V.filter(u => u.atk > 0).length >= 2 ? p.V.reduce((n, u) => n + (u.atk - Math.max(1, Math.round(u.atk * u.hp / u.maxHp))), 0) * 1.5 + 1 : 0, 'no one falls back'],
    flakpit: () => [(state.flak || 0) < 4 ? 5 - (state.flak || 0) : 0, 'closing the sky'],
    flaktrap: () => [p.F.length && p.V.length ? 4 : 0, 'waiting for the aircraft'],
    shootdrop: () => [state.dropTrap ? 0 : 5, 'cutting the air bridge'],
    fakesap: () => [p.V.length && p.sap ? 3 : 0, 'bluff'],
    probe: () => [p.F.some(u => u.hidden) || p.traps.length ? 6 : p.F.length ? 2 : 0, 'feeling for the wire'],
    zigzag: () => [digging(state).filter(x => x.sap < x.maxSap).length * 3, 'digging everywhere at once'],
    bangalore: () => [4 + Math.min(2, p.hp) + (p.F.length ? 1 : 0), 'blowing gaps in the works'],
    barrage: () => [p.F.length || p.def ? 4 + p.def : 0, 'breaking the defences'],
    vmortar: () => [p.F.length * 2 - 1 + (p.def ? 1 : 0), 'softening them up'],
    katyusha: () => [p.F.length * 3 - 2, 'your units are packed together'],
    mine: () => [p.F.length * 4, 'the tunnel is under your bunkers'],
    nightdig: () => [p.sap < p.maxSap ? 6 : 0, 'advancing the saps'],
    wave: () => [p.V.reduce((n, u) => n + u.atk, 0) - p.def - 1, 'rushing before you can react'],
    porters: () => [8, 'bringing up supplies'],
    smoke: () => [p.V.filter(u => !GUNS.includes(u.id)).length * 2 + Math.min(3, p.F.reduce((n, u) => n + u.atk, 0)) - 2, 'hiding the assault'],
    assembly: () => [p.V.length >= 3 && state.hands.V.some(x => CARDS[x].type === 'unit' && !CARDS[x].hidden && !GUNS.includes(x)) && (isHQ(p.id) || p.F.length >= 2) ? 8 : 0, 'making room to mass'],
    leaflet: () => [state.hands.F.length >= 2 || state.ammo >= 2 ? 6 : 0, 'your men look shaken'],
  };
  const [score, why] = table[id]?.() || [0, ''];
  return [score + (plan.name === 'bombard' && ['barrage', 'katyusha', 'vmortar', 'mine'].includes(id) ? 3 : 0) + (target ? 1 : 0), why];
}
