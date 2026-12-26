// Every card has a second use: once a turn a side may burn one for a little Ammo or supply instead of playing it.
import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { take, addAmmo, shortLines, isOpen, pointInfo } from './state.js';
import { canTake, pushSaps } from './combat.js';
import { log } from './logger.js';

export const canBurn = (state, side) => !state.over && RULES.burn > 0 && state.burned?.[side] !== state.turn
  && (side === 'V' || (state.ammo < Math.min(RULES.ammoCap, RULES.burnLow) && state.hands.F.length >= RULES.burnCardsF));

export function burnCard(state, side, index) {
  const id = state.hands[side][index];
  if (!id || !canBurn(state, side)) return 'You can burn one card a turn, while there is room in the stores.';
  take(state, side, index);
  // Variants under test: a second card as the price.
  if (side === 'F') for (let n = 1; n < RULES.burnCardsF; n++) take(state, side, 0);
  (state.burned ||= {})[side] = state.turn;
  const gain = side === 'F' ? RULES.burnF + (shortLines(state) ? RULES.shortBurn : 0) : RULES.burnV;
  if (side === 'F') addAmmo(state, gain); else state.supply += gain;
  const who = side === 'F' ? 'French' : 'Viet Minh';
  // The computer's burnt card stays unnamed: what it gives up says something about what it kept.
  log(state, `${who} orders`, `${who} burn ${side === state.me ? CARDS[id].name : 'a card'} for +${gain} ${side === 'F' ? 'Ammo' : 'supply'}.`,
    { act: 'burn', side, burnt: id, fx: 'drop' });
  return '';
}

// The same once-a-turn burn can go into earthworks at one strongpoint instead.
export function canWorks(state, side, p) {
  if (state.over || !RULES.burn || state.burned?.[side] === state.turn || p.owner !== 'F') return false;
  if (side === 'F') return p.F.length > 0 && (p.def < RULES.maxDef || p.hp < p.maxHp);
  return isOpen(state, p.id) && p.V.some(canTake) && p.sap < p.maxSap;
}

export function burnWorks(state, side, index, p) {
  const id = state.hands[side][index];
  if (!id || !canWorks(state, side, p)) return 'No earthworks can be dug there now.';
  take(state, side, index);
  (state.burned ||= {})[side] = state.turn;
  const who = side === 'F' ? 'French' : 'Viet Minh';
  const dug = side === 'V' ? 'saps advance 1' : p.def < RULES.maxDef ? '+1 Defence' : '1 trench repaired';
  log(state, `${who} orders`, `${who} burn ${side === state.me ? CARDS[id].name : 'a card'} into the earthworks at ${pointInfo(p.id).name}: ${dug}.`,
    { act: 'works', side, burnt: id, point: p.id, fx: side === 'V' ? 'dig' : 'block' });
  if (side === 'V') pushSaps(state, p, -1);
  else if (p.def < RULES.maxDef) p.def += 1;
  else p.hp += 1;
  return '';
}
