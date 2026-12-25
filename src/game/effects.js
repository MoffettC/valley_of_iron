// What every card does when it is played.
import { CARDS, RANGED, GUNS } from '../data/cards.js';
import { RULES, CUT_OFF } from '../data/strongpoints.js';
import { BEATS, COUNTERS, doctrine } from '../data/doctrines.js';
import { draw, makeUnit, pointInfo, isOpen, gate, other, holds, addAmmo, serve, airstripLost, room } from './state.js';
import { spotted, barrage, hit, sweep, vietAssault, pushSaps, cleanUp, discardFrench, dummyDraws, ready, lose, strike } from './combat.js';
import { log } from './logger.js';

const name = p => pointInfo(p.id).name;
const reveal = units => units.forEach(u => { u.hidden = false; });
const flak = state => state.points.some(p => p.V.some(u => u.id === 'aa' && !u.hidden));

export const costOf = (id, point) => (id === 'tirail' && point.id === 'isabelle' ? 0 : CARDS[id].cost);

// Cards the weather keeps out of the game this turn.
export const weatherBlock = (state, id) =>
  (['napalm', 'strafe', 'b26'].includes(id) && state.weather === 'Monsoon' ? `Grounded by the monsoon: ${CARDS[id].name} cannot be played this turn.` : '');

// Where the Viet Minh have infantry at work against a position open to them.
export const digging = state => state.points.filter(p => p.owner === 'F' && isOpen(state, p.id) && p.V.some(u => !GUNS.includes(u.id)));

// Returns why a card cannot be played here, or an empty string.
export function blocked(state, id, p) {
  const c = CARDS[id];
  const supply = c.side === 'F' ? state.ammo : state.supply;
  if (costOf(id, p) > supply) return c.side === 'F' ? 'Not enough Ammo.' : 'Not enough supply.';
  const ranged = RANGED.includes(id);
  if (c.side === 'V' && !ranged && c.type === 'unit' && pointInfo(p.id).after.length) return 'New units gather on the outer line first, then march inward.';
  if (c.side === 'V' && !ranged && p.owner === 'F' && !isOpen(state, p.id)) {
    const { from } = gate(state.points, p.id, state.turn);
    return from ? `The Viet Minh are consolidating: this opens on turn ${from}.` : 'Take a neighbouring strongpoint first.';
  }
  if (weatherBlock(state, id)) return weatherBlock(state, id);
  // French reinforcements drop only onto ground they still hold. Lost points are retaken on foot.
  if (c.side === 'F' && c.type === 'unit' && p.owner !== 'F') {
    return CUT_OFF.includes(p.id) ? `${pointInfo(p.id).name} is cut off: once lost it cannot be retaken.`
      : 'French units can only be placed on strongpoints you hold. March or counter-attack to retake it.';
  }
  if (c.type === 'unit') return p[c.side].length >= room(p, c.side) ? 'That side of the strongpoint is full.' : '';
  if (c.side === 'F' && !ranged && p.owner !== 'F') return 'You do not hold that strongpoint.';
  if (['counterbty', 'napalm', 'strafe', 'b26'].includes(id) && !p.V.length) return 'No Viet Minh unit there.';
  if (id === 'spotter' && p.spotter) return 'Spotter Planes are already watching that strongpoint.';
  if (id === 'sally' && (!p.F.length || !p.V.length)) return 'A sortie needs units on both sides.';
  if (id === 'patrol' && !p.sap) return 'No saps there to push back.';
  if (id === 'patrol' && p.V.some(u => u.id === 'd308' && !u.hidden)) return 'Division 308 Veterans hold the saps.';
  if (['wire', 'salvage'].includes(id) && p.def >= RULES.maxDef) return 'Defences there are already at the maximum.';
  if (['triage', 'galard'].includes(id) && !p.F.some(u => u.hp < u.maxHp)) return 'Nobody there is wounded.';
  if (['barrage', 'katyusha', 'vmortar'].includes(id) && !p.F.length && !p.def) return 'Nothing there to shell.';
  if (id === 'smoke' && (p.owner !== 'F' || !p.F.length || !p.V.some(u => !GUNS.includes(u.id)))) return 'Needs your infantry facing French defenders.';
  if (id === 'smoke' && p.smoke === state.turn) return 'Smoke is already laid there.';
  if (id === 'assembly' && (p.owner !== 'F' || !p.sap)) return 'Needs a sap dug up to a French strongpoint.';
  if (id === 'assembly' && p.wide) return 'Assembly trenches are already dug there.';
  if (id === 'wave' && p.owner !== 'F') return 'You already hold that strongpoint.';
  if (id === 'scorched' && (state.turn < 4 || p.hp > 1)) return 'Only from turn 4, on a point with 1 trench or less.';
  if (id === 'commissar' && !p.V.some(u => u.hp < u.maxHp)) return 'Nobody there is wounded.';
  if (id === 'zigzag' && !digging(state).includes(p)) return 'Needs your infantry at a strongpoint open to assault.';
  if (id === 'bangalore' && (p.owner !== 'F' || p.sap < RULES.sapClose || !p.hp || !p.V.length)) return `Needs your men, saps at ${RULES.sapClose} or more, and a trench to wreck.`;
  if (['nightdig', 'wave', 'feint'].includes(id) && !p.V.length) return 'Needs a Viet Minh unit there.';
  if (id === 'mine' && p.sap < RULES.sapClose) return `Needs saps at ${RULES.sapClose} or more.`;
  if (id === 'leaflet' && p.def > 0 && !p.F.some(u => u.hp < u.maxHp)) return 'The French there are not shaken.';
  return '';
}

// A face-down Viet Minh decoy swallows a French strike.
function decoy(state, p, ids) {
  const i = p.V.findIndex(u => u.hidden && ids.includes(u.id));
  if (i < 0) return false;
  log(state, 'Card effects', `${CARDS[p.V[i].id].name} at ${name(p)}: the French strike is wasted.`);
  p.V.splice(i, 1);
  return true;
}

// Arrival abilities are held until the first time they can do something, and work once.
const contact = (p, u) => p[other(CARDS[u.id].side)].length > 0;
const sapped = p => p.sap > 0 && !p.V.some(u => u.id === 'd308' && !u.hidden);
const due = {
  bpvn: contact, para: contact,
  chaffee: sapped, bigeard: sapped,
  observers: p => p.F.length > 0 || p.traps.some(t => CARDS[t].side === 'F'),
  pioneer: p => p.owner === 'F' && p.def > 0,
};

export function firstContact(state) {
  for (const p of state.points) {
    for (const u of [...p.F, ...p.V]) {
      if (!u.pending || u.hp <= 0 || !due[u.id](p, u)) continue;
      u.pending = false;
      const side = CARDS[u.id].side;
      log(state, 'Card effects', `${CARDS[u.id].name} at ${name(p)}: first contact, the ability takes effect.`, { point: p.id, ability: u.id, side, fx: 'card' });
      arrive[u.id](state, p);
      cleanUp(p);
    }
  }
}

const arrive = {
  bpvn(state, p) { reveal(p.V); pushSaps(state, p, 1); },
  para(state, p) {
    if (p.V[0]) hit(state, 'Card effects', p, p.V.slice(0, 1), 1, 'Paratroopers landing');
    pushSaps(state, p, 1);
  },
  chaffee: (state, p) => pushSaps(state, p, 1),
  bigeard: (state, p) => pushSaps(state, p, 1),
  observers(state, p) {
    p.traps = p.traps.filter(t => CARDS[t].side !== 'F');
    sweep(state, p, 'F', 1, 'Forward Observers');
  },
  pioneer(state, p) {
    p.def = 0;
    log(state, 'Card effects', `Shock Pioneers destroy all Defences at ${name(p)}.`, { point: p.id, fx: 'shell' });
  },
};

const actions = {
  b26(state, p) {
    if (decoy(state, p, ['quak', 'straw'])) return;
    hit(state, 'Card effects', p, p.V, flak(state) ? 2 : 3, 'B-26 bombs');
    pushSaps(state, p, 1);
  },
  packet(state) { addAmmo(state, 2 - (flak(state) ? 1 : 0)); draw(state, 'F', 1); },
  commissar: (state, p) => p.V.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 3); }),
  zigzag: state => digging(state).forEach(p => pushSaps(state, p, -1)),
  bangalore(state, p) { p.hp = Math.max(0, p.hp - 2); },
  wire: (state, p) => { p.def = Math.min(RULES.maxDef, p.def + 3); },
  triage: (state, p) => p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + (airstripLost(state) ? 2 : 3)); }),
  galard(state, p) { p.F.forEach(u => { u.hp = u.maxHp; }); draw(state, 'F', 1); },
  airdrop(state, p) { addAmmo(state, 3 + (holds(state, 'huguette') ? 1 : 0) - (state.weather === 'Monsoon' ? 1 : 0) - (flak(state) ? 1 : 0)); if (!airstripLost(state)) p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 2); }); },
  counterbty(state, p) {
    if (decoy(state, p, ['quak', 'straw'])) return;
    const target = [...p.V].sort((a, b) => b.atk - a.atk)[0];
    if (!target) return;
    hit(state, 'Card effects', p, [target], holds(state, 'isabelle') ? 4 : 3, 'Counter-Battery');
  },
  napalm(state, p) {
    if (decoy(state, p, ['quak', 'straw'])) return;
    sweep(state, p, 'V', flak(state) ? 1 : 2, 'Napalm');
    pushSaps(state, p, 1);
  },
  sally(state, p) {
    if (decoy(state, p, ['straw'])) return;
    const trapdoor = p.V.findIndex(u => u.hidden && u.id === 'tunnel');
    if (trapdoor >= 0) {
      p.V.splice(trapdoor, 1);
      log(state, 'Card effects', `False Sapper Tunnel at ${name(p)} collapses on the sortie.`);
      return sweep(state, p, 'F', 2, 'The collapse');
    }
    hit(state, 'Card effects', p, p.V, ready(state, p.F).reduce((n, u) => n + strike(u), 0), 'The sortie');
    pushSaps(state, p, 2);
  },
  flare(state, p) { reveal(p.V); p.sapStopped = state.turn; draw(state, 'F', 1); },
  searchlight(state) { state.points.forEach(p => reveal(p.V)); draw(state, 'F', 1); },
  patrol: (state, p) => pushSaps(state, p, 1),
  salvage(state, p) { p.def = Math.min(RULES.maxDef, p.def + 1); draw(state, 'F', 1); },
  strafe(state, p) {
    if (decoy(state, p, ['quak', 'straw'])) return;
    sweep(state, p, 'V', 1, 'Fighter-bombers');
  },
  scorched(state, p) {
    p.owner = 'V';
    p.claim = null;
    p.F.forEach(u => lose(state, p, u, 'Scorched Earth'));
    p.F = [];
    (state.captures ||= []).push({ turn: state.turn, point: p.id, side: 'V' });
    addAmmo(state, 4);
    sweep(state, p, 'V', 3, 'Scorched Earth');
  },
  barrage: (state, p) => barrage(state, 'Card effects', p),
  spotter(state, p) { p.spotter = true; reveal(p.V); },
  vmortar(state, p) {
    if (spotted(state, 'Card effects', p) || dummyDraws(state, 'Card effects', p)) return;
    p.def = Math.max(0, p.def - 1);
    sweep(state, p, 'F', 1, 'Mortar Salvo');
  },
  katyusha(state, p) {
    if (spotted(state, 'Card effects', p)) return;
    if (dummyDraws(state, 'Card effects', p)) return;
    p.def = Math.max(0, p.def - 2);
    sweep(state, p, 'F', 2, 'Katyusha');
  },
  nightdig: (state, p) => pushSaps(state, p, state.weather === 'Fog' ? -3 : -2),
  wave: (state, p) => vietAssault(state, p),
  smoke(state, p) { p.smoke = state.turn; },
  assembly(state, p) { p.wide = true; pushSaps(state, p, -1); },
  porters(state) { state.supply += 2; draw(state, 'V', 1); },
  mine(state, p) {
    p.hp = Math.max(0, p.hp - 1);
    sweep(state, p, 'F', 5, 'Underground Mine');
  },
  leaflet: state => discardFrench(state, 'Leaflet Drop'),
};

// Logs what a card changed, so effects like Wire or Triage are visible.
const snapshot = (state, p) => ({
  'French Ammo': state.ammo, 'Viet Minh supply': state.supply,
  'French cards in hand': state.hands.F.length, 'Viet Minh cards in hand': state.hands.V.length,
  Defences: p.def, Saps: p.sap, Trenches: p.hp,
  'Smoke screen': p.smoke === state.turn ? 'laid' : 'none', 'Viet Minh room': room(p, 'V'),
  French: p.F.map(u => `${CARDS[u.id].name} ${u.hp}`).join(', ') || 'none',
});

// A Viet Minh trap: units slip away just before the French card lands.
function spring(state, id, p) {
  if (CARDS[id].side !== 'F' || !p.traps.includes('feint') || !p.V.length) return;
  const to = state.points.filter(x => x !== p && x.owner === 'F' && isOpen(state, x.id) && x.V.length < room(x, 'V'))
    .sort((a, b) => a.V.length - b.V.length)[0];
  if (!to) return;
  p.traps.splice(p.traps.indexOf('feint'), 1);
  const moved = p.V.splice(0, room(to, 'V') - to.V.length);
  to.V.push(...moved);
  moved.forEach(u => serve(state, to, u));
  log(state, 'Card effects', `Feint Attack at Dawn! ${moved.length} Viet Minh unit(s) slip from ${name(p)} to ${name(to)}.`);
}

// Once a turn per side: playing a card that beats the face-up front enemy earns a bonus.
export function countering(state, id, p) {
  const side = CARDS[id].side, foe = p[other(side)][0];
  return state.countered[side] !== state.turn && foe && !foe.hidden && BEATS[doctrine(id)] === doctrine(foe.id);
}

function counter(state, id, p) {
  const side = CARDS[id].side, enemy = p[other(side)], type = doctrine(id);
  state.countered[side] = state.turn;
  log(state, 'Counter', `${COUNTERS[type][0]}! ${type} beats ${doctrine(enemy[0]?.id)} at ${name(p)}: ${COUNTERS[type][1]}.`);
  if (type === 'Assault') reveal(enemy);
  if (type === 'Deception' && enemy[0]) enemy[0].stun = state.turn;
  if (type === 'Artillery') {
    if (side === 'V' && p.def > 0) p.def -= 1;
    else hit(state, 'Counter', p, enemy.slice(0, 1), 1, 'Ranging shot');
  }
  if (type === 'Fortify') {
    if (side === 'F') p.def = Math.min(RULES.maxDef, p.def + 1);
    else if (p.V[0]) { p.V[0].hp += 1; p.V[0].maxHp += 1; }
  }
  cleanUp(p);
}

export function resolveCard(state, id, p, tag) {
  spring(state, id, p);
  const bonus = countering(state, id, p);
  const before = snapshot(state, p);
  apply(state, id, p, tag);
  const after = snapshot(state, p);
  const changes = Object.keys(after).filter(k => after[k] !== before[k]).map(k => `${k}: ${before[k]} → ${after[k]}`);
  if (changes.length) log(state, 'Card effects', `${CARDS[id].hidden || CARDS[id].trap ? 'Face-down card' : CARDS[id].name} at ${name(p)}. ${changes.join('; ')}.`,
    { point: p.id, fx: ['barrage', 'katyusha', 'vmortar', 'napalm', 'strafe', 'mine', 'counterbty'].includes(id) ? 'shell' : 'card' });
  if (bonus) counter(state, id, p);
}
function apply(state, id, p, tag) {
  const c = CARDS[id];
  if (c.trap) p.traps.push(id);
  else if (c.type === 'action') actions[id]?.(state, p);
  else {
    const unit = makeUnit(id, tag);
    unit.entered = state.turn;
    serve(state, p, unit);
    if (id === 'paper') p.V.unshift(unit); else p[c.side].push(unit);
    if (p.claim && p.claim.side !== c.side) p.claim = null;
    if (arrive[id]) unit.pending = true;
    const t = p.traps.indexOf('trap');
    if (c.side === 'V' && t >= 0) {
      p.traps.splice(t, 1);
      sweep(state, p, 'V', 3, 'Trip-Flares');
    }
  }
  cleanUp(p);
  firstContact(state);
}
