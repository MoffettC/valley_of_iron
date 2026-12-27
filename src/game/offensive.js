// The general offensive: once a battle the Viet Minh announce it a turn ahead, and every assault that turn gets a bonus.
// The French see it coming, as the real build-ups before 30 March and 1 May could be seen.
import { RULES } from '../data/strongpoints.js';
import { isOpen } from './state.js';
import { log } from './logger.js';

export const canAnnounce = state => !state.over && !state.offensive && state.turn >= RULES.offensiveFrom && state.turn < RULES.turns;

export function announce(state) {
  if (!canAnnounce(state)) return 'The general offensive can be announced once, from turn 3, before the last turn.';
  state.offensive = state.turn + 1;
  log(state, 'Viet Minh orders', `The Viet Minh are massing: a general offensive comes next turn (every assault +${RULES.offensiveBonus}).`, { fx: 'warn', act: 'offensive' });
  return '';
}

// The computer announces when it has men gathered at two or more open positions, or late in the battle.
export function aiAnnounce(state) {
  if (!canAnnounce(state)) return;
  const massed = state.points.filter(p => p.owner === 'F' && isOpen(state, p.id) && p.V.filter(u => u.atk > 0).length >= 2).length;
  const rush = state.style?.V?.how === 'rush';
  if (massed >= (rush ? 1 : 2) || state.turn >= RULES.turns - 3) announce(state);
}
