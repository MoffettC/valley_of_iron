// When the computer takes a chance. One gamble a turn, so the likeliest to pay comes first.
import { GAMBLE, RULES } from '../data/strongpoints.js';
import { canTake, strike } from './combat.js';
import { canDrop, nightDrop, canBarrage, massedBarrage, canHold, holdVolley, canNight, nightAssault, canRush, sapRush } from './gamble.js';

const best = (list, score) => list.map(p => [score(p), p]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0])[0]?.[1];
const attackers = p => p.V.filter(canTake);
const weight = p => (p.id === 'claudine' ? 2 : 0);

// Before the cards: short of Ammo, the French send for a night drop.
export function aiDrop(state) {
  if (canDrop(state) && state.ammo <= 3) nightDrop(state);
}

function frenchGamble(state) {
  // Safe to hold: whatever comes will not kill the front man.
  const wait = best(state.points.filter(p => canHold(state, p)), p => {
    const coming = attackers(p).reduce((n, u) => n + strike(u), 0) + 3 - p.def;
    return attackers(p).length && coming < p.F[0].hp ? p.V.length + weight(p) : 0;
  });
  if (wait) return holdVolley(state, wait);
  const shell = best(state.points.filter(p => canBarrage(state, p, 'F') && state.ammo > GAMBLE.barrage.cost),
    p => (p.V.length >= 2 || (p.V.length && !p.F.length) ? p.V.length + (p.F.length ? 0 : 1) + weight(p) : 0));
  if (shell) massedBarrage(state, shell, 'F');
}

function vietGamble(state) {
  const dark = best(state.points.filter(p => canNight(state, p)),
    p => (attackers(p).length >= 2 ? attackers(p).length + weight(p) + (p.sap < RULES.sapClose ? 2 : 0) : 0));
  if (dark) return nightAssault(state, dark);
  const shell = best(state.points.filter(p => canBarrage(state, p, 'V')),
    p => (p.F.length >= 2 ? p.F.length + weight(p) - p.def / 2 : 0));
  if (shell) return massedBarrage(state, shell, 'V');
  const rush = best(state.points.filter(p => canRush(state, p)),
    p => (p.sap < RULES.sapClose ? 3 : p.maxSap - p.sap >= 2 ? 1 : 0) + weight(p));
  if (rush) sapRush(state, rush);
}

export const aiGamble = (state, side) => (side === 'F' ? frenchGamble : vietGamble)(state);
