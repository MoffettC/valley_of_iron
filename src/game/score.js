// Victory points. The Viet Minh win at once if every Claudine position falls; otherwise, when the last turn ends,
// the higher score wins and a tie goes to the French.
import { CARDS } from '../data/cards.js';
import { RULES, DROP_ZONES, isOuter, isHQ } from '../data/strongpoints.js';

const real = l => !CARDS[l.id].hidden;
export function score(state) {
  const losses = state.losses || [];
  const taken = state.points.filter(p => p.owner === 'V');
  const held = taken.reduce((n, p) => n + (isOuter(p.id) ? RULES.vpOuter : RULES.vpInner), 0);
  const killedF = losses.filter(l => l.side === 'F' && real(l)).length;
  const killedV = losses.filter(l => l.side === 'V' && real(l)).length;
  const V = { held, units: killedF * RULES.vpFrenchUnit };
  const F = { days: state.vpBank || 0, units: Math.floor(killedV / RULES.vpVietUnits) };
  return {
    V: V.held + V.units, F: F.days + F.units,
    lines: {
      V: [[`${taken.length} position${taken.length === 1 ? '' : 's'} taken`, V.held], [`${killedF} French unit${killedF === 1 ? '' : 's'} destroyed`, V.units]],
      F: [['drop zones held, turn by turn', F.days], [`${killedV} Viet Minh units destroyed (1 per ${RULES.vpVietUnits})`, F.units]],
    },
  };
}

// At the end of each turn, every northern drop zone the French still hold banks a point.
export function bank(state) {
  const n = state.points.filter(p => DROP_ZONES.includes(p.id) && p.owner === 'F').length * RULES.vpHeldTurn;
  state.vpBank = (state.vpBank || 0) + n;
  return n;
}

export const claudineFallen = state => state.points.filter(p => isHQ(p.id)).every(p => p.owner === 'V');
