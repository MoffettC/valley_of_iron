// Every card has a second use: once a turn a side may burn one for a little Ammo or supply instead of playing it.
import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { take, addAmmo, shortLines } from './state.js';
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
