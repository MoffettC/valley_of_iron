// Damage, assaults, saps and capture.
import { CARDS, GUNS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { pointInfo, holds, take } from './state.js';
import { log } from './logger.js';

const name = p => pointInfo(p.id).name;
const power = units => units.reduce((sum, u) => sum + u.atk, 0);
export const ready = (state, units) => units.filter(u => u.stun !== state.turn);

export function discardFrench(state, reason) {
  const lost = state.hands.F.at(-1);
  if (lost) take(state, 'F', state.hands.F.length - 1);
  if (lost) log(state, 'Card effects', `${reason}: the French discard ${CARDS[lost].name}.`);
}

export function cleanUp(p) {
  p.F = p.F.filter(u => u.hp > 0);
  p.V = p.V.filter(u => u.hp > 0);
}

function damage(state, phase, p, u, amount, source) {
  if (u.id === 'legion' && p.hp > 0) amount -= 1;
  const dealt = Math.max(0, Math.min(u.hp, amount));
  u.hp -= dealt;
  u.hidden = false;
  log(state, phase, `${source} deals ${dealt} damage to ${CARDS[u.id].name} at ${name(p)} (${u.hp}/${u.maxHp} HP left).`);
  return dealt;
}

// Hits the front unit first and spills onto the next.
export function hit(state, phase, p, units, amount, source) {
  for (const u of units) {
    if (amount <= 0) break;
    amount -= damage(state, phase, p, u, amount, source) || 1;
  }
  cleanUp(p);
}

// Hits every unit on one side.
export function sweep(state, p, side, amount, source, phase = 'Card effects') {
  p[side].forEach(u => damage(state, phase, p, u, amount, source));
  cleanUp(p);
}

export function absorb(state, phase, p, amount) {
  const blocked = Math.min(p.def, amount);
  if (blocked) {
    p.def -= blocked;
    log(state, phase, `Defences at ${name(p)} block ${blocked} damage and are used up (${p.def} left).`);
  }
  return amount - blocked;
}

export function barrage(state, phase, p) {
  const left = absorb(state, phase, p, holds(state, 'beatrice') ? 1 : 2);
  if (left) hit(state, phase, p, p.F, left, 'Artillery');
}

export function mortar(state, p) {
  if (p.F.some(u => u.id === 'mortar') && p.V.length) sweep(state, p, 'V', 1, 'Mortars', 'French mortars');
}

// Positive steps push the saps back, negative steps advance them.
export function pushSaps(state, p, steps) {
  if (steps > 0 && p.V.some(u => u.id === 'd308')) return;
  const before = p.sap;
  p.sap = Math.max(0, Math.min(p.maxSap, p.sap - steps));
  if (p.sap !== before) log(state, 'Sapping', `Saps at ${name(p)}: ${before} to ${p.sap} of ${p.maxSap}.`);
}

const canTake = u => u.atk > 0 && !GUNS.includes(u.id);

// A strongpoint changes hands only after a full turn with no enemy unit on it.
function contest(state, p, side) {
  if (p.claim?.side === side) {
    if (p.claim.turn < state.turn) capture(state, p, side);
    return;
  }
  p.claim = { side, turn: state.turn };
  log(state, 'Control', `${name(p)} is undefended. ${side === 'V' ? 'The Viet Minh take it' : 'The French retake it'} next turn unless ${side === 'V' ? 'the French' : 'the Viet Minh'} return.`);
}

function capture(state, p, side) {
  p.claim = null;
  p.owner = side;
  p.traps = [];
  log(state, 'Control', `${name(p)} is ${side === 'V' ? 'captured by the Viet Minh' : 'recaptured by the French'}.`);
}

// A face-down card that stops an assault.
function ambush(state, phase, p, attackers) {
  for (const id of ['hollow', 'dummy']) {
    const i = p.F.findIndex(u => u.id === id && u.hidden);
    if (i < 0) continue;
    p.F.splice(i, 1);
    if (id === 'dummy') state.ammo += 1;
    log(state, phase, `${CARDS[id].name} at ${name(p)}: the assault is wasted.`);
    return true;
  }
  const t = p.traps.indexOf('feign');
  if (t < 0 || !p.F.length) return false;
  p.traps.splice(t, 1);
  log(state, phase, `Feigned Retreat at ${name(p)}: crossfire.`);
  attackers.forEach(u => damage(state, phase, p, u, 3, 'Crossfire'));
  cleanUp(p);
  return true;
}

export function vietAssault(state, p) {
  if (p.owner === 'V') return;
  if (p.F.length || !p.V.some(canTake)) p.claim = null;
  if (!p.V.length) return;
  const phase = 'Viet Minh assault';
  p.V.filter(u => u.id === 'howitzer').forEach(() => barrage(state, phase, p));
  let attackers = ready(state, p.V).filter(u => !GUNS.includes(u.id) && (u.atk > 0 || u.id === 'paper'));
  if (!attackers.length) return;
  if (!p.F.length) return contest(state, p, 'V');
  if (ambush(state, phase, p, attackers)) return;
  const ghost = p.F.findIndex(u => u.id === 'phantom' && u.hidden);
  if (ghost >= 0) {
    p.F.splice(ghost, 1);
    const strongest = [...attackers].sort((a, b) => b.atk - a.atk)[0];
    attackers = attackers.filter(u => u !== strongest);
    log(state, phase, `Phantom Sortie at ${name(p)}: ${CARDS[strongest.id].name} hesitates.`);
    if (!attackers.length) return;
  }

  const bonus = u => (u.id === 'bodoi' && p.sap >= RULES.sapClose ? 1 : 0);
  const total = units => units.reduce((n, u) => n + u.atk + bonus(u), 0)
    + (units.length ? (p.sap >= RULES.sapClose ? 1 : 0) + (p.sap >= p.maxSap ? 1 : 0) + (p.hp === 0 ? 1 : 0) : 0);
  let attack = total(attackers);
  log(state, phase, `${attackers.map(u => CARDS[u.id].name).join(', ')} attack ${name(p)} with ${attack} damage.`);

  const first = p.F.filter(u => u.id === 'bigeard');
  if (first.length) {
    hit(state, phase, p, p.V, power(first), 'Bigeard’s opening fire');
    attack = total(p.V.filter(u => attackers.includes(u)));
  }
  let reply = power(ready(state, p.F).filter(u => u.id !== 'bigeard'));
  if (p.id === 'claudine' && reply && holds(state, 'eliane')) reply += 1;
  if (p.V.some(u => u.id === 'hmg')) reply = Math.ceil(reply / 2);

  if (p.V.some(u => u.id === 'rr') && p.def) {
    p.def -= 1;
    log(state, phase, `Recoilless Rifle wrecks 1 Defence at ${name(p)} (${p.def} left).`);
  }
  attack = absorb(state, phase, p, attack);
  if (attack && p.hp > 0) {
    p.hp -= 1;
    attack -= 1;
    log(state, phase, `1 damage destroys a French trench at ${name(p)} (${p.hp}/${p.maxHp} left).`);
    if (p.V.some(u => u.id === 'dac')) discardFrench(state, 'Night Commandos');
  }
  hit(state, phase, p, p.F, attack, 'The assault');
  // Guns stand at the back, so infantry take French fire first.
  hit(state, phase, p, [...p.V].sort((a, b) => GUNS.includes(a.id) - GUNS.includes(b.id)), reply, 'French counter-fire');
  p.V = p.V.filter(u => u.id !== 'paper');
  if (!p.F.length && p.V.some(canTake)) contest(state, p, 'V');
}

export function frenchAssault(state, p) {
  if (p.owner !== 'V') return;
  if (p.V.length || !p.F.length) p.claim = null;
  if (!p.F.length) return;
  const phase = 'French counter-attack';
  if (p.V.length) {
    const reply = power(ready(state, p.V));
    hit(state, phase, p, p.V, power(ready(state, p.F)), 'The counter-attack');
    if (p.V.length) return hit(state, phase, p, p.F, reply, 'Viet Minh defenders');
  }
  if (p.F.length) contest(state, p, 'F');
}

export function advanceSaps(state, p) {
  if (p.owner !== 'F' || !p.V.length || p.sapStopped === state.turn) return;
  pushSaps(state, p, -Math.max(...p.V.map(u => CARDS[u.id].sap)));
}
