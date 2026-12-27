// Damage, assaults, saps and capture.
import { CARDS, GUNS } from '../data/cards.js';
import { RULES, POINTS, GAMBLE, SMOKE, SMOKE_RUSH, neighbours, isHQ } from '../data/strongpoints.js';
import { pointInfo, holds, take, addAmmo, isOpen, serve } from './state.js';
import { log } from './logger.js';
import { reveal, stakes } from './yomi.js';

const name = p => pointInfo(p.id).name;
// Wounded men hit less hard in an assault: attack falls with the share of health lost, never below 1.
export const strike = u => (u.atk > 0 ? Math.max(1, Math.round(u.atk * u.hp / u.maxHp)) : 0);
export const power = units => units.reduce((sum, u) => sum + u.atk, 0);
// Men attacking out of their trenches hit less hard when wounded.
export const charge = (state, units) => ready(state, units).reduce((n, u) => n + strike(u) + (u.id === 'moroc' ? 1 : 0), 0);
export const ready = (state, units) => units.filter(u => u.stun !== state.turn);
const frenchFire = (state, units) => ready(state, units).reduce((n, u) => n + u.atk, 0);

// A face-down Dummy Tanks card draws the shelling instead.
export function dummyDraws(state, phase, p) {
  const i = p.F.findIndex(u => u.id === 'dummy' && u.hidden);
  if (i < 0) return false;
  p.F.splice(i, 1);
  addAmmo(state, 1);
  log(state, phase, `Dummy Tanks at ${name(p)} draw the enemy fire: the shelling is wasted.`, { point: p.id, fooled: 'V', decoy: 'dummy' });
  return true;
}

export function discardFrench(state, reason) {
  const lost = state.hands.F.at(-1);
  if (lost) take(state, 'F', state.hands.F.length - 1);
  if (lost) log(state, 'Card effects', `${reason}: the French discard ${CARDS[lost].name}.`);
}

export function cleanUp(p) {
  p.F = p.F.filter(u => u.hp > 0);
  p.V = p.V.filter(u => u.hp > 0);
}

const SHELLING = /Mountain gun|Mortar Salvo|Artillery|Katyusha|Napalm|Mine|Counter-Battery|Ranging/;

// Kept for the battle report.
export function lose(state, p, u, by) {
  serve(state, p, u);
  (state.losses ||= []).push({ turn: state.turn, side: CARDS[u.id].side, id: u.id, title: u.title, uid: u.uid, point: p.id, by });
}

// data.french marks a step of French fire, which playback waits on.
function damage(state, phase, p, u, amount, source, data = {}) {
  if (u.id === 'legion' && p.hp > 0) amount -= 1;
  if (CARDS[u.id].side === 'F' && p.standfast === state.turn) amount -= 1;
  const dealt = Math.max(0, Math.min(u.hp, amount));
  u.hp -= dealt;
  // Paper Battalion is found out only by shooting at it.
  const paper = u.id === 'paper' && u.hidden;
  u.hidden = false;
  if (dealt && u.hp <= 0) lose(state, p, u, source);
  log(state, phase, `${source} deals ${dealt} damage to ${CARDS[u.id].name} at ${name(p)} (${u.hp}/${u.maxHp} HP left).`,
    { ...data, ...(paper && { fooled: 'F', decoy: 'paper' }), point: p.id, fx: data.french ? 'fire' : SHELLING.test(source) ? 'shell' : 'hit', unit: CARDS[u.id].name, n: dealt, target: u.id, source });
  return dealt;
}

// The pace of the battle: blows on each side are scaled (RULES.hurtF, hurtV), never to nothing.
const scaled = (state, units, amount) => {
  const side = units[0] && CARDS[units[0].id].side;
  const k = side === 'F' ? RULES.hurtF ?? 1 : RULES.hurtV ?? 1;
  return amount > 0 && k !== 1 ? Math.max(1, Math.round(amount * k)) : amount;
};

// Hits the front unit first and spills onto the next.
export function hit(state, phase, p, units, amount, source, data) {
  amount = scaled(state, units, amount);
  for (const u of units) {
    if (amount <= 0) break;
    // What the Legion shrugs off is used up: it does not pass to the man behind.
    const shrugged = u.id === 'legion' && p.hp > 0 ? 1 : 0;
    amount -= damage(state, phase, p, u, amount, source, data) + shrugged || 1;
  }
  cleanUp(p);
}

// Hits every unit on one side.
export function sweep(state, p, side, amount, source, phase = 'Card effects', data) {
  const each = scaled(state, p[side], amount);
  p[side].forEach(u => damage(state, phase, p, u, each, source, data));
  cleanUp(p);
}

export function absorb(state, phase, p, amount) {
  const blocked = Math.min(p.def, amount);
  if (blocked) {
    p.def -= blocked;
    log(state, phase, `Defences at ${name(p)} block ${blocked} damage and are used up (${p.def} left).`, { point: p.id, fx: 'block' });
  }
  return amount - blocked;
}

// Spotter planes have found the enemy guns: one shelling here goes wide.
export function spotted(state, phase, p) {
  if (!p.spotter) return false;
  p.spotter = false;
  log(state, phase, `Spotter Planes over ${name(p)}: the enemy shelling misses.`, { point: p.id, fx: 'block' });
  return true;
}

// Direct fire from a gun or a marksman before the infantry go in.
function support(state, phase, p) {
  // Guns firing on a position that is not yet open are at long range and do 1 damage.
  const far = !isOpen(state, p.id);
  for (const u of ready(state, p.V)) {
    if (u.id === 'howitzer') barrage(state, phase, p, far);
    if (u.id === 'gun75' && p.F.length && !spotted(state, phase, p) && !dummyDraws(state, phase, p)) hit(state, phase, p, p.F.slice(0, 1), (far ? 1 : 2) + gunBonus(state), 'Mountain gun');
    if (u.id === 'sniper' && p.F.length) hit(state, phase, p, [[...p.F].sort((a, b) => a.hp - b.hp)[0]], 1, 'Sniper fire');
  }
}

// Viet Minh guns grow through the battle: from level 2 every shell does 1 more.
export const gunBonus = state => ((state.guns || 0) >= 2 ? 1 : 0);
export function barrage(state, phase, p, far, power = 2) {
  if (spotted(state, phase, p)) return;
  if (dummyDraws(state, phase, p)) return;
  power += gunBonus(state);
  const left = absorb(state, phase, p, far ? 1 : power - (holds(state, 'beatrice') ? 1 : 0));
  if (left) hit(state, phase, p, p.F, left, 'Artillery');
}

// French guns fire only on orders now (guns.js). Kept so older callers do nothing.
export function mortar() {}

// Positive steps push the saps back, negative steps advance them.
export function pushSaps(state, p, steps) {
  if (steps > 0 && p.V.some(u => u.id === 'd308')) return;
  // Dummy Saps: a French raid clears the dummies before it reaches the real diggings.
  if (steps > 0 && p.fake) {
    const cleared = Math.min(p.fake, steps);
    p.fake -= cleared;
    steps -= cleared;
    log(state, 'Sapping', `${cleared} of the saps at ${name(p)} were dummies: the raid finds empty trenches.`, { point: p.id, fooled: 'F', decoy: 'fakesap' });
    if (!steps) return;
  }
  const before = p.sap;
  p.sap = Math.max(0, Math.min(p.maxSap, p.sap - steps));
  if (p.sap !== before) log(state, 'Sapping', `Saps at ${name(p)}: ${before} to ${p.sap} of ${p.maxSap}.`, { point: p.id, fx: 'dig' });
}

export const canTake = u => u.atk > 0 && !GUNS.includes(u.id);

// A strongpoint changes hands only after a full turn with no enemy unit on it.
function contest(state, p, side) {
  // The command post has nowhere to fall back to: it goes the moment its last defender does.
  if (p.id === 'claudine' && side === 'V') return capture(state, p, side);
  if (p.claim?.side === side) {
    if (p.claim.turn < state.turn) capture(state, p, side);
    return;
  }
  p.claim = { side, turn: state.turn };
  const beaten = side === 'V' ? 'F' : 'V';
  const wiped = (state.losses || []).some(l => l.turn === state.turn && l.point === p.id && l.side === beaten);
  const what = wiped ? `The last ${beaten === 'F' ? 'French' : 'Viet Minh'} defenders of ${name(p)} have fallen.` : `${name(p)} is undefended.`;
  log(state, 'Control', `${what} ${side === 'V' ? 'The Viet Minh take it' : 'The French retake it'} next turn unless ${side === 'V' ? 'the French' : 'the Viet Minh'} return.`, { point: p.id, fx: 'warn', claim: side });
}

export function capture(state, p, side) {
  const shut = POINTS.filter(x => !isOpen(state, x.id));
  p.claim = null;
  p.owner = side;
  p.since = state.turn;
  p.traps = [];
  p.spotter = false;
  p.held = p.night = p.smoke = undefined;
  if (side === 'F') p.wide = false;
  (state.captures ||= []).push({ turn: state.turn, point: p.id, side });
  log(state, 'Control', `${name(p)} is ${side === 'V' ? 'captured by the Viet Minh' : 'recaptured by the French'}.`, { point: p.id, fx: 'capture', side });
  const next = side === 'V' ? shut.filter(x => x.after.includes(p.id)) : [];
  if (next.length) log(state, 'Control', `The Viet Minh consolidate. ${next.map(x => x.name).join(' and ')} can be attacked from turn ${state.turn + 1 + RULES.consolidate}.`, { point: p.id, fx: 'warn' });
}

// A face-down card that stops an assault.
function ambush(state, phase, p, attackers) {
  for (const id of ['hollow', 'dummy']) {
    const i = p.F.findIndex(u => u.id === id && u.hidden);
    if (i < 0) continue;
    p.F.splice(i, 1);
    if (id === 'dummy') addAmmo(state, 1);
    log(state, phase, `${CARDS[id].name} at ${name(p)}: the assault is wasted.`, { point: p.id, fooled: 'V', decoy: id });
    return true;
  }
  const t = p.traps.indexOf('feign');
  if (t < 0 || !p.F.length) return false;
  p.traps.splice(t, 1);
  log(state, phase, `Feigned Retreat at ${name(p)}: crossfire.`, { point: p.id, fooled: 'V', decoy: 'feign' });
  attackers.forEach(u => damage(state, phase, p, u, 3, 'Crossfire'));
  cleanUp(p);
  return true;
}

// Political Commissars: men who fight at full attack whatever their wounds (p.fearless is the turn).
const sapBonus = (p, units, fearless = false) => units.reduce((n, u) => n + (fearless ? u.atk : strike(u)) + (u.id === 'bodoi' && p.sap >= RULES.sapClose ? 1 : 0), 0)
  + (units.some(u => u.atk > 0) ? (p.sap >= RULES.sapClose ? 1 : 0) + (p.sap >= p.maxSap ? 2 : 0) + (p.hp === 0 ? 1 : 0) : 0);

// Defensive fire. It lands before the assault, so attackers it kills never strike.
function volley(state, p, attackers, aim, night, extra = 0) {
  const held = p.held?.turn === state.turn ? p.held : null;
  if (held && !held.good) return { reply: 0, fire: [] };
  let reply = frenchFire(state, p.F);
  const fire = reply ? [`units ${reply}`] : [];
  if (!reply) return { reply, fire };
  const add = (n, why) => { reply += n; fire.push(`${why} ${n > 0 ? '+' : '−'}${Math.abs(n)}`); };
  if (p.hp >= 3) add(1, 'fire steps');
  if (extra) add(extra, 'standing to');
  if (isHQ(p.id) && holds(state, 'eliane')) add(1, 'Éliane heights');
  if (p.steady === state.turn) add(1, 'point defence');
  // Neighbouring positions with guns or a strong garrison put down covering fire.
  const helpers = neighbours(p.id).map(id => state.points.find(x => x.id === id))
    .filter(x => x.owner === 'F' && (ready(state, x.F).some(u => GUNS.includes(u.id) || u.id === 'mortar') || ready(state, x.F).filter(u => u.atk > 0).length >= 2)).length;
  if (helpers && RULES.coverFire) add(Math.min(RULES.coverFire, helpers), 'covering fire from next door');
  if (ready(state, p.F).some(u => u.id === 'bigeard')) add(1, 'Bigeard directs it');
  // A Rush order comes on in a mass that does not stop to bunch.
  if (attackers.length >= 3 && !p.wide && !(state.effort?.point === p.id && state.effort?.v === 'rush')) add(1, 'attackers bunched');
  if (aim === 'trenches') add(-1, 'attackers hug the parapet');
  // Approach trenches carry the attackers across the open ground.
  const cover = p.sap >= p.maxSap ? RULES.sapCover[1] : p.sap >= RULES.sapClose ? RULES.sapCover[0] : 0;
  const covered = Math.min(cover, Math.max(0, reply - (RULES.coverFloor || 0)));
  if (covered) add(-covered, 'approach trenches');
  if (p.smoke === state.turn && reply) add(-Math.min(SMOKE, reply), 'smoke');
  if (state.weather === 'Fog') add(-Math.min(1, reply), 'night fog');
  if (held) { reply *= 2; fire.push('point-blank volley ×2'); }
  if (night === 'surprise') { reply = Math.ceil(reply / 2); fire.push('halved by surprise'); }
  if (night === 'flares') add(GAMBLE.night.flares, 'flares');
  if (ready(state, p.V).some(u => u.id === 'hmg')) { reply = Math.ceil(reply / 2); fire.push('halved by 12.7mm guns'); }
  return { reply, fire };
}

// Guns stand at the back, so infantry take French fire first.
const firingOrder = units => [...units].sort((a, b) => GUNS.includes(a.id) - GUNS.includes(b.id));

// Which attackers would still be standing after that fire.
function survivors(p, attackers, amount) {
  return firingOrder(p.V).map(u => { const taken = Math.max(0, Math.min(u.hp, amount)); amount -= taken; return [u, { ...u, hp: u.hp - taken }]; })
    .filter(([u, after]) => after.hp > 0 && attackers.includes(u)).map(([, after]) => after);
}

// The computer goes for a unit it can kill, otherwise it strips the trenches that protect them.
export function chooseAim(state, p) {
  if (!p.hp || !p.F.length) return 'units';
  const coming = ready(state, p.V).filter(u => !GUNS.includes(u.id));
  const attack = sapBonus(p, survivors(p, coming, volley(state, p, coming, 'units').reply)) + (p.smoke === state.turn ? SMOKE_RUSH : 0) - p.def;
  if (attack - 1 >= p.F[0].hp) return 'units';
  return p.hp >= 2 && attack >= 2 && (p.hp >= 4 || p.F[0].hp > 4) ? 'trenches' : 'units';
}

// What the two orders do before the fighting starts, and what they add to each side's blow.
function ordersFight(state, p, attackers) {
  const seen = reveal(state, p, attackers.length);
  const none = { fire: 0, charge: 0 };
  if (!seen) return none;
  const { v, f } = seen, phase = 'Orders', s = stakes(attackers.length, p.F.length);
  if (v === 'rush' && f === 'stand') return { ...none, fire: s.killing };
  if (v === 'rush' && f === 'cover') return { ...none, charge: s.charge };
  if (v === 'bombard' && f === 'stand') sweep(state, p, 'F', 1, 'Bombardment', phase);
  if (v === 'bombard' && f === 'cover' && p.def) {
    p.def -= 1;
    log(state, phase, `The bombardment wrecks 1 Defence at ${name(p)} (${p.def} left).`, { point: p.id, fx: 'shell' });
  }
  if (v === 'bombard' && f === 'sortie') {
    sweep(state, p, 'V', 2, 'The sortie', phase, { french: true });
    pushSaps(state, p, 1);
  }
  if (v === 'infiltrate' && f === 'cover') attackers.forEach(u => hit(state, phase, p, [u], 2, 'The wire', { french: true }));
  if (v === 'infiltrate' && f === 'sortie') {
    if (p.hp) p.hp -= 1;
    log(state, phase, `Infiltrators get behind the sortie at ${name(p)}: trenches ${p.hp}/${p.maxHp}.`, { point: p.id, fx: 'shell' });
    pushSaps(state, p, -1);
    hit(state, phase, p, p.F.slice(0, 1), 2, 'Infiltrators');
  }
  return none;
}

export function vietAssault(state, p, orders = false) {
  if (p.owner === 'V') return;
  if (p.F.length || !p.V.some(canTake)) p.claim = null;
  if (!p.V.length) return;
  const phase = 'Viet Minh assault';
  support(state, phase, p);
  let attackers = ready(state, p.V).filter(u => !GUNS.includes(u.id) && (u.atk > 0 || u.id === 'paper'));
  if (!attackers.length) return;
  if (!p.F.length) return contest(state, p, 'V');
  if (ambush(state, phase, p, attackers)) return;
  const ghost = p.F.findIndex(u => u.id === 'phantom' && u.hidden);
  if (ghost >= 0) {
    p.F.splice(ghost, 1);
    const strongest = [...attackers].sort((a, b) => b.atk - a.atk)[0];
    attackers = attackers.filter(u => u !== strongest);
    log(state, phase, `Phantom Sortie at ${name(p)}: ${CARDS[strongest.id].name} hesitates.`, { point: p.id, fooled: 'V', decoy: 'phantom' });
    if (!attackers.length) return;
  }

  if (attackers.length >= 2 && ready(state, p.F).some(u => u.id === 'quad50')) {
    hit(state, phase, p, p.V.filter(u => attackers.includes(u)), 3, 'Quad .50s', { french: true });
    attackers = attackers.filter(u => p.V.includes(u));
    if (!attackers.length) return;
  }

  // A feigned withdrawal: the attackers come on into prepared crossfire.
  if (p.feign === state.turn) {
    p.feign = null;
    log(state, phase, `The French at ${name(p)} were not pulling out: the attackers walk into crossfire.`, { point: p.id, fooled: 'V', decoy: 'feignwd' });
    attackers.forEach(u => damage(state, phase, p, u, RULES.feignDamage, 'Crossfire', { french: true }));
    cleanUp(p);
    attackers = attackers.filter(u => p.V.includes(u));
    if (!attackers.length) return;
  }
  const extra = orders ? ordersFight(state, p, attackers) : { fire: 0, charge: 0 };
  attackers = attackers.filter(u => p.V.includes(u));
  const aim = (state.me === 'V' ? p.aim : chooseAim(state, p)) === 'trenches' && p.hp > 0 ? 'trenches' : 'units';
  const night = p.night !== state.turn ? '' : Math.random() < GAMBLE.night.surprise ? 'surprise' : 'flares';
  if (night) log(state, phase, night === 'surprise' ? `Night assault at ${name(p)}: the garrison is caught unready.` : `Night assault at ${name(p)}: flares go up and the French are waiting.`, { point: p.id, fx: 'warn', outcome: 'night' });
  const { reply, fire } = volley(state, p, attackers, aim, night, extra.fire);
  log(state, phase, `${attackers.map(u => CARDS[u.id].name).join(', ')} go for the ${aim === 'trenches' ? 'trenches' : 'defenders'} at ${name(p)}.`,
    { point: p.id, fx: 'assault', by: attackers.map(u => u.id), on: p.F.slice(0, 3).map(u => (u.hidden ? '' : u.id)), side: 'V', aim });
  if (p.held?.turn === state.turn && !p.held.good) log(state, 'French fire', `The French at ${name(p)} hold their fire too long: they are overrun before they can shoot.`, { point: p.id, fx: 'warn', outcome: 'hold' });
  else if (p.held?.turn === state.turn && reply > 0) log(state, 'French fire', `The French at ${name(p)} held their fire to point-blank range: the volley is doubled.`, { point: p.id, fx: 'fire', outcome: 'hold' });
  if (reply > 0) {
    log(state, 'French fire', `French fire first at ${name(p)}: ${reply} damage (${fire.join(', ')}).`, { point: p.id, fx: 'fire', french: true, n: reply, by: p.F.slice(0, 3).map(u => u.id), on: attackers.map(u => u.id), side: 'F' });
    hit(state, phase, p, firingOrder(p.V), reply, 'French defensive fire', { french: true });
    attackers = attackers.filter(u => p.V.includes(u));
  } else if (fire.length) log(state, 'French fire', `No French fire at ${name(p)}: the attackers get across untouched (${fire.join(', ')}).`, { point: p.id, fx: 'block' });
  if (!attackers.some(u => u.atk > 0)) {
    log(state, phase, `The assault at ${name(p)} is broken before it arrives.`, { point: p.id, fx: 'block' });
    p.V = p.V.filter(u => u.id !== 'paper');
    return;
  }
  const offensive = state.offensive === state.turn ? RULES.offensiveBonus : 0;
  let attack = sapBonus(p, attackers, p.fearless === state.turn) + (night === 'surprise' ? GAMBLE.night.bonus : 0) + (p.smoke === state.turn ? SMOKE_RUSH : 0) + extra.charge + offensive;
  if (offensive) log(state, phase, `General offensive: the assault at ${name(p)} gets +${offensive}.`, { point: p.id, fx: 'assault' });
  log(state, phase, `${attackers.map(u => CARDS[u.id].name).join(', ')} strike ${name(p)} with ${attack} damage.`,
    { point: p.id, fx: 'assault', n: attack, by: attackers.map(u => u.id), on: p.F.slice(0, 3).map(u => (u.hidden ? '' : u.id)), side: 'V' });

  if (attackers.some(u => u.id === 'rr') && p.def) {
    p.def -= 1;
    log(state, phase, `Recoilless Rifle wrecks 1 Defence at ${name(p)} (${p.def} left).`, { point: p.id, fx: 'shell' });
  }
  attack = absorb(state, phase, p, attack);
  if (aim === 'trenches' && attack > 0) {
    const broken = Math.min(p.hp, 2, Math.max(1, Math.floor(attack / 3)));
    p.hp -= broken;
    log(state, phase, `The assault wrecks ${broken} French trench${broken > 1 ? 'es' : ''} at ${name(p)} (${p.hp}/${p.maxHp} left).`, { point: p.id, fx: 'shell' });
    if (attackers.some(u => u.id === 'dac')) discardFrench(state, 'Night Commandos');
  } else if (aim === 'units') {
    if (attack > 0 && p.hp >= 2) {
      attack -= 1;
      log(state, phase, `Trench cover at ${name(p)} stops 1 damage.`, { point: p.id, fx: 'block' });
    }
    hit(state, phase, p, p.F, attack, 'The assault');
  }
  p.V = p.V.filter(u => u.id !== 'paper');
  if (!p.F.length && p.V.some(canTake)) contest(state, p, 'V');
}

export function frenchAssault(state, p) {
  if (p.owner !== 'V') return;
  if (p.V.length || !p.F.length) p.claim = null;
  if (!p.F.length) return;
  const phase = 'French counter-attack';
  if (p.V.length) {
    hit(state, phase, p, p.V, charge(state, p.F), 'The counter-attack', { french: true });
    // Only the men still standing shoot back.
    if (p.V.length) return hit(state, phase, p, p.F, power(ready(state, p.V)), 'Viet Minh defenders');
  }
  if (!p.F.some(u => !GUNS.includes(u.id))) return;
  contest(state, p, 'F');
}

export function advanceSaps(state, p) {
  // Guns can fire on a position that is not yet open, but no one can dig towards it.
  if (p.owner !== 'F' || !p.V.length || p.sapStopped === state.turn || !isOpen(state, p.id)) return;
  // A monsoon floods the approach trenches: only a deliberate night dig gets them any further.
  if (state.weather === 'Monsoon') return;
  pushSaps(state, p, -Math.max(...p.V.map(u => CARDS[u.id].sap)));
}
