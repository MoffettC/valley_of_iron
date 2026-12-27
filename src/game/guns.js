// French guns fire only on orders. Each gun may fire once a turn, for Ammo, at a Viet Minh unit on its own position
// or one next door. Mortars hit every unit there; a 105mm battery picks one.
import { CARDS } from '../data/cards.js';
import { RULES, neighbours, groupOf } from '../data/strongpoints.js';
import { pointInfo, holds } from './state.js';
import { hit, sweep, ready } from './combat.js';
import { log } from './logger.js';

export const FIRING = ['mortar', 'bty105'];
const name = p => pointInfo(p.id).name;

// Guns over open sights: Dominique's guns fire free while the French hold any of Dominique.
export const fireCost = (state, p) => (groupOf(p.id) === 'dominique' && holds(state, 'dominique') ? 0 : RULES.fireCost);

// Where a gun can reach with Viet Minh units to hit.
export function gunTargets(state, p) {
  return [p.id, ...neighbours(p.id)].map(id => state.points.find(x => x.id === id)).filter(x => x.V.length);
}

export const canFire = (state, p, u) => !state.over && u && FIRING.includes(u.id) && p.owner === 'F' && p.F.includes(u)
  && u.fired !== state.turn && u.stun !== state.turn && u.entered !== state.turn && state.ammo >= fireCost(state, p) && gunTargets(state, p).length > 0;

// target: the index of the Viet Minh unit to hit (105mm only); otherwise the front unit.
export function fireGun(state, p, index, toId, target = 0) {
  const u = p.F[index];
  if (!canFire(state, p, u)) return 'That gun cannot fire now.';
  const to = gunTargets(state, p).find(x => x.id === toId);
  if (!to) return 'Out of range: a gun reaches its own position and the ones next door.';
  const cost = fireCost(state, p);
  state.ammo -= cost;
  u.fired = state.turn;
  const where = to === p ? name(p) : `${name(to)} from ${name(p)}`;
  log(state, 'French orders', `${CARDS[u.id].name} fire on ${where} (cost ${cost} Ammo).`, { point: to.id, from: p.id, fx: 'shell', act: 'fire' });
  if (u.id === 'mortar') sweep(state, to, 'V', 1, 'Mortars', 'French guns', { french: true });
  else hit(state, 'French guns', to, [to.V[target] || to.V[0]], 2, '105mm Artillery', { french: true });
  return '';
}

// What the computer would hit: guessed at for a face-down unit.
const looks = u => (u.hidden ? 2 : u.atk + u.hp / 3);
export function aiFire(state) {
  for (const p of state.points) {
    for (let i = 0; i < p.F.length; i++) {
      const u = p.F[i];
      if (!canFire(state, p, u) || state.ammo - fireCost(state, p) < 1) continue;
      const options = gunTargets(state, p).map(to => {
        if (u.id === 'mortar') return { to, target: 0, score: to.V.length + (to.owner === 'F' ? 1 : 0) };
        const best = to.V.map((v, k) => [looks(v) + (v.hp <= 2 ? 2 : 0), k]).sort((a, b) => b[0] - a[0])[0];
        return { to, target: best[1], score: best[0] + (to.owner === 'F' ? 1 : 0) };
      }).sort((a, b) => b.score - a.score);
      if (options[0] && options[0].score >= 2) fireGun(state, p, i, options[0].to.id, options[0].target);
    }
  }
}
