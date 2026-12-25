// Organised retreats: once a position is crumbling and taking casualties, one French unit a turn can fall back inward.
import { CARDS } from '../data/cards.js';
import { RULES, FALLBACK } from '../data/strongpoints.js';
import { pointInfo } from './state.js';
import { canTake } from './combat.js';
import { log } from './logger.js';

export function retreatOptions(state, p) {
  if (state.over || state.retreated === state.turn || p.owner !== 'F' || !p.F.length) return [];
  if (p.hp > RULES.retreatTrench || !p.V.some(canTake) || !p.F.some(u => u.hp < u.maxHp)) return [];
  if ((state.retreats || 0) >= RULES.retreatMax || state.ammo < RULES.retreatCost) return [];
  return FALLBACK[p.id].map(id => state.points.find(x => x.id === id)).filter(x => x.owner === 'F' && x.F.length < 3);
}

// The unit marches in behind the others and cannot fire until next turn.
export function retreat(state, p, index, toId) {
  const to = retreatOptions(state, p).find(x => x.id === toId);
  if (!to || !p.F[index]) return 'That unit cannot fall back there.';
  const [unit] = p.F.splice(index, 1);
  unit.stun = unit.marched = state.turn;
  unit.hp = Math.max(1, unit.hp - RULES.retreatLoss);
  state.ammo -= RULES.retreatCost;
  state.retreats = (state.retreats || 0) + 1;
  to.F.push(unit);
  if (to.claim?.side === 'V') to.claim = null;
  state.retreated = state.turn;
  log(state, 'French orders', `${unit.hidden && state.me === 'V' ? 'A face-down unit' : CARDS[unit.id].name} falls back from ${pointInfo(p.id).name} to ${pointInfo(to.id).name} (cost ${RULES.retreatCost} Ammo, ${unit.hp}/${unit.maxHp} HP).`,
    { point: to.id, from: p.id, fx: 'march' });
  return '';
}

// The computer saves its most valuable unit, preferably to the command post or an empty position.
export function aiRetreat(state) {
  const value = u => CARDS[u.id].cost + u.hp / 2;
  const moves = state.points.flatMap(p => retreatOptions(state, p).flatMap(to => p.F.map((u, index) => ({
    p, to, index,
    score: value(u) + (to.id === 'claudine' ? 3 : 0) + (to.F.length ? 0 : 2) - (p.id === 'claudine' ? 6 : 0),
  }))));
  const best = moves.sort((a, b) => b.score - a.score)[0];
  if (best && best.score >= 5) retreat(state, best.p, best.index, best.to.id);
}
