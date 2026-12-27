// Gambles: one a turn for each side, with the odds on the button.
import { CARDS, contested } from '../data/cards.js';
import { GAMBLE, RULES } from '../data/strongpoints.js';
import { absorb, spotted, dummyDraws, sweep, hit, canTake, pushSaps, ready } from './combat.js';
import { pointInfo, isOpen, other, addAmmo } from './state.js';
import { log } from './logger.js';
import { firstContact } from './effects.js';

const POOL = { F: 'ammo', V: 'supply' };
const WHO = { F: 'French', V: 'Viet Minh' };
const name = p => pointInfo(p.id).name;

export const hasGambled = (state, side) => state.gambled?.[side] === state.turn;
export function spend(state, side) { (state.gambled ||= {})[side] = state.turn; }
const free = (state, side) => !state.over && !hasGambled(state, side);
const pay = (state, side, cost) => { state[POOL[side]] -= cost; spend(state, side); };
// Each gamble is marked in the log, so playback can show it in its pop-up.
const order = (state, side, text, data) => log(state, `${WHO[side]} orders`, text, data);
const mark = (state, side, kind, text, data) => order(state, side, text, { ...data, gamble: kind, side });

// Night air drop (French): more Ammo, or crates lost, sometimes into the wrong hands.
// Only when stocks run low: a night drop is an emergency, not the way the garrison is kept supplied.
export const canDrop = state => free(state, 'F') && state.ammo >= GAMBLE.drop.cost && state.ammo <= (GAMBLE.drop.below ?? 99) && state.weather !== 'Monsoon';
export function nightDrop(state, roll = Math.random()) {
  if (!canDrop(state)) return 'No night drop can be flown now.';
  const d = GAMBLE.drop;
  pay(state, 'F', d.cost);
  if (roll < d.good) {
    addAmmo(state, d.ammo);
    mark(state, 'F', 'drop', `Night air drop: the crates land inside the wire, +${d.ammo} Ammo (cost ${d.cost}).`, { fx: 'drop' });
  } else if (roll < d.good + d.lost) {
    mark(state, 'F', 'drop', `Night air drop: the crates are lost in the dark (cost ${d.cost} Ammo).`, { fx: 'warn' });
  } else {
    state.supply += d.enemy;
    mark(state, 'F', 'drop', `Night air drop: the parachutes drift into Viet Minh lines, who gain ${d.enemy} supply (cost ${d.cost} Ammo).`, { fx: 'warn' });
  }
  return '';
}

// Massed barrage (both): every enemy unit at one strongpoint, or nothing, or your own men.
export const canBarrage = (state, p, side) => free(state, side) && state[POOL[side]] >= GAMBLE.barrage.cost && p[other(side)].length > 0
  && (side === 'F' || !RULES.shellContested || contested(p));
export function massedBarrage(state, p, side, roll = Math.random()) {
  if (!canBarrage(state, p, side)) return 'No barrage can be fired there now.';
  const b = GAMBLE.barrage, foe = other(side), phase = `${WHO[side]} orders`;
  pay(state, side, b.cost);
  mark(state, side, 'barrage', `Massed barrage on ${name(p)} (cost ${b.cost} ${side === 'F' ? 'Ammo' : 'supply'}).`, { point: p.id, fx: 'shell' });
  if (side === 'V' && (spotted(state, phase, p) || dummyDraws(state, phase, p))) return '';
  const odds = b[side];
  if (roll < odds.good) {
    // Guns at long range, on a position not yet open, do less.
    let each = side === 'V' && !isOpen(state, p.id) ? 1 : b.damage;
    const stopped = side === 'V' ? Math.min(p.def, p.F.length * each) : 0;
    if (stopped) absorb(state, phase, p, stopped);
    let block = stopped;
    for (const u of [...p[foe]]) {
      const saved = Math.min(block, each);
      block -= saved;
      if (each > saved) hit(state, phase, p, [u], each - saved, 'Artillery barrage');
    }
  } else if (roll < odds.good + odds.miss) {
    order(state, side, `The shells fall wide of ${name(p)}.`, { point: p.id, fx: 'block' });
  } else if (p[side].length) {
    order(state, side, `Short rounds: the shells land among the ${WHO[side]} at ${name(p)}.`, { point: p.id, fx: 'warn' });
    sweep(state, p, side, 1, 'Artillery falling short', phase);
  } else order(state, side, `The shells fall short of ${name(p)}.`, { point: p.id, fx: 'block' });
  return '';
}

// Hold to the wire (French): wait for point-blank range. Twice the fire, or too late to fire at all.
export const canHold = (state, p) => free(state, 'F') && p.owner === 'F' && p.F.some(u => u.atk > 0) && p.V.some(canTake);
export function holdVolley(state, p, roll = Math.random()) {
  if (!canHold(state, p)) return 'There is no one to hold fire there.';
  spend(state, 'F');
  p.held = { turn: state.turn, good: roll < GAMBLE.hold.good };
  mark(state, 'F', 'hold', `The garrison at ${name(p)} is told to hold its fire until the enemy reach the wire.`, { point: p.id, fx: 'block' });
  return '';
}

// Night assault (Viet Minh): catch them asleep, or walk into the flares.
export const canNight = (state, p) => free(state, 'V') && p.owner === 'F' && isOpen(state, p.id) && p.F.length > 0
  && ready(state, p.V).some(canTake) && state.supply >= GAMBLE.night.cost;
export function nightAssault(state, p) {
  if (!canNight(state, p)) return 'No night assault can be mounted there now.';
  pay(state, 'V', GAMBLE.night.cost);
  p.night = state.turn;
  mark(state, 'V', 'night', `A night assault is ordered against ${name(p)} (cost ${GAMBLE.night.cost} supply).`, { point: p.id, fx: 'assault' });
  return '';
}

// Sap rush (Viet Minh): dig fast and shallow.
export const canRush = (state, p) => free(state, 'V') && p.owner === 'F' && isOpen(state, p.id) && p.sap < p.maxSap
  && p.V.some(canTake) && state.supply >= GAMBLE.rush.cost;
export const collapseOdds = state => (state.weather === 'Monsoon' ? GAMBLE.rush.collapseWet : GAMBLE.rush.collapse);
export function sapRush(state, p, roll = Math.random()) {
  if (!canRush(state, p)) return 'Your men cannot rush the saps there now.';
  const odds = collapseOdds(state);
  pay(state, 'V', GAMBLE.rush.cost);
  mark(state, 'V', 'rush', `The diggers rush the saps at ${name(p)} (cost ${GAMBLE.rush.cost} supply).`, { point: p.id, fx: 'dig' });
  if (roll >= odds) {
    pushSaps(state, p, -GAMBLE.rush.steps);
    order(state, 'V', `The rush pays off at ${name(p)}: saps ${p.sap}/${p.maxSap}.`, { point: p.id, fx: 'dig' });
  } else {
    order(state, 'V', `The sap collapses at ${name(p)}.`, { point: p.id, fx: 'warn' });
    pushSaps(state, p, 1);
    hit(state, 'Viet Minh orders', p, p.V.filter(canTake).slice(0, 1), GAMBLE.rush.damage, 'The collapse');
  }
  firstContact(state);
  return '';
}

const pct = n => Math.round(n * 100);
// What each button says, so the odds are known before it is pressed.
export const ODDS = {
  drop: () => `${pct(GAMBLE.drop.good)}%: +${GAMBLE.drop.ammo} Ammo. ${pct(GAMBLE.drop.lost)}%: lost. ${pct(1 - GAMBLE.drop.good - GAMBLE.drop.lost)}%: the Viet Minh get ${GAMBLE.drop.enemy} supply.`,
  barrage: state => { const o = GAMBLE.barrage[state.me]; return `${pct(o.good)}%: ${GAMBLE.barrage.damage} damage to every enemy here. ${pct(o.miss)}%: miss. ${pct(1 - o.good - o.miss)}%: 1 damage to your own men here.`; },
  hold: () => `${pct(GAMBLE.hold.good)}%: French fire ×2 here this turn. ${pct(1 - GAMBLE.hold.good)}%: they wait too long and do not fire.`,
  night: () => `${pct(GAMBLE.night.surprise)}%: French fire halved and assault +${GAMBLE.night.bonus}. ${pct(1 - GAMBLE.night.surprise)}%: flares, French fire +${GAMBLE.night.flares}.`,
  rush: state => `${pct(1 - collapseOdds(state))}%: saps +${GAMBLE.rush.steps}. ${pct(collapseOdds(state))}%: collapse, saps −1 and ${GAMBLE.rush.damage} damage to your front unit.`,
  march: () => `Free, and a unit may march again. ${pct(GAMBLE.march.stragglers)}%: stragglers, it loses ${GAMBLE.march.damage} HP.`,
};
