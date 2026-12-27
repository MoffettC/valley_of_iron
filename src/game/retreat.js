// Orders that use no card: marching between strongpoints, and digging in.
import { firstContact } from './effects.js';
import { CARDS, GUNS } from '../data/cards.js';
import { charge, power, hit, lose, capture, ready, strike, sweep, canTake } from './combat.js';
import { RULES, POINTS, ARMOUR, GAMBLE, CUT_OFF, neighbours, behind, DIST, isHQ, isOuter, groupOf, DROP_ZONES } from '../data/strongpoints.js';
import { spend, hasGambled } from './gamble.js';
import { pointInfo, isOpen, other, serve, freshLoss, room, makeUnit } from './state.js';
import { log } from './logger.js';

// Units march along the lines drawn on the map. Isabelle has none to the rest of the camp: it is cut off.
export { neighbours };
const POOL = { F: 'ammo', V: 'supply' };
const WHO = { F: 'French', V: 'Viet Minh' };
// What the other side can see of a unit: a face-down card is guessed at, not read.
const seenAtk = u => (u.hidden ? 2 : u.atk);
const seenHp = u => (u.hidden ? 3 : u.hp);

// Whether the men in front could overrun this garrison outright.
export const overrun = p => p.V.reduce((n, u) => n + (GUNS.includes(u.id) ? 0 : seenAtk(u)), 0) >= p.F.reduce((n, u) => n + u.hp, 0) + p.def;

// A French retreat: back along a line to a position nearer the command post that they still hold.
export const isRetreat = (p, side, to) => side === 'F' && !!to && to.owner === 'F' && behind(p.id, to.id);

// Leaving a fight costs more, and men are hit on the way out. A French retreat costs nothing.
export function moveCost(p, side, unit, turn, to, state) {
  // Distant guns do not pin men in place.
  const engaged = p[other(side)].some(u => !GUNS.includes(u.id));
  const armoured = ARMOUR.includes(unit?.id);
  // The enemy's own smoke covers men leaving the turn after it is laid.
  const hidden = side === 'F' && turn !== undefined && p.smoke === turn - 1;
  // A fighting withdrawal covers everyone who leaves this turn.
  if (side === 'F' && turn !== undefined && p.withdraw === turn) return { engaged: false, cost: 0, loss: 0 };
  if (isRetreat(p, side, to)) return { engaged, cost: 0, loss: 0, retreat: true };
  // Defence in depth: the strategy bonus makes the next march free.
  if (side === 'F' && state && state.freeMarch === turn) return { engaged, cost: 0, loss: engaged ? RULES.moveLossF : 0, free: true };
  if (engaged && hidden) return { engaged: false, cost: RULES.moveCost, loss: 0, smoked: true };
  if (engaged && armoured) return { engaged, cost: RULES.moveCost, loss: 1 };
  return { engaged, cost: engaged ? RULES.moveEngaged : RULES.moveCost, loss: engaged ? RULES['moveLoss' + side] : 0 };
}

// Where one unit can march this turn.
export function moveOptions(state, p, side, index) {
  const unit = p[side][index];
  if (state.over || !unit || unit.entered === state.turn || unit.moved === state.turn || unit.stun === state.turn) return [];
  return reach(state, p, side).filter(to => state[POOL[side]] >= moveCost(p, side, unit, state.turn, to, state).cost);
}
// The Viet Minh do not redeploy: their men march only forward, toward the command post, and never out of a fight.
const forward = (p, to) => behind(p.id, to.id) || DIST[to.id] < DIST[p.id];
const reach = (state, p, side) => (side === 'V' && p.F.some(u => !GUNS.includes(u.id)) ? [] : neighbours(p.id).map(id => state.points.find(x => x.id === id))
  .filter(to => to[side].length < room(to, side) && (side === 'F' || ((to.owner === 'V' || isOpen(state, to.id)) && forward(p, to)))));

// A forced march is free and open to men who have already moved, at the risk of stragglers.
export function forceOptions(state, p, side, index) {
  const unit = p[side][index];
  if (state.over || !unit || hasGambled(state, side) || unit.entered === state.turn || unit.stun === state.turn) return [];
  return reach(state, p, side);
}

export function march(state, p, side, index, toId, forced = false, roll = Math.random()) {
  const to = (forced ? forceOptions : moveOptions)(state, p, side, index).find(x => x.id === toId);
  if (!to) return 'That unit cannot march there.';
  const { engaged, cost: price, loss, free } = moveCost(p, side, p[side][index], state.turn, to, state);
  const cost = forced ? 0 : price;
  if (free && !forced) state.freeMarch = null;
  // Men seen leaving a position under attack: the enemy cannot tell this from a feigned withdrawal.
  if (side === 'F' && engaged) p.pullout = state.turn;
  const [unit] = p[side].splice(index, 1);
  serve(state, p, unit);
  unit.moved = state.turn;
  if (engaged) {
    unit.marched = state.turn;
    // Men who must break contact may arrive too spent to fight; armour never does.
    if (RULES.engagedStun && !ARMOUR.includes(unit.id)) unit.stun = state.turn;
    unit.hp = Math.max(1, unit.hp - loss);
    if (side === 'F') state.retreats = (state.retreats || 0) + 1;
  }
  state[POOL[side]] -= cost;
  const straggled = forced && roll < GAMBLE.march.stragglers;
  if (forced) spend(state, side);
  if (straggled) unit.hp = Math.max(1, unit.hp - GAMBLE.march.damage);
  to[side].push(unit);
  serve(state, to, unit);
  if (to.claim && to.claim.side !== side) to.claim = null;
  const label = unit.hidden && state.me !== side ? 'A face-down unit' : CARDS[unit.id].name;
  log(state, `${WHO[side]} orders`, `${label} ${forced ? 'force-marches' : engaged ? 'falls back' : 'marches'} from ${pointInfo(p.id).name} to ${pointInfo(to.id).name} (cost ${cost}${engaged || straggled ? `, ${unit.hp}/${unit.maxHp} HP` : ''}).${straggled ? ' Stragglers are lost on the way.' : ''}`,
    { point: to.id, from: p.id, fx: 'march', move: side, ...(forced && { gamble: 'march', side }) });
  const flare = to.traps.indexOf('trap');
  if (side === 'V' && flare >= 0) {
    to.traps.splice(flare, 1);
    log(state, 'Card effects', `Trip-Flares at ${pointInfo(to.id).name} go off as the Viet Minh arrive.`, { point: to.id, fooled: 'V', decoy: 'trap' });
    sweep(state, to, 'V', 3, 'Trip-Flares');
  }
  firstContact(state);
  return '';
}

// The Viet Minh counterpart to digging in: porters and diggers push a sap forward, once a turn.
export const canSap = (state, p) => !state.over && state.sapped !== state.turn && p.owner === 'F' && isOpen(state, p.id)
  && p.V.some(u => !GUNS.includes(u.id)) && p.sap < p.maxSap && state.supply >= RULES.sapOrderCost;

export function extendSaps(state, p) {
  if (!canSap(state, p)) return 'Your men cannot dig forward there now.';
  p.sap += 1;
  state.supply -= RULES.sapOrderCost;
  state.sapped = state.turn;
  log(state, 'Viet Minh orders', `Porters and diggers push the saps at ${pointInfo(p.id).name} forward (${p.sap} of ${p.maxSap}, cost ${RULES.sapOrderCost} supply).`, { point: p.id, fx: 'dig', act: 'sap' });
  firstContact(state);
  return '';
}
// The computer digs where the next step counts for most.
export function aiSap(state) {
  const best = state.points.filter(p => canSap(state, p))
    .sort((a, b) => (b.sap + 1 === RULES.sapClose) - (a.sap + 1 === RULES.sapClose) || isHQ(b.id) - isHQ(a.id) || b.V.length - a.V.length)[0];
  if (best) extendSaps(state, best);
}

// Counter-attack: the infantry of neighbouring positions go back for a position lost lately, or (a relief attack)
// strike the attackers at a French position next door and join its garrison.
const isInfantry = u => u.atk > 0 && !GUNS.includes(u.id);
// A French position with the enemy on it: neighbours can come to its help.
export const besieged = p => p.owner === 'F' && p.F.length > 0 && p.V.some(canTake);
// The nearest men go first; for a lost position, with too few next door, the reserve comes up from anywhere the lines still reach.
export function counterForce(state, p) {
  const relief = besieged(p);
  if (CUT_OFF.includes(p.id) && !relief) return [];
  const near = neighbours(p.id);
  return state.points
    .filter(x => x.owner === 'F' && x.id !== p.id && (!CUT_OFF.includes(x.id) || near.includes(x.id)) && ((RULES.counterReserve && !relief) || near.includes(x.id)))
    .flatMap(from => {
      const men = ready(state, from.F).filter(isInfantry).map(u => ({ u, from, near: near.includes(from.id) }))
        .sort((a, b) => strike(b.u) - strike(a.u));
      // A garrison with the enemy in front of it always leaves one unit behind.
      return from.V.length && men.length === from.F.length ? men.slice(0, -1) : men;
    })
    .sort((a, b) => b.near - a.near || Boolean(a.from.V.length) - Boolean(b.from.V.length) || strike(b.u) - strike(a.u)).slice(0, 3);
}
export const canCounter = (state, p) => !state.over && p.struck !== state.turn && (freshLoss(state, p) || besieged(p))
  && state.ammo >= RULES.counterCost && counterForce(state, p).length > 0
  && (!besieged(p) || p.F.length < room(p, 'F'));
const counterStrength = (state, force) => charge(state, force.map(x => x.u)) + force.length * RULES.counterBonus;

export function counterAttack(state, p) {
  if (!canCounter(state, p)) return 'No counter-attack can be made there now.';
  const relief = besieged(p);
  const force = counterForce(state, p).slice(0, relief ? room(p, 'F') - p.F.length : 3), name = pointInfo(p.id).name, phase = 'French counter-attack';
  state.ammo -= RULES.counterCost;
  p.struck = state.turn;
  log(state, 'French orders', `${relief ? 'Relief attack at' : 'Counter-attack on'} ${name}: ${force.map(x => CARDS[x.u.id].name).join(', ')} go in from next door (cost ${RULES.counterCost} Ammo).`, { point: p.id, fx: 'assault', act: 'counter' });
  // Covering fire from the guns comes down first.
  if (RULES.counterPrep) sweep(state, p, 'V', RULES.counterPrep, 'French covering fire', phase);
  hit(state, phase, p, p.V, counterStrength(state, force), 'The counter-attack', { french: true });
  // Those still standing fire back at the men who came.
  let reply = power(ready(state, p.V));
  for (const { u, from } of force) {
    if (reply <= 0) break;
    const before = u.hp;
    hit(state, phase, from, [u], reply, 'Viet Minh defenders');
    reply -= before;
  }
  // A relief attack does not have to clear the position: the survivors join the garrison.
  if (relief) {
    for (const { u, from } of force) {
      if (u.hp <= 0 || !from.F.includes(u) || p.F.length >= room(p, 'F')) continue;
      from.F.splice(from.F.indexOf(u), 1);
      u.moved = state.turn;
      p.F.push(u);
      serve(state, p, u);
    }
    log(state, phase, `The relief attack at ${name} is in: ${p.V.length ? `${p.V.length} Viet Minh unit${p.V.length > 1 ? 's' : ''} still there` : 'the attackers are gone'}.`, { point: p.id, fx: p.V.length ? 'warn' : 'block' });
    firstContact(state);
    return '';
  }
  if (p.V.filter(isInfantry).length > 1) {
    log(state, phase, `The counter-attack on ${name} is thrown back.`, { point: p.id, fx: 'warn' });
    return '';
  }
  // A lone unit cannot hold what it has just taken.
  p.V.forEach(u => lose(state, p, u, 'The counter-attack'));
  p.V = [];
  for (const { u, from } of force) {
    if (u.hp <= 0 || !from.F.includes(u)) continue;
    from.F.splice(from.F.indexOf(u), 1);
    u.moved = state.turn;
    p.F.push(u);
    serve(state, p, u);
  }
  capture(state, p, 'F');
  firstContact(state);
  return '';
}
// The computer goes back when it expects no more than one unit to be left facing it,
// and sends help next door when it expects to kill at least one attacker.
export function aiCounter(state) {
  for (const p of state.points.filter(x => canCounter(state, x))) {
    let left = counterStrength(state, counterForce(state, p));
    const kills = p.V.filter(u => { const hp = seenHp(u) - RULES.counterPrep; if (hp <= 0) return true; const killed = left >= hp; left -= hp; return killed; });
    const standing = p.V.filter(u => !kills.includes(u) && (u.hidden || isInfantry(u)));
    if (besieged(p)) {
      if (kills.length >= 1 && state.ammo >= RULES.counterCost + 1) counterAttack(state, p);
    } else if (standing.length <= 1 && state.ammo >= RULES.counterCost) counterAttack(state, p);
  }
}

// A decoy garrison: an empty French position is seen to fill up. It is a Hollow Bunker, face-down.
export const canDecoy = (state, p) => !state.over && state.decoyed !== state.turn && p.owner === 'F' && !p.F.length
  && (p.V.length > 0 || isOpen(state, p.id)) && state.ammo >= RULES.decoyCost;
export function decoyGarrison(state, p) {
  if (!canDecoy(state, p)) return 'A decoy garrison needs an empty position you hold, once a turn.';
  const unit = makeUnit('hollow', { title: 'Decoy garrison' });
  unit.entered = state.turn;
  serve(state, p, unit);
  p.F.push(unit);
  state.ammo -= RULES.decoyCost;
  state.decoyed = state.turn;
  log(state, 'French orders', `French troops are seen moving into ${pointInfo(p.id).name}.`, { point: p.id, fx: 'march', act: 'decoy' });
  return '';
}

// A feigned withdrawal: the garrison is seen pulling out, but stays and waits. The next assault walks into crossfire.
export const canFeign = (state, p) => !state.over && state.feigned !== state.turn && p.owner === 'F'
  && ready(state, p.F).filter(isInfantry).length >= 2 && p.V.some(canTake) && state.ammo >= RULES.feignCost;
export function feignWithdrawal(state, p) {
  if (!canFeign(state, p)) return 'A feigned withdrawal needs two infantry facing an attack, once a turn.';
  p.feign = state.turn;
  p.pullout = state.turn;
  state.ammo -= RULES.feignCost;
  state.feigned = state.turn;
  log(state, 'French orders', `The French at ${pointInfo(p.id).name} appear to be pulling out.`, { point: p.id, fx: 'march', act: 'feign' });
  return '';
}
// The computer feigns where it has the men and the enemy is coming in numbers.
export function aiFeign(state) {
  const best = state.points.filter(p => canFeign(state, p) && p.V.filter(canTake).length >= 2)
    .sort((a, b) => b.V.length - a.V.length)[0];
  if (best && state.ammo >= RULES.feignCost + 1 && Math.random() < 0.6) feignWithdrawal(state, best);
}
// An empty French position the enemy can reach soon gets a decoy, now and then.
export function aiDecoy(state) {
  const spot = state.points.filter(p => canDecoy(state, p) && !CUT_OFF.includes(p.id) && (p.V.length || isOpen(state, p.id)))
    .sort((a, b) => b.V.length - a.V.length || DIST[a.id] - DIST[b.id])[0];
  if (spot && state.ammo >= RULES.decoyCost + 2 && Math.random() < 0.5) decoyGarrison(state, spot);
}

// An order that is always to hand: spend Ammo to fill sandbags, once a turn.
export const canDig = (state, p) => !state.over && state.dug !== state.turn && p.owner === 'F' && p.F.length > 0
  && p.def < RULES.maxDef && state.ammo >= RULES.digCost;

export function digIn(state, p) {
  if (!canDig(state, p)) return 'Your men cannot dig in there now.';
  p.def += 1;
  state.ammo -= RULES.digCost;
  state.dug = state.turn;
  log(state, 'French orders', `The garrison digs in at ${pointInfo(p.id).name}: +1 Defences (${p.def} now, cost ${RULES.digCost} Ammo).`, { point: p.id, fx: 'block', act: 'dig' });
  return '';
}

const value = u => CARDS[u.id].cost + u.hp / 2;
const attack = units => units.reduce((n, u) => n + (u.hidden ? 2 : u.atk), 0);

// Every march open to a side right now.
const moves = (state, side) => state.points.flatMap(p => p[side].flatMap((u, index) =>
  moveOptions(state, p, side, index).map(to => ({ p, to, u, index }))));

// How the computer French mean to fight (state.style.F): where they want their men.
export function wants(state, id) {
  const style = state.style?.F;
  // Isabelle is cut off on her own: no strategy sends its men there.
  if (style === 'outer') return DROP_ZONES.includes(id) || isHQ(id);
  if (style === 'inner') return !isOuter(id);
  // In depth: the outer line early, everything behind it later.
  if (style === 'depth') return state.turn <= 4 ? DROP_ZONES.includes(id) : !isOuter(id);
  if (style === 'points') return (state.style.points || []).includes(groupOf(id)) || isHQ(id);
  return true;
}

function frenchMoveScore(state, { p, to, u }) {
  const open = isOpen(state, to.id);
  const engaged = p.V.length > 0;
  // Falling back: a free retreat out of a position that is about to go, or (in depth, or not wanted) out of any fight.
  if (engaged && isRetreat(p, 'F', to) && !isHQ(p.id)) {
    const doomed = overrun(p) || (p.hp === 0 && p.V.filter(canTake).length >= p.F.length);
    const yields = !wants(state, p.id) && p.V.filter(canTake).length >= p.F.length;
    if (doomed || yields) return 6 + value(u) / 2 + (to.F.length < 2 ? 2 : 0) + (wants(state, to.id) ? 1 : 0);
  }
  // Men under fire can be moved too, so long as someone stays or nothing is lost by going.
  const spare = (!engaged || !RULES.engagedStun) && (p.F.length >= 2 || !isOpen(state, p.id) || p.owner === 'V');
  if (to.owner === 'V') {
    const fresh = freshLoss(state, to);
    return spare && attack(to.F) + u.atk + (fresh ? RULES.counterBonus : 0) >= to.V.reduce((n, x) => n + seenHp(x), 0) / 2 ? (fresh ? 9 : 5) + u.atk : 0;
  }
  // Men covered by a fighting withdrawal get out before they are overrun.
  if (engaged && p.withdraw === state.turn && !isHQ(p.id) && overrun(p)) return 8 + (isHQ(to.id) ? 3 : 0);
  // Pull a wounded veteran out of a crumbling position.
  if (engaged) {
    if (p.smoke === state.turn - 1 && spare && p.V.length > p.F.length && !isHQ(p.id)) return 5 + (isHQ(to.id) ? 3 : 0);
    if (p.hp > 1 || u.hp >= u.maxHp || isHQ(p.id)) return 0;
    return value(u) + (isHQ(to.id) ? 3 : 0) + (to.F.length ? 0 : 2) - 1;
  }
  if (!spare) return 0;
  // A badly wounded unit out of the fight goes back to rest (and to the hospital at Claudine).
  if (u.hp <= u.maxHp / 2 && isRetreat(p, 'F', to) && !to.V.length) return 4 + (isHQ(to.id) ? 1 : 0);
  if (!to.F.length && open) return 7 + u.atk / 2 + (wants(state, to.id) ? 1 : -2);
  if (isHQ(to.id) && to.V.length) return 7 + u.atk - to.F.length;
  if (to.V.length > to.F.length) return 5 + u.atk / 2 - to.F.length + (wants(state, to.id) ? 1 : -1);
  return 0;
}

function vietMoveScore(state, plan, { p, to, u }) {
  const engaged = p.F.length > 0;
  if (to.owner === 'V') {
    // A stepping stone towards the command post.
    const nearer = !engaged && DIST[to.id] < DIST[p.id];
    return nearer ? 5 : to.F.length && !to.V.length ? 6 : 0;
  }
  let score = (plan.targets.includes(to.id) ? 3 : 0) + (isHQ(to.id) ? 8 : 0) - to.V.length * 1.5 + (to.pullout === state.turn ? 2 : 0);
  if (!to.F.length && !GUNS.includes(u.id)) score += 6;
  if (GUNS.includes(u.id) && !to.F.length) return 0;
  if (engaged) return isHQ(to.id) || !to.F.length || p.V.length >= 3 ? score - 2 : 0;
  return score + (p.owner === 'V' ? 4 : 1) - (pointInfo(p.id).after.length ? 2 : 0);
}

// The computer marches its best candidates one at a time, keeping something back for cards.
export function aiMarch(state, side, plan) {
  for (let n = 0; n < 4; n++) {
    const best = moves(state, side)
      .map(m => ({ ...m, score: side === 'F' ? frenchMoveScore(state, m) : vietMoveScore(state, plan, m) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best || best.score < 4) return;
    const { cost } = moveCost(best.p, side, best.p[side][best.index], state.turn, best.to, state);
    // The French keep 1 Ammo in hand, unless the march is free.
    if (cost && state[POOL[side]] - cost < (side === 'F' ? 1 : 0)) return;
    march(state, best.p, side, best.index, best.to.id);
  }
}

// A march worth making that only a forced one can manage.
export function aiForce(state, side, plan) {
  const options = state.points.flatMap(p => p[side].flatMap((u, index) => (moveOptions(state, p, side, index).length ? []
    : forceOptions(state, p, side, index).map(to => ({ p, to, u, index })))))
    .map(m => ({ ...m, score: side === 'F' ? frenchMoveScore(state, m) : vietMoveScore(state, plan, m) }))
    .sort((a, b) => b.score - a.score);
  if (options[0]?.score >= 7) march(state, options[0].p, side, options[0].index, options[0].to.id, true);
}

export function aiDig(state) {
  const best = state.points.filter(p => canDig(state, p) && p.V.length)
    .sort((a, b) => isHQ(b.id) - isHQ(a.id) || a.def - b.def)[0];
  if (best && state.ammo >= RULES.digCost + 1) digIn(state, best);
}
