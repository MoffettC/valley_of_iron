// Turn order. Each turn the Viet Minh plan and commit first (the French then see which fronts have an Assault card),
// then the French plan and commit, then everything is revealed and fought.
import * as E from './engine.js';
import { aiTurn, learn, stanceF } from './ai.js';

export function newGame(me, opts = {}) {
  const s = E.newState(me, opts);
  if (s.ai.F) E.frenchStance(s, stanceF(s));
  beginTurn(s);
  return s;
}

// Steps 1 to 3 for the computer's side, up to where the player takes over.
export function beginTurn(s) {
  E.startTurn(s);
  if (s.ai.V) aiTurn(s, 'V', s.skill.V);
}

// The player has finished: whatever is still to do is done, then the turn is fought out and the next one begins.
export function endTurn(s) {
  if (s.over) return 'The battle is over.';
  if (!s.ai.F && s.offer) return 'Choose which cards to keep first.';
  const before = s.track;
  for (const side of ['V', 'F']) {
    if (s.commit.done[side]) continue;
    if (s.ai[side]) aiTurn(s, side, s.skill[side]);
    else { const error = E.commit(s, side); if (error) return error; }
  }
  E.resolve(s);
  learn(s);
  // Kept for the results window: what the turn came to.
  s.last = { turn: s.turn, fights: s.fights, order: s.orders.at(-1)?.turn === s.turn ? s.orders.at(-1) : null, boost: s.mods.boost,
    reserve: s.commit.reserve, assault: s.commit.assault, lost: s.lostNow, lostHow: { ...s.lostHow }, from: before, to: s.track };
  if (!s.over) beginTurn(s);
  return '';
}

// A whole battle between two computer players (for the balance tool).
export function playGame(opts = {}) {
  const s = E.newState('F', { ...opts, ai: { F: true, V: true } });
  beginTurn(s);
  let guard = 0;
  while (!s.over && guard++ < 40) endTurn(s);
  return s;
}
