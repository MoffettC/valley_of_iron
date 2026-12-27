// How sharp the computer plays. A level is the share of its chances it takes as well as it knows how: the best card
// and order, and each chance to march, burn, gamble, dig and use a second ability. Figures are per side, set with
// tools/balance.mjs so that a player right about 60% of the time wins a little over half their games.
export const LEVELS = {
  regular: { name: 'Regular', note: 'Makes some mistakes, as a person would.', F: 0.47, V: 0.74 },
  veteran: { name: 'Veteran', note: 'Takes every chance it sees. How every game before this setting was played.', F: 1, V: 1 },
};

// state.skill and state.rates are only ever set for a side the computer plays (or the harness's test players).
// Nothing is rolled at full strength, so a full-strength game deals out exactly as before.
export function takes(state, side, habit) {
  const rate = state.rates?.[side]?.[habit] ?? state.skill?.[side] ?? 1;
  return rate >= 1 || (rate > 0 && Math.random() < rate);
}
