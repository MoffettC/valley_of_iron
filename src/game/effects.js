// What every card does when it is played.
import { CARDS, RANGED, GUNS, SHELLING, contested, CONTESTED_ONLY, NEEDS, strategyOf, AIR } from '../data/cards.js';
import { RULES, CUT_OFF, groupOf, neighbours } from '../data/strongpoints.js';
import { draw, makeUnit, pointInfo, isOpen, gate, other, holds, addAmmo, serve, airstripLost, room } from './state.js';
import { spotted, barrage, hit, sweep, vietAssault, pushSaps, cleanUp, discardFrench, dummyDraws, ready, lose, strike, power, charge, capture } from './combat.js';
import { log } from './logger.js';

const name = p => pointInfo(p.id).name;
const reveal = units => units.forEach(u => { u.hidden = false; });
// Viet Minh flak: the track rises through the battle, and a 37mm Flak unit on the board adds 2.
export const flakLevel = state => Math.min(RULES.flakMax + 2, (state.flak || 0) + (state.points.some(p => p.V.some(u => u.id === 'aa' && !u.hidden)) ? 2 : 0));
// What flak takes off air strikes (in damage) and off air drops (in Ammo).
export const airCut = state => (flakLevel(state) >= 4 ? 2 : flakLevel(state) >= 2 ? 1 : 0);
export const dropCut = state => (flakLevel(state) >= 4 ? 1 : 0);
// The northern drop zone adds to every drop while Gabrielle holds.
const dropBonus = state => (holds(state, 'gabrielle') ? 1 : 0) - dropCut(state);
const flak = state => flakLevel(state) >= 2;
// An air drop of n Ammo. After Shoot Down the Drop, half of the next one lands in Viet Minh lines as supply.
// The artillery track (state.guns): see RULES.gunsFrom. At level 4 a free Artillery Barrage reaches the hand each turn.
export function raiseGuns(state, why) {
  if ((state.guns || 0) >= RULES.gunsMax) return;
  state.guns = (state.guns || 0) + 1;
  const GUN_LEVELS = ['', 'the guns are coming up', 'shelling does 1 more', 'the guns reach positions next to Viet Minh ground', 'a free Artillery Barrage each turn', 'guns dug into the hills: Counter-Battery does half'];
  log(state, 'New turn', `${why}: Viet Minh guns ${state.guns} of ${RULES.gunsMax}, ${GUN_LEVELS[state.guns]}.`, { fx: 'warn', guns: state.guns });
}
export function airDrop(state, n) {
  if (!state.dropTrap || n <= 0) return addAmmo(state, n);
  state.dropTrap = false;
  const lost = Math.ceil(n / 2);
  addAmmo(state, n - lost);
  state.supply += lost;
  log(state, 'Card effects', `Viet Minh flak scatters the drop: ${lost} of ${n} Ammo falls into their lines as supply.`, { fooled: 'F', decoy: 'shootdrop', fx: 'drop' });
}
// From guns level 3 the Viet Minh may shell a French position next to ground they hold, not only a contested one.
export const inRange = (state, p) => contested(p) || ((state.guns || 0) >= 3 && p.owner === 'F' && p.F.length > 0
  && neighbours(p.id).some(n => state.points.find(x => x.id === n).owner === 'V'));

export const costOf = (id, point) => (id === 'tirail' && groupOf(point.id) === 'isabelle' ? 0 : CARDS[id].cost);

// Cards the weather keeps out of the game this turn.
export const weatherBlock = (state, id) =>
  (['napalm', 'strafe', 'b26', 'flaksup'].includes(id) && state.weather === 'Monsoon' ? `Grounded by the monsoon: ${CARDS[id].name} cannot be played this turn.` : '');

// Units of the kinds a card needs: here, or (Paratroop Reserve) at French positions next door.
export const needed = (state, id, p) => {
  if (!NEEDS[id]) return [];
  if (id === 'reserve') return neighbours(p.id).map(n => state.points.find(x => x.id === n)).filter(x => x.owner === 'F')
    .flatMap(from => ready(state, from.F).filter(u => NEEDS.reserve.includes(u.id) && u.moved !== state.turn).map(u => ({ u, from })));
  return ready(state, p.F).filter(u => NEEDS[id].includes(u.id)).map(u => ({ u, from: p }));
};

// Where the Viet Minh have infantry at work against a position open to them.
export const digging = state => state.points.filter(p => p.owner === 'F' && isOpen(state, p.id) && p.V.some(u => !GUNS.includes(u.id)));

// Returns why a card cannot be played here, or an empty string.
export function blocked(state, id, p) {
  const c = CARDS[id];
  const supply = c.side === 'F' ? state.ammo : state.supply;
  if (costOf(id, p) > supply) return c.side === 'F' ? 'Not enough Ammo.' : 'Not enough supply.';
  const ranged = RANGED.includes(id);
  if (RULES.shellContested && SHELLING.includes(id) && !inRange(state, p)) return (state.guns || 0) >= 3 ? 'Viet Minh guns reach only contested positions and French positions next to ground you hold.' : CONTESTED_ONLY;
  if (c.side === 'V' && !ranged && c.type === 'unit' && pointInfo(p.id).after.length && p.owner !== 'V') return 'New units gather on the outer line or on ground you hold, then march inward.';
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
  if (id === 'salvage' && p.def >= RULES.maxDef) return 'Defences there are already at the maximum.';
  if (id === 'wire' && p.def >= RULES.maxDef && p.hp >= p.maxHp) return 'The works there are already complete.';
  if (['triage', 'galard'].includes(id) && !p.F.some(u => u.hp < u.maxHp)) return 'Nobody there is wounded.';
  if (['barrage', 'katyusha', 'vmortar'].includes(id) && !p.F.length && !p.def) return 'Nothing there to shell.';
  if (id === 'smoke' && (p.owner !== 'F' || !p.F.length || !p.V.some(u => !GUNS.includes(u.id)))) return 'Needs your infantry facing French defenders.';
  if (id === 'smoke' && p.smoke === state.turn) return 'Smoke is already laid there.';
  if (id === 'assembly' && (p.owner !== 'F' || !p.sap)) return 'Needs a sap dug up to a French strongpoint.';
  if (id === 'assembly' && p.wide) return 'Assembly trenches are already dug there.';
  if (id === 'wave' && p.owner !== 'F') return 'You already hold that strongpoint.';
  if (id === 'commissar' && !p.V.some(u => u.hp < u.maxHp)) return 'Nobody there is wounded.';
  if (id === 'zigzag' && !digging(state).includes(p)) return 'Needs your infantry at a strongpoint open to assault.';
  if (id === 'bangalore' && (p.owner !== 'F' || p.sap < RULES.sapClose || !p.hp || !p.V.length)) return `Needs your men, saps at ${RULES.sapClose} or more, and a trench to wreck.`;
  if (['nightdig', 'wave', 'feint'].includes(id) && !p.V.length) return 'Needs a Viet Minh unit there.';
  if (id === 'mine' && p.sap < RULES.sapClose) return `Needs saps at ${RULES.sapClose} or more.`;
  if (id === 'leaflet' && !state.hands.F.length && !state.ammo) return 'The French have nothing left to lose.';
  if (id === 'flaksup' && !(state.flak > 0)) return 'There is no flak to suppress yet.';
  if (id === 'probe' && !(p.V.some(u => u.atk > 0 && !GUNS.includes(u.id)) && p.F.length)) return 'Needs your infantry and French defenders here.';
  if (['fakesap', 'flaktrap'].includes(id) && p.owner !== 'F') return 'Only at a position the French hold.';
  if (id === 'flakpit' && (state.flak || 0) >= RULES.flakMax) return 'Flak is already at its height.';
  if (NEEDS[id] && !needed(state, id, p).length) return `Needs ${NEEDS[id].map(n => CARDS[n].name).join(' or ')} ${id === 'reserve' ? 'at a French position next door' : 'here'}.`;
  if (id === 'reserve' && !(p.V.length && (p.owner === 'V' || p.F.length))) return 'Needs Viet Minh units here to counter-attack.';
  if (id === 'reserve' && p.owner === 'V' && CUT_OFF.includes(p.id)) return `${pointInfo(p.id).name} is cut off.`;
  if (['bayonet', 'tanksortie'].includes(id) && !p.V.length) return 'No Viet Minh unit here.';
  if (id === 'demolish' && !p.sap && p.def >= RULES.maxDef) return 'No saps to blow and the Defences are full.';
  return '';
}

// A face-down Viet Minh decoy swallows a French strike.
function decoy(state, p, ids) {
  const i = p.V.findIndex(u => u.hidden && ids.includes(u.id));
  if (i < 0) return false;
  log(state, 'Card effects', `${CARDS[p.V[i].id].name} at ${name(p)}: the French strike is wasted.`, { point: p.id, fooled: 'F', decoy: p.V[i].id });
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
    state.flak = Math.max(0, (state.flak || 0) - 1);
    if (decoy(state, p, ['quak', 'straw', 'column'])) return;
    hit(state, 'Card effects', p, p.V, Math.max(1, 3 - airCut(state)), 'B-26 bombs');
    pushSaps(state, p, 1);
  },
  packet(state) { airDrop(state, 2 + dropBonus(state)); draw(state, 'F', 1); },
  flaksup(state) {
    const before = state.flak || 0;
    state.flak = Math.max(0, before - 2);
    log(state, 'Card effects', `Fighter-bombers hunt the flak guns: flak ${before} → ${state.flak}.`, { fx: 'shell' });
  },
  bayonet(state, p) {
    const men = ready(state, p.F).filter(u => u.atk > 0 && !GUNS.includes(u.id));
    hit(state, 'Card effects', p, p.V, charge(state, men), 'The bayonet charge', { french: true });
    if (p.V.length) hit(state, 'Card effects', p, p.F, Math.ceil(power(ready(state, p.V)) / 2), 'Viet Minh defenders');
  },
  tanksortie(state, p) {
    sweep(state, p, 'V', 2, 'Tank sortie', 'Card effects', { french: true });
    pushSaps(state, p, 1);
    const tank = p.F.find(u => u.id === 'chaffee');
    if (tank) hit(state, 'Card effects', p, [tank], 1, 'Return fire');
  },
  standfast(state, p) { p.standfast = state.turn; },
  demolish(state, p) { pushSaps(state, p, 2); p.def = Math.min(RULES.maxDef, p.def + 1); },
  // Up to two paratroop units next door go in at once, with +2.
  reserve(state, p) {
    const force = needed(state, 'reserve', p).sort((a, b) => strike(b.u) - strike(a.u)).slice(0, 2);
    hit(state, 'Card effects', p, p.V, charge(state, force.map(x => x.u)) + 2, 'The paratroop reserve', { french: true });
    let reply = power(ready(state, p.V));
    for (const { u, from } of force) {
      if (reply <= 0) break;
      const before = u.hp;
      hit(state, 'Card effects', from, [u], reply, 'Viet Minh defenders');
      reply -= before;
    }
    // Whoever is left moves in.
    for (const { u, from } of force) {
      if (u.hp <= 0 || !from.F.includes(u) || p.F.length >= 3) continue;
      from.F.splice(from.F.indexOf(u), 1);
      u.moved = state.turn;
      p.F.push(u);
      serve(state, p, u);
    }
    if (p.owner === 'V' && !p.V.some(u => u.atk > 0 && !GUNS.includes(u.id)) && p.F.length) {
      p.V.forEach(u => lose(state, p, u, 'The paratroop reserve'));
      p.V = [];
      capture(state, p, 'F');
    }
  },
  commissar: (state, p) => p.V.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 3); }),
  zigzag: state => digging(state).forEach(p => pushSaps(state, p, -1)),
  bangalore(state, p) { p.hp = Math.max(0, p.hp - 2); },
  wire: (state, p) => { p.def = Math.min(RULES.maxDef, p.def + RULES.wireDef); p.hp = Math.min(p.maxHp, p.hp + RULES.wireTrench); },
  triage(state, p) {
    p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + (airstripLost(state) ? 3 : 4)); });
    draw(state, 'F', 1);
  },
  galard(state, p) { p.F.forEach(u => { u.hp = u.maxHp; }); draw(state, 'F', 1); },
  airdrop(state, p) { airDrop(state, 3 + (holds(state, 'huguette') ? 1 : 0) - (state.weather === 'Monsoon' ? 1 : 0) + dropBonus(state)); if (!airstripLost(state)) p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 2); }); },
  counterbty(state, p) {
    if (decoy(state, p, ['quak', 'straw'])) return;
    const target = [...p.V].sort((a, b) => b.atk - a.atk)[0];
    if (!target) return;
    // Guns dug into the hillsides (Viet Minh guns level 5): counter-battery fire does half.
    const base = holds(state, 'isabelle') ? 3 : 2;
    hit(state, 'Card effects', p, [target], (state.guns || 0) >= 5 ? Math.ceil(base / 2) : base, 'Counter-Battery');
  },
  napalm(state, p) {
    if (decoy(state, p, ['quak', 'straw', 'column'])) return;
    sweep(state, p, 'V', airCut(state) >= 2 ? 1 : 2, 'Napalm');
    pushSaps(state, p, 1);
  },
  sally(state, p) {
    if (decoy(state, p, ['straw'])) return;
    const trapdoor = p.V.findIndex(u => u.hidden && u.id === 'tunnel');
    if (trapdoor >= 0) {
      p.V.splice(trapdoor, 1);
      log(state, 'Card effects', `False Sapper Tunnel at ${name(p)} collapses on the sortie.`, { point: p.id, fooled: 'F', decoy: 'tunnel' });
      return sweep(state, p, 'F', 2, 'The collapse');
    }
    hit(state, 'Card effects', p, p.V, ready(state, p.F).reduce((n, u) => n + strike(u), 0), 'The sortie');
    pushSaps(state, p, 2);
  },
  flare(state, p) { reveal(p.V); p.sapStopped = state.turn; draw(state, 'F', 1); },
  searchlight(state) { state.points.forEach(p => reveal(p.V)); draw(state, 'F', 1); },
  patrol: (state, p) => pushSaps(state, p, 1),
  salvage(state, p) { p.def = Math.min(RULES.maxDef, p.def + RULES.salvageDef); draw(state, 'F', 1); },
  strafe(state, p) {
    if (decoy(state, p, ['quak', 'straw', 'column'])) return;
    if (airCut(state) < 2) sweep(state, p, 'V', 1, 'Fighter-bombers');
    else log(state, 'Card effects', `Flak drives the fighter-bombers off ${name(p)}.`, { point: p.id, fx: 'block' });
    pushSaps(state, p, 1);
    draw(state, 'F', 1);
  },
  barrage: (state, p) => barrage(state, 'Card effects', p, false, 3),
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
  porters(state) { state.supply += 2; draw(state, 'V', 1); raiseGuns(state, 'Porters haul up more guns'); },
  commissar(state, p) { p.fearless = state.turn; },
  flakpit(state) { state.flak = Math.min(RULES.flakMax, (state.flak || 0) + 1); log(state, 'Card effects', `Viet Minh flak: ${state.flak} of ${RULES.flakMax}.`, { fx: 'warn', flak: state.flak }); },
  flaktrap(state, p) { state.flak = Math.min(RULES.flakMax, (state.flak || 0) + 1); p.flaktrap = true; },
  shootdrop(state) { state.dropTrap = true; },
  fakesap(state, p) { p.fake = Math.min(4, (p.fake || 0) + 2); },
  probe(state, p) {
    const hidden = p.F.filter(u => u.hidden);
    hidden.forEach(u => { u.hidden = false; });
    const seen = [...hidden.map(u => CARDS[u.id].name), ...p.traps.map(t => CARDS[t].name)];
    log(state, 'Card effects', `Probing attack at ${name(p)}: ${seen.length ? `found ${seen.join(', ')}` : 'nothing hidden there'}.`, { point: p.id, fx: 'card' });
    hit(state, 'Card effects', p, p.F.slice(0, 1), 1, 'The probe');
    if (p.V.length) hit(state, 'Card effects', p, p.V.filter(u => u.atk > 0 && !GUNS.includes(u.id)).slice(0, 1), 1, 'French fire');
  },
  mine(state, p) {
    p.hp = Math.max(0, p.hp - 1);
    sweep(state, p, 'F', 5, 'Underground Mine');
  },
  leaflet(state) {
    discardFrench(state, 'Leaflet Drop');
    discardFrench(state, 'Leaflet Drop');
    addAmmo(state, -2);
  },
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
  log(state, 'Card effects', `Feint Attack at Dawn! ${moved.length} Viet Minh unit(s) slip from ${name(p)} to ${name(to)}.`, { point: p.id, fooled: 'F', decoy: 'feint' });
}

// Strategy bonus: the second card of one strategy in a turn, and every one after it.
const BONUS = {
  forward(state, p) { if (p.owner === 'F' && p.def < RULES.maxDef) p.def += 1; },
  keep(state, p) { p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 2); }); },
  depth(state) { state.freeMarch = state.turn; },
  point(state, p) { p.steady = state.turn; },
};
const BONUS_TEXT = { forward: '+1 Defences', keep: 'units heal 2', depth: 'the next march is free', point: 'French fire +1 this turn' };
function strategyBonus(state, id, p) {
  const kind = strategyOf(id);
  if (!kind || CARDS[id].side !== 'F' || CARDS[id].hidden || CARDS[id].trap) return;
  if (state.tagTurn !== state.turn) { state.tagTurn = state.turn; state.tags = {}; }
  state.tags[kind] = (state.tags[kind] || 0) + 1;
  if (state.tags[kind] < 2) return;
  BONUS[kind](state, p);
  log(state, 'Card effects', `${CARDS[id].hidden || CARDS[id].trap ? 'Strategy' : CARDS[id].name}: strategy bonus at ${name(p)}, ${BONUS_TEXT[kind]}.`, { point: p.id, fx: 'card', strategy: kind });
}

export function resolveCard(state, id, p, tag) {
  spring(state, id, p);
  const before = snapshot(state, p);
  apply(state, id, p, tag);
  strategyBonus(state, id, p);
  const after = snapshot(state, p);
  const changes = Object.keys(after).filter(k => after[k] !== before[k]).map(k => `${k}: ${before[k]} → ${after[k]}`);
  if (changes.length) log(state, 'Card effects', `${CARDS[id].hidden || CARDS[id].trap ? 'Face-down card' : CARDS[id].name} at ${name(p)}. ${changes.join('; ')}.`,
    { point: p.id, fx: ['barrage', 'katyusha', 'vmortar', 'napalm', 'strafe', 'mine', 'counterbty'].includes(id) ? 'shell' : 'card' });
}
function apply(state, id, p, tag) {
  const c = CARDS[id];
  // A Flak Trap waits for the next French aircraft over this position.
  if (c.side === 'F' && AIR.includes(id) && p.flaktrap && id !== 'airdrop' && id !== 'packet') {
    p.flaktrap = false;
    log(state, 'Card effects', `${c.name} at ${name(p)} flies into a flak trap and is shot down.`, { point: p.id, fooled: 'F', decoy: 'flaktrap', fx: 'block' });
    return;
  }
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
      log(state, 'Card effects', `Trip-Flares at ${name(p)} go off as the Viet Minh arrive.`, { point: p.id, fooled: 'V', decoy: 'trap' });
      sweep(state, p, 'V', 3, 'Trip-Flares');
    }
  }
  cleanUp(p);
  firstContact(state);
}
