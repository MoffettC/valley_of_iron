// The game: state, the seven turn steps, every action a player can take, and the fights.
// Rules: src/data/rules.js and the rules draft "Valley of Iron combat rebuild".
// Every action returns '' when done, or the reason it cannot be done (and changes nothing).
import { POINTS, DIST, neighbours, groupOf, LINKS, CROSS, RING, MORE } from '../data/strongpoints.js';
import { UNITS, FRONTS, FRONT_IDS, FRONT_LINKS, OUTPOSTS, INNER, RULES, SIEGE_TURNS, SIEGE, ORDERS, RESULT, TRACK, TURNS, worth, frontOf, SETS, WHOLE, CAMPS } from '../data/rules.js';
import { CARDS, deckOf } from '../data/cards.js';
import { log } from './logger.js';
import { GARRISON_NAMES, formation } from '../data/history.js';

let R = Math.random;
export const setRandom = f => { R = f; };
export const rnd = () => R();
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const SIDE = { F: 'French', V: 'Viet Minh' };
export const foe = side => (side === 'F' ? 'V' : 'F');
export const money = side => (side === 'F' ? 'Ammo' : 'supply');
export const funds = (s, side) => (side === 'F' ? s.ammo : s.supply);
const pay = (s, side, n) => { if (side === 'F') s.ammo -= n; else s.supply -= n; };
// The track as players read it: spaces towards one side.
export const trackText = t => (t < 0 ? `${-t} French` : t > 0 ? `${t} Viet Minh` : 'level');
export const point = (s, id) => s.points.find(p => p.id === id);
export const name = id => (isCamp(id) ? CAMPS[id.slice(5)].name : POINTS.find(p => p.id === id).name);
const CUT = FRONTS.isabelle.pos;
// Staging camps. A camp is named 'camp:north' and so on where a position id would go.
export const isCamp = id => typeof id === 'string' && id.startsWith('camp:');
// A forward camp stays open once it has opened, even if the French take the ground back (owner, 2027-01-01 15:46).
export const campOpen = (s, id) => !CAMPS[id].opens || !!s.campsOpen?.[id];
export const campFor = (s, f) => Object.keys(CAMPS).filter(id => CAMPS[id].fronts.includes(f) && campOpen(s, id)).at(-1);
export const inCamp = (s, id) => (s.camps?.[id] || []);
export const staged = (s, f) => Object.values(s.camps || {}).flat().filter(u => u.to === f);
export const hubOk = (p, id) => !RULES.frenchHubs || RULES.frenchHubs.includes(p) || (id === 'paradrop' && CUT.includes(p));
// RULES.cardDmg (test, 2026-12-29): extra damage for each French damage card, e.g. { napalm: 1 }.
const dmgUp = id => RULES.cardDmg?.[id] || 0;

// ---------- reading the board ----------
// The position a front is attacking: its first position the French still hold.
// The French positions the attack on a front can go for: the first still held in the front's order, and any other joined by
// a line to one the Viet Minh hold there (owner, 2026-12-31 10:10: Dominique 2 to 3 and Éliane 1 to 4 are two roads).
export const direct = (s, id) => Object.keys(CAMPS).some(c => CAMPS[c].attacks?.includes(id) && campOpen(s, c));
export function reach(s, f) {
  const held = FRONTS[f].pos.map(id => point(s, id)).filter(p => p.owner === 'F');
  return held.filter((p, i) => i === 0 || direct(s, p.id) || (RULES.aimable && neighbours(p.id).some(n => FRONTS[f].pos.includes(n) && point(s, n).owner === 'V')));
}
// The position under attack: the one the Viet Minh chose (s.aim), else the first in order.
export const target = (s, f) => {
  const aimed = s.aim?.[f];
  if (aimed) { const p = reach(s, f).find(q => q.id === aimed); if (p) return p; }
  return FRONTS[f].pos.map(id => point(s, id)).find(p => p.owner === 'F') || null;
};
export function canAim(s, f, id) {
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!reach(s, f).some(p => p.id === id)) return 'No road to that position yet.';
  if (stranded(s, point(s, id))) return 'Your units there are cut off: take back the position behind them first.';
  return target(s, f).id === id ? 'The attack is already there.' : '';
}
// Switch a front's attack to another position in reach; its units go with it. Free, and the French see it.
export function aim(s, f, id) {
  const error = canAim(s, f, id);
  if (error) return error;
  const from = target(s, f), to = point(s, id);
  to.V.push(...from.V.splice(0));
  if (s.split?.[f] === id) delete s.split[f];
  (s.aim ||= {})[f] = id;
  stat(s, 'aimed');
  log(s, 'Plan', `The Viet Minh attack on ${FRONTS[f].name} swings from ${name(from.id)} to ${name(id)}.`, { point: id, fx: 'march', side: 'V' });
  return '';
}
// Where a front's Viet Minh units stand: at the position they attack, or the last one taken.
export const camp = (s, f) => target(s, f) || point(s, FRONTS[f].pos.at(-1));
export const vUnits = (s, f) => camp(s, f).V;
// The second position a front's attackers are split onto (RULES.split), or null.
export const splitPos = (s, f) => {
  const id = s.split?.[f], p = id && point(s, id);
  return p && p.owner === 'F' && p.V.length && p !== target(s, f) ? p : null;
};
// Cut off (RULES.strand): Viet Minh units left at a French position that their front is no longer attacking.
export const stranded = (s, p) => p.owner === 'F' && p.V.length > 0 && p !== target(s, p.front) && s.split?.[p.front] !== p.id;
// The Viet Minh units a strike on position p reaches: those standing there if it is a split or cut-off group, else the front's.
export const foeAt = (s, p) => (p.owner === 'F' && p.V.length && p !== camp(s, p.front) ? p : camp(s, p.front));
export const vHolds = (s, f) => FRONTS[f].pos.some(id => point(s, id).owner === 'V');
export const fHolds = (s, f) => FRONTS[f].pos.some(id => point(s, id).owner === 'F');
// Fronts open line by line: the outer line and Isabelle at once, an inner front once a neighbouring front is broken,
// Claudine once any inner front is.
export function active(s, f) {
  if (!target(s, f)) return false;
  const line = FRONTS[f].line;
  if (line === 'outer' || line === 'cut') return true;
  if (line === 'inner') return FRONT_LINKS[f].some(n => n !== 'claudine' && vHolds(s, n));
  // Claudine: once the Viet Minh hold a position joined to it by a line (Huguette 1, Dominique 3 or Éliane 4),
  // or, with claudineOpens 'two', once they hold a position on two of the three inner strongpoints.
  if (RULES.claudineOpens === 'two') return INNER.filter(n => vHolds(s, n)).length >= 2;
  return CLAUDINE_GATES.some(id => point(s, id).owner === 'V');
}
export const CLAUDINE_GATES = POINTS.filter(p => p.group !== 'claudine' && neighbours(p.id).some(n => FRONTS.claudine.pos.includes(n))).map(p => p.id);
export const activeFronts = s => FRONT_IDS.filter(f => active(s, f));
// New Viet Minh units come down from the hills to the outer line and Isabelle, or join a front where they already
// hold a position. Anywhere else they must march in from a neighbouring front.
// RULES.arriveOpen (test setting): 'inner' lets new units arrive at any open inner front, 'all' at Claudine too.
export const canArrive = (s, f) => active(s, f) && !(RULES.retakeLock && s.lock?.[f] >= s.turn) && (['outer', 'cut'].includes(FRONTS[f].line) || vHolds(s, f)
  || (RULES.arriveOpen === 'inner' && FRONTS[f].line === 'inner') || RULES.arriveOpen === 'all')
  && (!RULES.staging || !!campFor(s, f)); // a front no camp leads to is only reached by marching
// RULES.linksOpen: the extra lines between strongpoints also join their fronts (FRONT_LINKS is rebuilt for each battle).
const BASE_LINKS = Object.fromEntries(Object.entries(FRONT_LINKS).map(([k, v]) => [k, [...v]]));
function joinFronts() {
  for (const f of Object.keys(FRONT_LINKS)) FRONT_LINKS[f] = [...BASE_LINKS[f]];
  if (!RULES.linksOpen) return;
  for (const [a, b] of LINKS.extra) {
    const x = frontOf(a), y = frontOf(b);
    if (x !== y && !FRONT_LINKS[x].includes(y)) { FRONT_LINKS[x].push(y); FRONT_LINKS[y].push(x); }
  }
}
export const strength = units => units.reduce((n, u) => n + UNITS[u.type].str, 0);
export const siegeNow = s => Math.max(0, s.siege - (s.cbUntil >= s.turn ? 1 : 0));
export const airCut = s => (siegeNow(s) >= SIEGE.air ? 1 : 0) + (s.mods.flak ? 1 : 0);
export const artilleryBonus = s => (siegeNow(s) >= SIEGE.artillery ? 1 : 0);
export const reserveMax = s => (INNER.some(f => active(s, f)) ? RULES.reserveMaxInner : RULES.reserveMax);
// What the next air drop should bring.
// The holding French commander (ai.js stanceF) has a wider drop zone while enough of the outer positions are still held.
export const wideDrop = s => {
  const h = s.aiStyle?.stance === 'hold' && RULES.STANCES_F.hold;
  if (!h?.drop) return 0;
  if ([...OUTPOSTS, ...INNER].filter(id => fHolds(s, id)).length >= h.dropHeld) return s.turn % h.dropEvery === 0 ? h.drop : 0;
  return -(h.lost || 0); // the line is broken: drops meant for the outer positions fall to the Viet Minh
};
export const dropNext = s => Math.max(0, wideDrop(s) + RULES.drop + (fHolds(s, 'huguette') ? RULES.airstrip : 0) - (s.siege >= SIEGE.drop ? 1 : 0) - s.dropCut);
// RULES.earlyLoan (test setting): on turn 1 the Viet Minh may force the pace, +3 supply on turns 1 to 3 paid back with
// −2 on turns 4 to 8.
export const loanFor = turn => (turn <= 3 ? 3 : turn <= 3 + (RULES.loanBack ?? 5) ? -2 : 0);
export function forcePace(s, quiet = false) {
  if (!RULES.earlyLoan || s.turn !== 1 || s.loan || s.step !== 'plan') return 'Only on turn 1.';
  s.loan = true;
  s.supply += loanFor(1);
  stat(s, 'forcedPace');
  if (!quiet) log(s, 'Plan', 'The Viet Minh force the pace: +3 supply on turns 1 to 3, paid back with −2 on turns 4 to 8.', { side: 'V', point: null });
  return '';
}
// RULES.earlySupply: extra Viet Minh supply on turns 1 to 3 (test setting for a livelier opening).
export const supplyFor = turn => Math.min(RULES.supplyCap, RULES.supplyBase + turn) + (turn <= 3 ? RULES.earlySupply || 0 : 0);
// Units at Claudine that a Mobile reserve card could send.
export const mobileUnit = s => {
  const all = FRONTS.claudine.pos.map(id => point(s, id)).filter(p => p.owner === 'F').flatMap(p => p.F.map(u => ({ p, u })));
  return all.sort((a, b) => UNITS[b.u.type].str - UNITS[a.u.type].str || b.u.hp - a.u.hp)[0] || null;
};
// French dummy garrisons (owner, 2026-12-28 22:50): what the Viet Minh see at a position, a dummy unit included,
// from the French turn it is played through the end of the next Viet Minh turn, while the French still hold it.
export const fakeOn = (s, id) => (s.fakes || []).find(x => x.pos === id && x.until >= s.turn && point(s, id).owner === 'F' && (x.mine || x.lit || point(s, id).F.length)) || null;
// Minefields (owner, 2026-12-29 16:45): a fake unit to the Viet Minh that hits the front attacker when it goes off.
// The front unit of a Viet Minh front can be chosen (mines, 2026-12-29): the unit at index moves to the front.
export function leadWith(s, f, index) { const list = vUnits(s, f); if (index > 0 && index < list.length) list.unshift(...list.splice(index, 1)); return ''; }
export const mineOn = (s, id) => (s.fakes || []).find(x => x.mine && x.pos === id && point(s, id).owner === 'F') || null;
function blowMine(s, t) {
  const m = mineOn(s, t.id);
  // RULES.mineDelay: 0 = armed at once (laid after the Viet Minh commit, so it can catch this turn's attack, and the
  // French can mine a position and leave it); 1 = armed from the next turn.
  if (!m || !t.V.length || m.from + (RULES.mineDelay ?? 0) > s.turn) return;
  s.fakes = s.fakes.filter(x => x !== m);
  (s.learnV ||= { fakes: 0 }).fakes += 1;
  if (s.learnF?.mines) s.learnF.mines.blown++;
  const u = t.V[0], n = Math.min(RULES.mineDmg ?? 2, u.hp), name0 = UNITS[u.type].name;
  hits.length = 0;
  hurt(s, t.V, n, 'V', t.id, 'mines');
  const dead = u.hp <= 0;
  stat(s, 'minesBlown'); if (dead) stat(s, 'mineKills'); stat(s, 'mineDamage', n);
  log(s, 'Combat', `Mines at ${name(t.id)}! The ${name0} in front takes ${n} damage${dead ? ' and is destroyed' : ` (${u.hp} HP left)`}. The extra unit the Viet Minh saw there was the minefield.`, { point: t.id, fx: 'fire', mine: { pos: t.id, unit: u.type, dmg: n, dead } });
}
export const fakeAt = (s, f) => { const t = target(s, f); return t ? fakeOn(s, t.id) : null; };
// The fronts the French can see an Assault card on (real or dummy).
// How many copies of a card a side's deck has, how many have been played this battle, and how many are still to be drawn.
export function deckCount(s, side, id) {
  const copies = CARDS[id].count, played = s.tally?.[side]?.[id] || 0;
  return { copies, played, toDraw: s.decks[side].filter(x => x === id).length, inHand: s.hands[side].filter(x => x === id).length };
}
export const marked = s => [...new Set([...Object.keys(s.commit.assault), ...s.mods.dummy])];

// ---------- setting up ----------
// name: the historical formation, for show only (2026-12-29 17:25): the first garrisons by position, later arrivals
// in order from history.js ROSTER.
const newUnit = (s, type, name) => {
  s.names ||= {};
  if (!name) { name = formation(type, s.names[type] || 0); s.names[type] = (s.names[type] || 0) + 1; }
  return { type, hp: UNITS[type].hp, uid: ++s.uid, moved: 0, name };
};
const GARRISON = {
  gabrielle: ['colonial', 'colonial'], annemarie: ['colonial'], beatrice: ['legion', 'colonial'], huguette: ['colonial'], huguette1: ['legion'],
  dominique: ['colonial'], dominique1: ['colonial'], dominique3: ['legion'], eliane1: ['colonial'], eliane: ['para'], eliane4: ['colonial'],
  claudine5: ['legion'], claudine: ['para', 'chaffee'], isabelle5: ['colonial', 'colonial'], isabelle: ['legion'],
};
const blankCommit = () => ({ assault: {}, effort: null, order: { V: null, F: null }, reserve: {}, done: { V: false, F: false } });
const blankMods = () => ({ atk: {}, def: {}, give: {}, dummy: [], boost: { V: null, F: null }, flak: false, dug: {}, sapped: {}, left: {}, contest: {}, counter: {}, dumps: false, played: { F: [], V: [] } });

export function newState(me, opts = {}) {
  const s = {
    me, turn: 0, step: 'plan', over: null, track: TRACK.start, siege: 0, ammo: RULES.ammoStart, supply: 0, kept: 0, dropCut: 0, cbUntil: 0, hidden: false,
    ...(LINKS.extra = [...(RULES.crossLinks === 'all' ? CROSS : RULES.crossLinks ? RING : []), ...(MORE[RULES.moreLinks] || [])], joinFronts(), {}),
    points: POINTS.map(p => ({ id: p.id, front: frontOf(p.id), owner: 'F', works: p.line === 'outer' && p.group !== 'isabelle' && RULES.outpostWorks !== undefined ? RULES.outpostWorks : RULES.worksStart, F: [], V: [] })),
    tally: { F: {}, V: {} }, stats: {}, hands: { F: [], V: [] }, decks: { F: shuffle(deckOf('F').filter(id => id !== 'bigeard' || RULES.bigeard)), V: shuffle(deckOf('V')) }, discard: { F: [], V: [] }, offer: null, uid: 0,
    commit: blankCommit(), mods: blankMods(), lostNow: [], fought: {}, fights: [], orders: [], kills: { F: 0, V: 0 }, vKills: 0, moves: [],
    skill: opts.skill || { F: 0.5, V: 0.5 }, fixed: opts.fixed || null, ai: opts.ai || { F: me !== 'F', V: me !== 'V' }, regret: { V: { wave: 0, bombard: 0, infil: 0 }, F: { stand: 0, cover: 0, counter: 0 } },
  };
  for (const [id, units] of Object.entries(GARRISON)) point(s, id).F = units.map((t, i) => newUnit(s, t, GARRISON_NAMES[id]?.[i]));
  s.camps = Object.fromEntries(Object.keys(CAMPS).map(id => [id, []]));
  s.campsOpen = {};
  // RULES.extraGarrison (test lever, 2026-12-30): extra French units at the start, { position: [unit types] }.
  for (const [id, units] of Object.entries(RULES.extraGarrison || {})) point(s, id).F.push(...units.map(t => newUnit(s, t)));
  // The command post is the best-built ground in the camp.
  for (const id of FRONTS.claudine.pos) point(s, id).works = RULES.worksClaudine;
  // The opening: one outpost, picked at random, has three Viet Minh units at its wire and its Works start at 1.
  const open = opts.opening || OUTPOSTS[Math.floor(R() * 3)];
  s.opening = open;
  for (const f of [open, open, open, ...OUTPOSTS.filter(x => x !== open), 'isabelle']) vUnits(s, f).push(newUnit(s, 'main'));
  target(s, open).works = 1;
  // Gabrielle was the best-built position (owner, 2026-12-29 14:11): RULES.gabrielleWorks more Works there at the start.
  point(s, 'gabrielle').works += RULES.gabrielleWorks || 0;
  s.hands.F = draw(s, 'F', RULES.startF);
  s.hands.V = draw(s, 'V', RULES.startV);
  if (RULES.earlyLoan === 'card') s.hands.V.push('forcepace');
  log(s, 'Setup', `The siege opens at ${FRONTS[open].name}: three Viet Minh units at its wire, and its Works down to 1.`, { point: target(s, open).id, fx: 'warn' });
  return s;
}

function draw(s, side, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    // Cards not in the deck (Force the pace) are not reshuffled. RULES.unitsOnceF (test 2026-12-30): French unit cards
    // played do not come back either (each reinforcement arrives once).
    // RULES.reshuffleF false (owner, 2026-12-31 10:19): a French card played or cashed is gone; their deck runs out.
    if (!s.decks[side].length && !(side === 'F' && RULES.reshuffleF === false)) { s.decks[side] = shuffle(s.discard[side].filter(id => CARDS[id].count && !(RULES.unitsOnceF && side === 'F' && CARDS[id].unit))); s.discard[side] = []; s.reshuffles = (s.reshuffles || 0) + (side === 'F' ? 1 : 0); if (side === 'F' && !s.firstReshuffle) s.firstReshuffle = s.turn; }
    if (!s.decks[side].length) break;
    out.push(s.decks[side].shift());
  }
  return out;
}

// ---------- step 1 and 2: supply and draw ----------
export function startTurn(s) {
  s.turn += 1;
  s.step = 'plan';
  s.commit = blankCommit();
  s.mods = blankMods();
  s.lostNow = [];
  s.lostHow = {};
  s.fought = {};
  s.fights = [];
  s.moves = [];
  if (SIEGE_TURNS.includes(s.turn)) { s.siege += 1; log(s, 'Supply', `Siege level ${s.siege}: ${['', 'no effect yet (Viet Minh artillery does 1 more from level 2)', 'Viet Minh artillery does 1 more', 'French air cards do 1 less', 'no new effect (the air drop brings 1 less from level 5)', 'the air drop brings 1 less Ammo'][s.siege]}.`); }
  const drop = dropNext(s);
  s.dropCut = 0;
  // Tuning figures for the holding French commander: Ammo the wide drop gave or cost, and when the outer line broke.
  const wide = wideDrop(s);
  if (wide > 0) stat(s, 'wideGained', wide);
  if (wide < 0) { stat(s, 'wideLost', -wide); if (!s.stats.lineBroke) { s.stats.lineBroke = s.turn; note(s, `French outer line broken (turn ${s.turn}): the holding commander's drops now bring ${-wide} less.`, { lineBroke: s.turn }); } }
  stat(s, 'ammoWasted', Math.max(0, s.ammo + drop - RULES.ammoCap)); // Ammo lost at the cap (banking), for balance
  s.ammo = Math.min(RULES.ammoCap, s.ammo + drop + (s.ammoNext || 0));
  s.ammoNext = 0;
  s.supply = supplyFor(s.turn) + s.kept + (s.loan ? loanFor(s.turn) : 0) - (s.cbSupply === s.turn ? RULES.cbSupplyCut || 2 : 0); // counter-battery 'supply'
  // Force the pace is good on turn 1 only: an unplayed card goes once turn 1 is over.
  if (s.turn > 1 && s.hands.V.includes('forcepace')) s.hands.V.splice(s.hands.V.indexOf('forcepace'), 1);
  s.kept = 0;
  log(s, 'Supply', `Turn ${s.turn}: the air drop brings ${drop} Ammo (${s.ammo} in all). Viet Minh supply ${s.supply}.`, { fx: 'drop' });
  // Units that waited in the staging camps move up to their fronts.
  for (const id of Object.keys(s.camps || {})) {
    const go = s.camps[id];
    if (!go.length) continue;
    s.camps[id] = [];
    const to = go[0].to;
    for (const u of go) { const f = u.to; delete u.to; vUnits(s, f).push(u); }
    log(s, 'Supply', `${go.length} Viet Minh unit(s) leave the ${CAMPS[id].name} for the front.`, { point: camp(s, to).id, fx: 'march', side: 'V' });
  }
  // A second attack with nobody left in the main one is the attack again.
  for (const f of Object.keys(s.split || {})) {
    const p = splitPos(s, f);
    if (!p) { delete s.split[f]; continue; }
    if (!vUnits(s, f).length && target(s, f)) { camp(s, f).V.push(...p.V.splice(0)); delete s.split[f]; }
  }
  // Sapper companies dig one sap step at their front.
  for (const f of FRONT_IDS) {
    const p = target(s, f);
    if (p && active(s, f) && p.V.some(u => u.type === 'sapper') && p.works > 0) {
      p.works -= Math.min(p.works, RULES.sapperDig || 1);
      p.saped = true;
      log(s, 'Supply', `Viet Minh sappers dig closer to ${name(p.id)}: Works ${p.works}.`, { point: p.id, fx: 'dig' });
    }
  }
  // Draw: the Viet Minh draw 4; the French see 3 and keep 2.
  s.hands.V.push(...draw(s, 'V', Math.max(0, Math.min(RULES.drawV, RULES.handV - s.hands.V.length))));
  const offered = draw(s, 'F', RULES.offer);
  s.offer = offered.length ? offered : null; // nothing left to offer once the deck is spent
}

// The French keep up to 2 of the cards offered; the rest go to the bottom of the deck.
export function keepOffer(s, picks) {
  if (!s.offer) return 'Nothing to choose.';
  const room = Math.max(0, RULES.handF - s.hands.F.length);
  const keep = picks.slice(0, Math.min(RULES.keep, room));
  s.hands.F.push(...keep.map(i => s.offer[i]));
  s.decks.F.push(...s.offer.filter((_, i) => !keep.includes(i)));
  log(s, 'Draw', `The French keep ${keep.length ? keep.map(i => CARDS[s.offer[i]].name).join(' and ') : 'nothing'}.`, { side: 'F' });
  s.offer = null;
  return '';
}

// ---------- step 3: plan ----------
// Every hit taken, so the log can say who was hurt and by how much.
const hits = [];
const hitText = () => {
  const out = hits.map(h => `${UNITS[h.type].name} ${h.to > 0 ? `${h.from} → ${h.to} HP` : `${h.from} HP, destroyed`}`).join('; ');
  hits.length = 0;
  return out;
};
const roster = units => units.map(u => `${UNITS[u.type].name} ${u.hp}/${UNITS[u.type].hp}`).join(', ') || 'nobody';
function hurt(s, list, n, side, where, why) {
  let left = n;
  while (left > 0 && list.length) {
    const u = list[0], take = Math.min(left, u.hp);
    hits.push({ type: u.type, from: u.hp, to: u.hp - take, side });
    u.hp -= take;
    left -= take;
    if (u.hp <= 0) {
      list.shift();
      s.kills[side] += 1;
      if (side === 'F') { if (!u.reinf) s.track += TRACK.frenchUnit; else stat(s, 'reinfLost'); log(s, s.step === 'plan' ? 'Plan' : 'Combat', `${UNITS[u.type].name} destroyed at ${name(where)}${why ? ` (${why})` : ''}.`, { point: where, fx: 'hit', side }); }
      else {
        if (!UNITS[u.type].noScore) {
          s.vKills += 1;
          if (s.vKills % TRACK.vietUnits === 0) s.track -= 1;
        }
      }
    }
  }
  return n - left;
}
// n damage to every unit of one side at a position. Returns how many were destroyed.
// max: hit only the first `max` units, front unit first (RULES.napalmMax, test lever 2026-12-30).
function hurtEach(s, p, side, n, max = Infinity) {
  const before = p[side].length;
  for (const u of p[side].slice(0, max)) { const one = [u]; hurt(s, one, n, side, p.id); }
  p[side] = p[side].filter(u => u.hp > 0);
  return before - p[side].length;
}
const heal = (units, n) => { let left = n; for (const u of [...units].sort((a, b) => a.hp - b.hp)) { const add = Math.min(left, UNITS[u.type].hp - u.hp); u.hp += add; left -= add; } return n - left; };

// Whether a card can be played there. target is a position id (or null for cards played straight away).
// What a card costs now: Counter-battery is free once their guns have shown themselves (Barrage, Katyusha).
export const costOf = (s, id) => (id === 'counterbty' && s.gunsShown ? 0 : CARDS[id].cost);
export function canPlay(s, side, id, at) {
  const c = CARDS[id];
  if (!c || c.side !== side) return 'Not your card.';
  if (s.step !== 'plan' || s.over) return 'Cards are played in the Plan step.';
  if (costOf(s, id) > funds(s, side)) return `Needs ${costOf(s, id)} ${money(side)}.`;
  if (c.boost && s.mods.boost[side]) return 'Only one order boost a turn.';
  if (id === 'forcepace' && (s.turn !== 1 || s.loan)) return 'Only on turn 1.';
  // Counter-battery in 'silence' mode (RULES.cbMode, test 2026-12-30): the Viet Minh guns are silenced for their next turn.
  if (c.artillery && s.silenced === s.turn) return 'Your guns are silenced this turn: French counter-battery fire.';
  if (!c.target) return '';
  if (isCamp(at)) {
    if (side !== 'F' || !['napalm', 'b26', 'guns105'].includes(c.id)) return 'Only air strikes and 105mm fire reach a staging area.';
    return inCamp(s, at.slice(5)).length || gunsAt(s, at.slice(5)) ? '' : 'Nothing is in that staging area.';
  }
  const p = at && point(s, at);
  if (!p) return 'Pick a position on the map.';
  const f = p.front;
  if (side === 'F') {
    if (c.unit) {
      if (p.owner !== 'F') return 'French units go only on positions you hold.';
      if (CUT.includes(p.id) && c.id !== 'paradrop') return 'Isabelle is cut off: only a Paratroop drop can reach it.';
      if (!hubOk(p.id, c.id)) return c.id === 'paradrop' ? 'Paratroops drop only on Claudine, Huguette or Isabelle.' : 'Reinforcements come in only at Claudine or Huguette. March them on from there.';
      if (p.F.length >= RULES.roomF) return `A position holds ${RULES.roomF} French units.`;
      return '';
    }
    if (['napalm', 'b26', 'guns105'].includes(c.id)) return vUnits(s, f).length || p.V.length ? '' : 'No Viet Minh units at that front.';
    if (c.id === 'feign') {
      if (p.owner !== 'F' || target(s, f) !== p || !p.F.length) return 'Pick the position they are attacking.';
      if (f === 'claudine') return 'No ground to give at Claudine.';
      if (!marked(s).includes(f) || !vUnits(s, f).length) return 'No assault is coming there.';
      if (s.mods.give?.[f]) return 'Already giving ground there.';
      if (s.mods.held?.[p.id]) return 'They are holding at all costs there.';
      return giveTo(s, p.id) ? '' : 'No neighbouring position has room for the whole garrison.';
    }
    if (c.id === 'hold') return !active(s, f) ? 'That front is not under threat yet.' : s.mods.give?.[f] ? 'That garrison is giving ground.' : '';
    if (p.owner !== 'F') return 'Pick a position you hold.';
    // Minefields go only where no attack is going in (owner, 2026-12-29 17:00), one per position.
    if (c.id === 'decoy' && fakeOn(s, p.id)) return 'There is already something laid there.';
    if (c.id === 'bigeard' && (!underAttack(s, p.id) || !p.F.length)) return 'Pick a garrisoned position that is under attack.';
    if (c.id === 'mines' && underAttack(s, p.id)) return 'Not on a position under attack: lay mines where the Viet Minh are not attacking yet.';
    if (c.id === 'mines' && fakeOn(s, p.id)) return 'There is already something laid there.';
    if (c.id === 'medevac' && !p.F.some(u => u.hp < UNITS[u.type].hp)) return 'Nobody is wounded there.';
    return '';
  }
  if (!active(s, f)) return 'That front is not open yet.';
  if (c.unit) {
    if (!canArrive(s, f)) return RULES.staging && !campFor(s, f) ? 'No staging area leads here: march units in from next door.' : 'New units reach only the outer line, Isabelle, or a front where you hold a position. March units in from next door.';
    if (deep(s, f) && c.cost + RULES.arriveDeep > s.supply) return `Needs ${c.cost + RULES.arriveDeep} supply to reach that far.`;
    return vUnits(s, f).length + staged(s, f).length + (c.units || 1) <= RULES.roomV ? '' : `A front holds ${RULES.roomV} Viet Minh units.`;
  }
  if (c.artillery) return target(s, f) ? '' : 'Nothing left to shell there.';
  if (id === 'tunnel') return p.owner !== 'F' ? 'Pick a French position.' : !p.saped ? 'Only a position you have sapped, and not dug back since.' : p.works > 0 ? '' : 'No Works left to blow.';
  if (c.id === 'zigzag' && s.commit.assault[f] !== undefined) return 'Take the Assault card off that front first.';
  if (['commissar', 'zigzag'].includes(c.id)) return vUnits(s, f).length ? '' : 'You have no units at that front.';
  return '';
}

// Mountain guns in place (owner, 2026-12-31 17:38): once a turn after the turn they are set up, free, the same fire as
// the card on the position a front is attacking. A French air raid or Counter-battery destroys them (destroyGuns).
export const gunsIn = s => s.batteries?.[0] || null;
export const gunsAt = (s, campId) => gunsIn(s)?.camp === campId;
export function canFireBattery(s, at) {
  const b = gunsIn(s);
  if (!b) return 'No mountain guns in place.';
  if (s.step !== 'plan' || s.over) return 'The guns fire in the Plan step.';
  if (b.fired === s.turn) return 'The guns have already fired this turn.';
  const f = point(s, at)?.front;
  if (!f || !active(s, f) || target(s, f)?.id !== at) return 'Fire on the position a front is attacking.';
  return '';
}
export function fireBattery(s, at) {
  const error = canFireBattery(s, at);
  if (error) return error;
  gunsIn(s).fired = s.turn;
  const f = point(s, at).front, t = target(s, f);
  const n = Math.min(s.ammo, RULES.artyAmmo); s.ammo -= n;
  const list = FRONTS[f].pos.map(x => point(s, x)).filter(q => q.owner === 'F').sort((a, b) => (b === t) - (a === t)).slice(0, 2);
  list.forEach(q => { q.works = Math.max(0, q.works - 1); });
  stat(s, 'batteryShots');
  log(s, 'Plan', `${SIDE.V}: the mountain guns fire again. Works −1 at ${list.map(q => name(q.id)).join(' and ')}.${n ? ` The French lose ${n} Ammo.` : ''}`, { card: 'mountain', side: 'V', point: at, fx: 'shell' });
  return '';
}
function destroyGuns(s, by) {
  const b = s.batteries?.pop();
  if (!b) return;
  s.discard.V.push(b.id);
  stat(s, 'batteriesLost');
  log(s, 'Plan', `${by} destroys the Viet Minh mountain guns.`, { side: 'F', fx: 'shell', point: null });
}

// What a card does when played (choice: for cards with two uses, such as the Artillery barrage).
export function playCard(s, side, i, at = null, choice = null) {
  const id = s.hands[side][i];
  const error = canPlay(s, side, id, at);
  if (error) return error;
  const c = CARDS[id], p = at && !isCamp(at) && point(s, at), f = p?.front, t = f && target(s, f);
  if (side === 'V' && c.unit && f && deep(s, f)) stat(s, 'deepArrivals');
  pay(s, side, costOf(s, id) + (side === 'V' && c.unit && f && deep(s, f) ? RULES.arriveDeep : 0));
  if (c.artillery && RULES.artyAmmo) { const n = Math.min(s.ammo, RULES.artyAmmo); s.ammo -= n; if (n) log(s, 'Plan', `The shelling destroys ${n} French Ammo.`, { side, card: id }); }
  s.hands[side].splice(i, 1);
  // A card that stays on the map (mountain guns) waits there instead of going to the discards.
  if (c.stays) (s.batteries ||= []).push({ id, fired: s.turn, camp: campFor(s, f) || 'north' });
  else s.discard[side].push(id);
  s.mods.played[side].push(id);
  s.tally[side][id] = (s.tally[side][id] || 0) + 1;
  hits.length = 0;
  const had = side === 'V' ? [t, p].filter(Boolean).map(q => [q, q.F.length]) : []; // defenders before the card
  // The card's log line ends with every unit it hurt: before and after.
  const say = (text, data = {}) => { const h = hitText(); log(s, 'Plan', `${SIDE[side]}: ${c.name}. ${text}${h ? ` Hit: ${h}.` : ''}`, { card: id, side, point: data.point ?? at, ...data }); };
  const air = n => Math.max(0, n + (c.air && s.porterSeen ? 1 : 0) - (c.air ? airCut(s) : 0));
  // Any French air card hits a supply store laid out this turn.
  if (c.air && side === 'F' && s.mods.dumps) { s.mods.dumps = false; log(s, 'Plan', 'The French planes destroy the Viet Minh supply dump.', { side, card: id }); }
  // Napalm and heavy bombing break the French trenches at that position too.
  const scorch = () => { if (t && t.works > 0) t.works -= 1; };
  if (c.unit) {
    const n = c.units || 1, wait = side === 'V' && RULES.staging, home = side === 'F' ? p.F : wait ? s.camps[campFor(s, f)] : vUnits(s, f);
    // Reinforcements score nothing when destroyed (owner, 2027-01-01 11:37, RULES.reinfNoScore).
    for (let k = 0; k < n; k++) home.push(Object.assign(newUnit(s, c.unit), side === 'F' && RULES.reinfNoScore ? { reinf: true } : {}, wait ? { to: f } : {}));
    say(`${n > 1 ? `${n} ${UNITS[c.unit].name} units` : `A ${UNITS[c.unit].name}`} ${side === 'F' ? `arrive${n > 1 ? '' : 's'} at ${name(p.id)}` : wait ? `gather${n > 1 ? '' : 's'} at the ${CAMPS[campFor(s, f)].name}` : `join${n > 1 ? '' : 's'} the attack on ${FRONTS[f].name}`}.`, { point: side === 'F' ? p.id : wait ? 'camp:' + campFor(s, f) : camp(s, f).id, fx: 'march' });
  } else if (c.boost) {
    s.mods.boost[side] = c.boost;
    say(`${ORDERS[side][c.boost].name} gets +${RULES.boost} at the main assault this turn.`, { point: null });
  } else if (isCamp(at)) {
    const list = s.camps[at.slice(5)], before = list.length;
    if (id === 'napalm') { const n = air(2 + dmgUp('napalm')); for (const u of [...list]) hurt(s, [u], n, 'V', at); }
    else hurt(s, [...list], id === 'b26' ? air(3 + dmgUp('b26')) : 2 + dmgUp('guns105'), 'V', at);
    s.camps[at.slice(5)] = list.filter(u => u.hp > 0);
    const dead = before - s.camps[at.slice(5)].length;
    stat(s, 'campStrikes'); stat(s, 'campKills', dead);
    if (c.air) s.porterSeen = false;
    say(`The strike hits the ${name(at)}: ${dead} destroyed.`, { point: at, fx: id === 'napalm' ? 'fire' : 'shell' });
    if (gunsAt(s, at.slice(5))) destroyGuns(s, c.name);
  } else switch (id) {
    case 'napalm': { const q = foeAt(s, p), n = air(2 + dmgUp('napalm')), dead = hurtEach(s, q, 'V', n, RULES.napalmMax || Infinity); say(`${n} damage to ${RULES.napalmMax ? `each of the first ${RULES.napalmMax} attackers` : 'every attacker'} at ${name(q.id)}: ${dead} destroyed.`, { point: q.id, fx: 'fire' }); scorch(); s.porterSeen = false; break; }
    case 'b26': { const q = foeAt(s, p), n = air(3 + dmgUp('b26')); hurt(s, q.V, n, 'V', q.id); say(`${n} damage to the attackers at ${name(q.id)}, front unit first.`, { point: q.id, fx: 'shell' }); scorch(); s.porterSeen = false; break; }
    case 'guns105': { const q = foeAt(s, p), at2 = q.owner === 'F' ? q : t; hurt(s, q.V, 2 + dmgUp('guns105'), 'V', q.id); if (at2?.F.length) hurt(s, at2.F, 1, 'F', at2.id); say(`${2 + dmgUp('guns105')} damage to the attackers at ${name(q.id)}, front unit first.`, { point: q.id, fx: 'shell' }); break; }
    case 'counterbty':
      s.gunsShown = false;
      // RULES.cbMode (test 2026-12-30): 'siege' (the Siege counts 1 lower this turn and next), 'perm' (the Siege drops by
      // 1 for good: guns destroyed), 'silence' ('siege' and the Viet Minh cannot play artillery cards on their next turn).
      if (s.hidden) { s.hidden = false; say('It finds nothing: the Viet Minh guns were hidden.'); break; }
      destroyGuns(s, c.name);
      if (RULES.cbMode === 'supply') { s.cbUntil = s.turn + 1; s.cbSupply = s.turn + 1; say(`The Siege level counts 1 lower this turn and next, and their shell dumps burn: −${RULES.cbSupplyCut || 2} Viet Minh supply next turn.`); }
      else if (RULES.cbMode === 'guns') { // the guns themselves: damage to the Heavy weapons companies, the nearest first
        s.cbUntil = s.turn + 1; let n = RULES.cbDamage || 3; const hw = FRONT_IDS.flatMap(f => vUnits(s, f).filter(u => u.type === 'heavy').map(u => [f, u]));
        // The company is taken off the position it stands on: hurt() only empties the list it is given, which left a
        // company at 0 HP on the board, still attacking (bug, 2026-12-31 11:31).
        let dead = 0, done = 0; for (const [f, u] of hw) { if (n <= 0) break; const d = Math.min(n, u.hp), at = camp(s, f); n -= d; done += d; hurt(s, [u], d, 'V', at.id); if (u.hp <= 0) { at.V = at.V.filter(x => x !== u); dead++; } }
        say(`The Siege level counts 1 lower this turn and next${done ? `, and the counter-battery fire hits their heavy weapons for ${done}: ${dead} destroyed.` : '. There are no heavy weapons companies to hit.'}`); }
      else if (RULES.cbMode === 'perm' || RULES.cbMode === 'both') { if (RULES.cbMode === 'both') s.silenced = s.turn + 1; s.siege = Math.max(0, s.siege - 1); say(`Viet Minh guns destroyed: the Siege level drops to ${s.siege}${RULES.cbMode === 'both' ? ', and the rest are silenced for their next turn (no artillery cards)' : ''}.`); }
      else { s.cbUntil = s.turn + 1; if (RULES.cbMode === 'silence') s.silenced = s.turn + 1; say(`The Siege level counts 1 lower this turn and next${RULES.cbMode === 'silence' ? ', and the Viet Minh guns are silenced for their next turn (no artillery cards)' : ''}.`); }
      break;
    case 'bearcat': { p.works = Math.min(RULES.worksMax, p.works + 1); const n = air(1 + dmgUp('bearcat')); if (n && p.owner === 'F') hurt(s, p.V, n, 'V', p.id); say(`Works ${p.works} at ${name(p.id)}${n && p.V.length ? `, and ${n} damage to the attackers, front unit first` : ''}.`, { fx: 'fire' }); s.porterSeen = false; break; }
    case 'bigeard': {
      stat(s, 'bigeardPlayed');
      p.works = RULES.worksMax;
      if (s.mods.pend) delete s.mods.pend[p.id];
      p.noDig = s.turn + 1;
      hurt(s, vUnits(s, f), RULES.sortieDmg, 'V', camp(s, f).id);
      say(`The garrison of ${name(p.id)} sorties into the saps: Works ${p.works}, and ${RULES.sortieDmg} damage to the attackers.`, { fx: 'fire' });
      break;
    }
    case 'forcepace': forcePace(s, true); say('+3 supply on turns 1 to 3, paid back with −2 on turns 4 to 8.', { point: null }); break;
    case 'mines': (s.fakes ||= []).push({ pos: p.id, front: f, from: s.turn, until: 999, mine: true }); stat(s, 'minesLaid'); say(`Mines laid at ${name(p.id)}: the Viet Minh will see one more unit there until they go off.`, { point: p.id }); break;
    case 'decoy': (s.fakes ||= []).push({ pos: p.id, front: f, from: s.turn, until: s.turn + 2, lit: true }); stat(s, 'decoys'); say(`Lit dugouts at ${name(p.id)}: the Viet Minh will see one more unit there for two turns.`, { point: p.id }); break;
    case 'hold': s.mods.def[f] = (s.mods.def[f] || 0) + 2; if (t) (s.mods.held ||= {})[t.id] = true; say(`Defence +2 at ${FRONTS[f].name} this turn, and nobody pulls back.`, { point: t?.id }); break;
    case 'feign': (s.mods.give ||= {})[f] = p.id; say(`The garrison of ${name(p.id)} will fall back before the fight.`, { point: p.id }); break;
    case 'wire': (s.mods.wireAt ||= {})[f] = true; for (const q of FRONTS[f].pos.map(x => point(s, x)).filter(q => q.owner === 'F')) q.works = Math.min(RULES.worksMax, q.works + 1); say(`Works +1 across ${FRONTS[f].name}.`, { fx: 'dig' }); break;
    case 'airlift': { const n = fHolds(s, 'huguette') ? 3 : 2; s.ammo = Math.min(RULES.ammoCap, s.ammo + n); say(`+${n} Ammo.`, { fx: 'drop', point: null }); break; }
    case 'medevac': { const hurtOnes = p.F.filter(u => u.hp < UNITS[u.type].hp).map(u => [u, u.hp]); const n = heal(p.F, 3); for (const [u, was] of hurtOnes) if (u.hp > was) u.moved = s.turn; say(`${n} HP healed at ${name(p.id)}.`, { fx: 'heal' }); break; }
    case 'nightdrop': { const n = siegeNow(s) >= 4 ? 1 : 2; s.ammoNext = (s.ammoNext || 0) + n; say(`+${n} Ammo, arriving next turn.`, { fx: 'drop', point: null }); break; }
    case 'flight': case 'column': { const room = Math.max(0, (side === 'F' ? RULES.handF : RULES.handV) - s.hands[side].filter(x => x !== 'forcepace').length); const got = draw(s, side, Math.min(2, room)); s.hands[side].push(...got); say(`${got.length} cards drawn.`, { point: null }); break; }
    case 'barrage': {
      s.gunsShown = true;
      const works = choice === 'works' || (!choice && t.works > 0 && !t.F.length);
      if (works) { t.works = Math.max(0, t.works - RULES.barrageWorks); say(`Works ${t.works} at ${name(t.id)}.`, { point: t.id, fx: 'shell' }); }
      else { const n = RULES.barrageDmg + artilleryBonus(s); hurt(s, t.F, n, 'F', t.id, 'shelling'); say(`${n} damage to the defenders at ${name(t.id)}, front unit first.`, { point: t.id, fx: 'shell' }); }
      break;
    }
    case 'katyusha': s.gunsShown = true; { const n = t.F.length; hurtEach(s, t, 'F', 1); if (artilleryBonus(s)) hurt(s, t.F, 1, 'F', t.id); say(`1 damage to each of ${n} defenders at ${name(t.id)}${artilleryBonus(s) ? ', and 1 more to the defenders, front unit first' : ''}.`, { point: t.id, fx: 'shell' }); break; }
    case 'mountain': { const where = gunsIn(s)?.camp; const list = FRONTS[f].pos.map(x => point(s, x)).filter(q => q.owner === 'F').sort((a, b) => (b === t) - (a === t)).slice(0, 2); list.forEach(q => { q.works = Math.max(0, q.works - 1); }); say(`Works −1 at ${list.map(q => name(q.id)).join(' and ')}.${where ? ` The guns are set up at the ${CAMPS[where].name}.` : ''}`, { point: t.id, fx: 'shell' }); break; }
    case 'flak': s.mods.flak = true; say('French air cards do 1 less this turn.', { point: null }); break;
    case 'hidden': s.hidden = true; say('The next French Counter-battery will fail.', { point: null }); break;
    case 'commissar': s.mods.atk[f] = (s.mods.atk[f] || 0) + 1; say(`Attack +1 at ${FRONTS[f].name} this turn.`, { point: t.id }); break;
    case 'tunnel': p.works = Math.max(0, p.works - 3); p.saped = false; stat(s, 'tunnels'); say(`The charge goes up under ${name(p.id)}: Works ${p.works}.`, { point: p.id, fx: 'dig' }); break;
    case 'zigzag': t.saped = true; t.works = Math.max(0, t.works - 2); (s.mods.noAssault ||= {})[f] = true; say(`Works ${t.works} at ${name(t.id)}.`, { point: t.id, fx: 'dig' }); break;
    case 'dummy': if (!s.mods.dummy.includes(f)) s.mods.dummy.push(f); say(`The French will see an Assault card at ${FRONTS[f].name}.`, { point: t.id }); break;
    case 'porters': s.supply += 4; s.porterSeen = true; say('+4 supply.', { point: null }); break;
    case 'shootdown': s.dropCut += 1; s.supply += 2; say('The next French air drop brings 1 less, and +2 supply.', { point: null }); break;
    case 'dumps': s.mods.dumps = true; say('Up to 4 unspent supply is kept for next turn.', { point: null }); break;
    default: break;
  }
  // A Viet Minh card that clears out the last defenders while attackers stand at the wire takes the position there
  // and then, not at the Reveal (owner, 2026-12-29 23:14). Mines still go off first.
  for (const [q, n] of had) if (n && !q.F.length) takenNow(s, q);
  return '';
}
function takenNow(s, p) {
  if (RULES.takeNow === false || !p || p.owner !== 'F' || p.F.length || !p.V.length || target(s, p.front) !== p) return;
  blowMine(s, p);
  if (!p.F.length && p.V.length) fall(s, p, 'shelled');
}

// Any card can be played for its "Or" line instead: +1 Ammo or +2 supply.
export function playOr(s, side, i) {
  if (s.step !== 'plan' || s.over) return 'Cards are played in the Plan step.';
  const id = s.hands[side][i];
  if (!id) return 'No such card.';
  if (CARDS[id].noCash) return 'This card cannot be cashed.';
  s.hands[side].splice(i, 1);
  s.discard[side].push(id);
  s.tally[side][id] = (s.tally[side][id] || 0) + 1;
  ((s.orTally ||= { F: {}, V: {} })[side])[id] = (s.orTally[side][id] || 0) + 1; // cashed for Ammo / supply
  if (side === 'F') s.ammo = Math.min(RULES.ammoCap, s.ammo + RULES.orAmmo); else s.supply += RULES.orSupply;
  log(s, 'Plan', side === 'V' && !RULES.orSupply ? `${SIDE[side]}: ${CARDS[id].name} discarded.` : `${SIDE[side]}: ${CARDS[id].name} played for its Or line: +${side === 'F' ? RULES.orAmmo : RULES.orSupply} ${money(side)}.`, { side, card: id });
  return '';
}

// French marches: along a line, once a turn per unit, free (RULES.marchF). Falling back to a position you hold nearer
// Claudine is always free.
export const fallBack = (s, from, to) => point(s, to).owner === 'F' && DIST[to] < DIST[from];
export function marchCost(s, from, to) {
  if (point(s, to).owner === 'V' && point(s, to).freeBack >= s.turn) return 0; // ground given up is free to take back
  // A retake from inside the same strongpoint (Éliane 1 to Éliane 2) can be set to cost less than one from another (Claudine to Huguette).
  if (point(s, to).owner === 'V') return groupOf(from) === groupOf(to) ? (RULES.retakeInside ?? RULES.retakeCost) : RULES.retakeCost;
  return fallBack(s, from, to) ? 0 : RULES.marchF;
}
// A French position is contested while a Viet Minh front with units is attacking it (it is that front's target). Its
// units can only fall back: no retakes, counter-attacks or attacks on rear guards from it (owner, 2026-12-29 14:24).
export const underAttack = (s, id) => FRONT_IDS.some(f => (target(s, f)?.id === id && vUnits(s, f).length) || splitPos(s, f)?.id === id);
const CONTESTED = 'Units under attack cannot go forward: from here they can only fall back to a French position.';
export function canMarch(s, from, index, to) {
  if (s.step !== 'plan' || s.over) return 'Units move only in the Plan step.';
  const a = point(s, from), b = point(s, to), u = a?.F[index];
  if (!u) return 'No unit there.';
  if (u.moved === s.turn) return 'That unit has already moved this turn.';
  if (!neighbours(from).includes(to)) return 'Units march only along a line to a neighbouring position.';
  const pin = pinned(s, from, to);
  if (pin) return pin;
  if (CUT.includes(from) !== CUT.includes(to)) return 'Isabelle is cut off: nobody marches in or out.';
  // Ground given up (Feigned withdrawal) can be taken straight back, unless the Viet Minh still stand on it.
  const given = b.owner === 'V' && b.freeBack >= s.turn && !b.V.length;
  if (b.owner === 'V' && !given) {
    if (CUT.includes(to)) return 'Isabelle, once lost, cannot be retaken.';
    if (RULES.contestedHold !== false && underAttack(s, from)) return CONTESTED;
    if (vUnits(s, b.front).length && !behindAttack(s, to)) return 'The Viet Minh still have units at that front: it cannot be retaken.';
  }
  if (b.F.length >= RULES.roomF) return `A position holds ${RULES.roomF} French units.`;
  if (marchCost(s, from, to) > s.ammo) return `Needs ${marchCost(s, from, to)} Ammo.`;
  return '';
}
// What the French cards of this turn forbid: leaving a position held at all costs or a wired strongpoint, and walking
// into their own mines.
function pinned(s, from, to) {
  if (s.mods.held?.[from]) return 'Holding at all costs: nobody leaves this position this turn.';
  if (s.mods.wireAt?.[point(s, from).front] && point(s, to).front !== point(s, from).front) return 'Barbed wire: nobody leaves this strongpoint this turn.';
  if (point(s, to).owner === 'F' && mineOn(s, to)) return 'Mined: your own units cannot march in.';
  return '';
}
export function march(s, from, index, to) {
  const error = canMarch(s, from, index, to);
  if (error) return error;
  const a = point(s, from), b = point(s, to);
  const cost = marchCost(s, from, to);
  const [u] = a.F.splice(index, 1);
  u.moved = s.turn;
  // Test lever (owner, 2026-12-29 22:53): a unit that falls back out of a fight (from a position under attack) gets
  // RULES.fallBackHeal HP back, up to its full HP. 0 = off.
  if (RULES.fallBackHeal && fallBack(s, from, to) && underAttack(s, from) && u.hp < UNITS[u.type].hp) {
    const was = u.hp;
    u.hp = Math.min(UNITS[u.type].hp, u.hp + RULES.fallBackHeal);
    log(s, 'Plan', `${UNITS[u.type].name} pulls out of the fight at ${POINTS[from]?.name || from} and recovers ${u.hp - was} HP.`, { debug: true, heal: u.hp - was });
  }
  // A position emptied by the French this turn: if it falls, it was given up, not taken.
  if (!a.F.length) s.mods.left[from] = fallBack(s, from, to) ? 'fell back' : 'marched away';
  s.ammo -= cost; stat(s, 'ammoCard', cost);
  if (b.owner === 'V') {
    const back = retaken(s, b, [u]), inside = groupOf(from) === groupOf(to);
    log(s, 'Plan', `The French retake ${name(to)} from ${name(from)}${inside ? ', inside the strongpoint' : ''}${cost ? ` (${cost} Ammo)` : ''}${b.works ? `, Works ${b.works}` : ''}: the track moves ${back} back.`, { point: to, from, fx: 'capture', side: 'F', retake: inside ? 'inside' : 'outside' });
  } else { b.F.push(u); log(s, 'Plan', `${UNITS[u.type].name} ${fallBack(s, from, to) ? 'fall back' : 'march'} from ${name(from)} to ${name(to)}${cost ? ` (${cost} Ammo)` : ''}.`, { point: to, fx: 'march', side: 'F' }); }
  return '';
}

// RULES.retakeBehind: a lost position behind the Viet Minh attackers on its front (earlier in the front's order than the
// position they attack) can be retaken. The attackers are cut off: they turn back to fight for it and take
// RULES.cutoff damage each.
export function behindAttack(s, id) {
  if (!RULES.retakeBehind) return false;
  const f = point(s, id).front, t = target(s, f), pos = FRONTS[f].pos;
  // Attackers with their own road from staging, there or next door, cannot be cut off.
  if (t && (direct(s, t.id) || neighbours(t.id).some(n => n !== id && direct(s, n) && point(s, n).owner === 'V'))) return false;
  return !!t && t.V.length > 0 && pos.indexOf(id) < pos.indexOf(t.id) && !point(s, id).V.length;
}
// Debugging and balance records: counts kept through the battle (s.stats), and notes the playback skips.
export const stat = (s, key, n = 1) => { s.stats ||= {}; s.stats[key] = (s.stats[key] || 0) + n; };
// Says which defence the French computer drew, so the Viet Minh player can plan against it.
export const frenchStance = (s, id) => { const h = RULES.STANCES_F.hold; log(s, 'Plan', id === 'hold'
  ? `The French commander means to hold the outer positions: while all ${h.dropHeld} are French, every air drop brings +${h.drop} Ammo; once one falls, every drop brings ${h.lost} less.`
  : 'The French commander means to fight for time: new units stay near Claudine and garrisons fall back early.', { side: 'F', point: null }); };
export const note = (s, text, data = {}) => log(s, 'Debug', text, { debug: true, ...data });
const unitsOn = (s, side) => s.points.reduce((n, p) => n + p[side].length, 0);
const rearCount = s => s.points.filter(p => p.owner === 'V' && p.V.length && p !== camp(s, p.front)).reduce((n, p) => n + p.V.length, 0);

// One click to move a unit, as a player does it: the engine works out which move it is.
// French: a march (retake included), or else a counter-attack on a rear guard.
export function moveF(s, from, index, to) {
  const error = canMarch(s, from, index, to);
  if (!error) return march(s, from, index, to);
  if (!canCounter(s, from, index, to)) return counter(s, from, index, to);
  return error;
}
// Viet Minh: from the attack to a lost position behind it on the same front, a rear guard; from a rear guard back to the
// position under attack, rejoining; otherwise a march to a neighbouring front.
export function moveV(s, from, index, to) {
  const a = point(s, from), b = point(s, to), f = a.front;
  if (b.front === f && a === camp(s, f) && b !== a) return b.owner === 'F' ? splitAttack(s, f, index, to) : rearGuard(s, f, index, to);
  if (b.front === f && a !== camp(s, f) && b === camp(s, f)) return rejoinOne(s, from, index);
  if (a !== camp(s, f)) return stranded(s, a) ? CUT_OFF_MSG : 'A rear guard first rejoins the attack on its own front.';
  return marchV(s, f, index, b.front);
}
// What a click would do, without doing it: '' if it works, else why not.
export function canMoveV(s, from, index, to) {
  const a = point(s, from), b = point(s, to), f = a.front;
  if (b.front === f && a === camp(s, f) && b !== a) return b.owner === 'F' ? canSplit(s, f, index, to) : canRearGuard(s, f, index, to);
  if (b.front === f && a !== camp(s, f) && b === camp(s, f)) return stranded(s, a) ? CUT_OFF_MSG : s.step === 'plan' && a.V[index] ? '' : 'No rear guard there.';
  if (a !== camp(s, f)) return stranded(s, a) ? CUT_OFF_MSG : 'A rear guard first rejoins the attack on its own front.';
  return canMarchV(s, f, index, b.front);
}
export const canMoveF = (s, from, index, to) => (canMarch(s, from, index, to) && canCounter(s, from, index, to)) || '';
export function rejoinOne(s, at, index) {
  const p = point(s, at), c = camp(s, p.front), u = p.V[index];
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!u || p === c) return 'No rear guard there.';
  if (stranded(s, p)) return CUT_OFF_MSG;
  p.V.splice(index, 1);
  c.V.push(u);
  stat(s, 'rejoins');
  log(s, 'Plan', `${UNITS[u.type].name} at ${name(at)} rejoin the attack on ${name(c.id)}.`, { point: c.id, fx: 'march', side: 'V' });
  return '';
}

const CUT_OFF_MSG = 'Cut off: they cannot move until the position behind them is taken again.';
// A second attack inside the strongpoint (RULES.split): free, one a front, and at least one unit stays with the main one.
export function canSplit(s, f, index, to) {
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!RULES.split) return 'No split attacks in these rules.';
  const q = point(s, to), t = target(s, f), u = vUnits(s, f)[index], other = splitPos(s, f);
  if (!t || !u) return 'No attackers there.';
  if (q === t || !reach(s, f).includes(q)) return 'No road to that position yet.';
  if (stranded(s, q)) return CUT_OFF_MSG;
  if (other && other !== q) return `Only a second attack on a front: yours is on ${name(other.id)}.`;
  if (vUnits(s, f).length < 2) return 'At least one unit stays with the main attack.';
  if (u.moved === s.turn) return 'That unit has already moved this turn.';
  return '';
}
export function splitAttack(s, f, index, to) {
  const error = canSplit(s, f, index, to);
  if (error) return error;
  const q = point(s, to), [u] = vUnits(s, f).splice(index, 1);
  u.moved = s.turn;
  q.V.push(u);
  (s.split ||= {})[f] = to;
  stat(s, 'splits');
  log(s, 'Plan', `${UNITS[u.type].name} split off to attack ${name(to)} as well.`, { point: to, fx: 'march', side: 'V' });
  return '';
}

// Rear guards (RULES.retakeBehind): a Viet Minh unit left at a lost position behind the attack, so the French cannot
// retake it and cut the attackers off. It no longer attacks. rejoin() sends it back to the front's attackers.
export function canRearGuard(s, f, index, at) {
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  const t = target(s, f), p = point(s, at), u = vUnits(s, f)[index], pos = FRONTS[f].pos;
  if (!RULES.retakeBehind) return 'No rear guards in these rules.';
  if (!t || !u) return 'No attackers there.';
  if (p.front !== f || p.owner !== 'V' || pos.indexOf(at) > pos.indexOf(t.id)) return 'Leave a rear guard on a position you hold behind the attack.';
  return '';
}
export function rearGuard(s, f, index, at) {
  const error = canRearGuard(s, f, index, at);
  if (error) return error;
  const t = target(s, f), p = point(s, at), u = vUnits(s, f)[index];
  t.V.splice(index, 1);
  p.V.push(u);
  stat(s, 'rearGuards');
  log(s, 'Plan', `${UNITS[u.type].name} stay behind at ${name(at)} as a rear guard.`, { point: at, fx: 'march', side: 'V' });
  return '';
}
export function rejoin(s, at) {
  const p = point(s, at), c = camp(s, p.front);
  if (p === c || !p.V.length || stranded(s, p)) return '';
  c.V.push(...p.V.splice(0));
  return '';
}
// RULES.counterRear: a lost position behind an attack still going on, held by a rear guard, can be counter-attacked.
export function rearGuarded(s, id) {
  if (!RULES.retakeBehind || !RULES.counterRear) return false;
  const p = point(s, id), t = target(s, p.front), pos = FRONTS[p.front].pos;
  return p.owner === 'V' && p.V.length > 0 && !!t && pos.indexOf(id) < pos.indexOf(t.id);
}
// Lost positions behind the attack on front f that the French could retake from next door (not the position under attack).
export function exposed(s, f) {
  const t = target(s, f);
  if (!t || !t.V.length || !RULES.retakeBehind) return [];
  const pos = FRONTS[f].pos;
  return pos.slice(0, pos.indexOf(t.id)).filter(id => point(s, id).owner === 'V'
    && neighbours(id).some(n => n !== t.id && point(s, n).owner === 'F' && point(s, n).F.length));
}
// A lost position back in French hands, with its Works (RULES.retakeWorks) and the track moved back.
function retaken(s, p, units) {
  const was = target(s, p.front), cut = was && was.V.length && behindAttack(s, p.id) ? was : null;
  stat(s, 'retakes');
  if (cut) stat(s, 'retakesBehind');
  if (RULES.retakeLock) (s.lock ||= {})[p.front] = s.turn + 1;
  const from = camp(s, p.front); // where the attackers stand now
  p.retakenTurn = s.turn;
  p.owner = 'F';
  p.works = RULES.retakeWorks === 'keep' ? (p.worksLost ?? 0) : Math.min(RULES.retakeWorks || 0, RULES.worksMax);
  delete p.lostHow;
  p.F.push(...units);
  const back = Math.round(worth(p.id) * RULES.retakeWorth * TRACK.fallOnce);
  s.track -= back;
  settle(s);
  // The road has changed: the attack goes back to the first position in order.
  if (s.aim) delete s.aim[p.front];
  if (!cut && from !== camp(s, p.front) && from.V.length) {
    if (from.owner === 'F' && direct(s, from.id)) (s.aim ||= {})[p.front] = from.id; // their own road: the attack stays
    else camp(s, p.front).V.push(...from.V.splice(0));
  }
  if (cut && RULES.strand) {
    s.cuts = (s.cuts || 0) + 1;
    if (s.split) delete s.split[p.front]; // a second attack is cut off with the first
    const n = FRONTS[p.front].pos.map(id => point(s, id)).filter(q => stranded(s, q)).reduce((m, q) => m + q.V.length, 0);
    stat(s, 'cutOffs'); stat(s, 'unitsCutOff', n);
    log(s, 'Plan', `The ${n} Viet Minh unit${n > 1 ? 's' : ''} attacking ${name(cut.id)} ${n > 1 ? 'are' : 'is'} cut off: stranded there, losing ${RULES.strand} health a turn until ${name(p.id)} is taken again.`, { point: cut.id, fx: 'capture', side: 'F', cutoff: n, stranded: cut.id, behind: p.id });
  } else if (cut) {
    s.cuts = (s.cuts || 0) + 1;
    const men = cut.V.splice(0), n = men.length;
    stat(s, 'cutOffs'); stat(s, 'unitsCutOff', n);
    p.V.push(...men);
    const dead = RULES.cutoff ? hurtEach(s, p, 'V', RULES.cutoff) : 0;
    log(s, 'Plan', `The ${n} Viet Minh unit${n > 1 ? 's' : ''} attacking ${name(cut.id)} ${n > 1 ? 'are' : 'is'} cut off: ${n > 1 ? 'they turn' : 'it turns'} back to fight for ${name(p.id)}${RULES.cutoff ? `, ${RULES.cutoff} damage each (${dead} destroyed)` : ''}.`, { point: p.id, fx: 'capture', side: 'F', cutoff: n });
  }
  return back;
}
// How many more positions the Viet Minh must take before Claudine opens: along the quickest gate (Huguette 1,
// Dominique 3 or Éliane 4), the French positions on that front up to the gate, plus 1 if the front is not open yet.
export function claudineSteps(s) {
  if (active(s, 'claudine') || !fHolds(s, 'claudine')) return 0;
  return Math.min(...CLAUDINE_GATES.map(g => {
    const f = frontOf(g), pos = FRONTS[f].pos;
    // Cheapest road to the gate: from the first position, or from any already held, one step per French position.
    const cost = Object.fromEntries(pos.map((id, i) => [id, point(s, id).owner === 'V' ? 0 : i === 0 ? 1 : 99]));
    for (let k = 1; k < pos.length; k++) for (const id of pos) {
      const step = point(s, id).owner === 'V' ? 0 : 1;
      for (const n of neighbours(id)) if (pos.includes(n) && (RULES.aimable || pos.indexOf(n) < pos.indexOf(id))) cost[id] = Math.min(cost[id], cost[n] + step);
    }
    return cost[g] + (active(s, f) || !cost[g] ? 0 : 1);
  }));
}
// How much longer the road to Claudine gets if the French win this lost position back.
export function delays(s, id) {
  const p = point(s, id);
  if (p.owner !== 'V') return 0;
  const before = claudineSteps(s);
  p.owner = 'F';
  const after = claudineSteps(s);
  p.owner = 'V';
  return Math.max(0, after - before);
}
// Which open fronts a retake of this lost position would close again (a neighbouring front, or Claudine).
export function seals(s, id) {
  const p = point(s, id);
  if (p.owner !== 'V') return [];
  const before = activeFronts(s).filter(f => f !== p.front);
  p.owner = 'F';
  const after = new Set(activeFronts(s));
  p.owner = 'V';
  return before.filter(f => !after.has(f));
}

// Counter-attacks (RULES.counter): French units move up from a neighbouring position to win back a lost position whose
// front the Viet Minh have taken whole and still guard. They leave in the Plan step and fight the guard in the Combat
// step, after the Viet Minh assaults: Attack (their Attack + RULES.counterBonus) against the guard's Defence (its Attack,
// no Works), with the guard's fire on them. If no guard is left, they retake the position; otherwise the survivors go back.
export function canCounter(s, from, index, to) {
  if (s.step !== 'plan' || s.over) return 'Units move only in the Plan step.';
  const a = point(s, from), b = point(s, to), u = a?.F[index];
  const rear = rearGuarded(s, to);
  if (!RULES.counter && !rear) return 'No counter-attacks in these rules.';
  if (!u) return 'No unit there.';
  if (pinned(s, from, to)) return pinned(s, from, to);
  if (u.moved === s.turn) return 'That unit has already moved this turn.';
  if (!neighbours(from).includes(to) || b.owner !== 'V' || CUT.includes(to)) return 'Counter-attack a lost position next to one you hold.';
  if (RULES.contestedHold !== false && underAttack(s, from)) return CONTESTED;
  // Joining Bigeard's night counter-attack: nothing else is asked.
  if (s.mods.counter[b.front]?.night && s.mods.counter[b.front].to === to) return '';
  if (!rear && target(s, b.front)) return 'The Viet Minh are still attacking that front.';
  if (!rear && !vUnits(s, b.front).length) return 'Nobody guards it: march in to retake it.';
  const plan = s.mods.counter[b.front];
  if (plan && plan.to !== to) return 'A counter-attack on that front is already going in elsewhere.';
  if (!plan && marchCost(s, from, to) > s.ammo) return `Needs ${marchCost(s, from, to)} Ammo.`;
  return '';
}
export function counter(s, from, index, to) {
  const error = canCounter(s, from, index, to);
  if (error) return error;
  const a = point(s, from), f = point(s, to).front;
  const [u] = a.F.splice(index, 1);
  u.moved = s.turn;
  // Test lever (owner, 2026-12-29 22:53): a unit that falls back out of a fight (from a position under attack) gets
  // RULES.fallBackHeal HP back, up to its full HP. 0 = off.
  if (RULES.fallBackHeal && fallBack(s, from, to) && underAttack(s, from) && u.hp < UNITS[u.type].hp) {
    const was = u.hp;
    u.hp = Math.min(UNITS[u.type].hp, u.hp + RULES.fallBackHeal);
    log(s, 'Plan', `${UNITS[u.type].name} pulls out of the fight at ${POINTS[from]?.name || from} and recovers ${u.hp - was} HP.`, { debug: true, heal: u.hp - was });
  }
  if (!a.F.length) s.mods.left[from] = 'moved up to counter-attack';
  let plan = s.mods.counter[f];
  if (!plan) { plan = s.mods.counter[f] = { to, units: [] }; s.ammo -= marchCost(s, from, to); stat(s, 'ammoMarch', marchCost(s, from, to)); }
  plan.units.push({ u, from });
  log(s, 'Plan', `${UNITS[u.type].name} move up from ${name(from)} to counter-attack ${name(to)}.`, { point: to, fx: 'march', side: 'F' });
  return '';
}
function counterFight(s, f) {
  const plan = s.mods.counter[f], p = point(s, plan.to);
  // A night counter-attack meets only what stayed on the position; if the attack has moved on, the paratroops walk in.
  const guard = plan.night || (p.V.length && p !== camp(s, f)) ? p.V : vUnits(s, f);
  if (p.owner !== 'V') { p.F.push(...plan.units.map(x => x.u)); delete s.mods.counter[f]; return; }
  const units = plan.units.map(x => x.u), before = { F: roster(units), V: roster(guard) };
  hits.length = 0;
  const A = strength(units) + RULES.counterBonus + (plan.bonus || 0), D = strength(guard), fire = guard.length * RULES.fire;
  const unitsV = guard.length, unitsF = units.length;
  let toV = 0, toF = 0;
  if (A > D) toV = A - D; else if (D > A) toF = D - A;
  hurt(s, guard, toV, 'V', p.id);
  hurt(s, units, toF + fire, 'F', p.id);
  const won = !guard.length && units.some(u => u.hp > 0), hitNow = hitText();
  stat(s, plan.bonus ? 'bigeardFights' : 'counterAttacks'); if (won) stat(s, plan.bonus ? 'bigeardWon' : 'counterWon');
  log(s, 'Combat', `Counter-attack on ${name(p.id)}: attackers ${before.F}; guard ${before.V}. Attack ${A} against Defence ${D}, and the guard's fire does ${fire}. Destroyed: ${unitsF - units.filter(u => u.hp > 0).length} French, ${unitsV - guard.length} Viet Minh.${hitNow ? ` Hit: ${hitNow}.` : ''}`, { point: p.id, fx: 'assault', side: 'F', counter: true });
  const alive = plan.units.filter(x => x.u.hp > 0);
  if (won && plan.bonus && RULES.bigeardRaid) {
    // Bigeard's raid (RULES.bigeardRaid): the position is won back, then everyone pulls out at once, so nobody is caught
    // there when the Viet Minh come back for it. It stays French but empty.
    const back = retaken(s, p, []);
    for (const x of alive) {
      const home = x.from && point(s, x.from).owner === 'F' ? point(s, x.from) : FRONTS.claudine.pos.map(id => point(s, id)).find(q => q.owner === 'F');
      if (home) home.F.push(x.u);
    }
    log(s, 'Combat', `The French win back ${name(p.id)} and pull out at once, leaving it empty: the track moves ${back} back.`, { point: p.id, fx: 'capture', side: 'F', retake: 'raid' });
  } else if (won) {
    let back = retaken(s, p, alive.map(x => x.u));
    // Taken back before the Viet Minh dig in: the track is as if it never fell.
    if (plan.night && p.gain > back) { s.track -= p.gain - back; back = p.gain; }
    log(s, 'Combat', `The French win back ${name(p.id)}: the track moves ${back} back.`, { point: p.id, fx: 'capture', side: 'F', retake: 'counter' });
  } else for (const x of alive) {
    const home = x.from && point(s, x.from).owner === 'F' ? point(s, x.from) : FRONTS.claudine.pos.map(id => point(s, id)).find(q => q.owner === 'F');
    if (home) home.F.push(x.u);
  }
  delete s.mods.counter[f];
}

// Viet Minh marches: from one front to a neighbouring open front, 1 supply, once a turn per unit.
export function canMarchV(s, f, index, to) {
  if (s.step !== 'plan' || s.over) return 'Units move only in the Plan step.';
  const u = vUnits(s, f)[index];
  if (!u) return 'No unit there.';
  if (u.moved === s.turn) return 'That unit has already moved this turn.';
  if (!FRONT_LINKS[f].includes(to)) return 'Units march only to a neighbouring front.';
  if (!active(s, to)) return 'That front is not open yet.';
  if (vUnits(s, to).length + staged(s, to).length >= RULES.roomV) return `A front holds ${RULES.roomV} Viet Minh units.`;
  if (vUnits(s, to).length >= RULES.roomV) return `A front holds ${RULES.roomV} Viet Minh units.`;
  if (s.supply < RULES.marchV) return `Needs ${RULES.marchV} supply.`;
  return '';
}
export function marchV(s, f, index, to) {
  const error = canMarchV(s, f, index, to);
  if (error) return error;
  const [u] = vUnits(s, f).splice(index, 1);
  u.moved = s.turn;
  s.supply -= RULES.marchV;
  vUnits(s, to).push(u);
  log(s, 'Plan', `${UNITS[u.type].name} march from ${FRONTS[f].name} to ${FRONTS[to].name}.`, { point: camp(s, to).id, fx: 'march', side: 'V' });
  return '';
}

// Viet Minh reinforcements from the hills, without a card.
// A unit that reaches a front only through RULES.arriveOpen costs RULES.arriveDeep more supply (or card cost).
export const deep = (s, f) => !(['outer', 'cut'].includes(FRONTS[f].line) || vHolds(s, f));
export const recruitCost = (s, f, type) => RULES.recruit[type] + (deep(s, f) ? RULES.arriveDeep : 0);
export function canRecruit(s, f, type) {
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!active(s, f)) return 'That front is not open yet.';
  if (!canArrive(s, f)) return RULES.staging && !campFor(s, f) ? 'No staging area leads here: march units in from next door.' : 'New units reach only the outer line, Isabelle, or a front where you hold a position.';
  if (vUnits(s, f).length + staged(s, f).length >= RULES.roomV) return `A front holds ${RULES.roomV} Viet Minh units.`;
  if (s.supply < recruitCost(s, f, type)) return `Needs ${recruitCost(s, f, type)} supply.`;
  return '';
}
export function recruit(s, f, type) {
  const error = canRecruit(s, f, type);
  if (error) return error;
  const cost = recruitCost(s, f, type);
  if (deep(s, f)) stat(s, 'deepArrivals');
  s.supply -= cost;
  const at = RULES.staging ? campFor(s, f) : null;
  if (at) s.camps[at].push(Object.assign(newUnit(s, type), { to: f })); else vUnits(s, f).push(newUnit(s, type));
  log(s, 'Plan', at ? `${UNITS[type].name} come down from the hills to the ${CAMPS[at].name} (${cost} supply).` : `${UNITS[type].name} come down from the hills to ${FRONTS[f].name} (${cost} supply).`, { point: at ? 'camp:' + at : camp(s, f).id, fx: 'march', side: 'V' });
  return '';
}

// Isabelle's guns: the southern strongpoint's artillery fires in support of the main camp. While the French hold Isabelle 1
// with a unit in it, once a turn in the Plan step, free: damage to the attackers at one open front (not Isabelle's own).
export const gunsReady = s => !!RULES.isabelleGuns && point(s, 'isabelle').owner === 'F' && point(s, 'isabelle').F.length > 0 && !s.mods.guns;
export function canGuns(s, f) {
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!RULES.isabelleGuns) return 'Not in these rules.';
  if (point(s, 'isabelle').owner !== 'F' || !point(s, 'isabelle').F.length) return "Isabelle's guns need Isabelle 1 held, with a unit in it.";
  if (s.mods.guns) return "Isabelle's guns have already fired this turn.";
  if (f === 'isabelle') return "Isabelle's guns fire in support of the main camp, not at Isabelle's own attackers.";
  if (!vUnits(s, f).length || !target(s, f)) return 'No Viet Minh units to fire at there.';
  return '';
}
export function guns(s, f) {
  const error = canGuns(s, f);
  if (error) return error;
  s.mods.guns = true;
  hits.length = 0;
  hurt(s, vUnits(s, f), RULES.isabelleGuns, 'V', camp(s, f).id);
  const h = hitText();
  log(s, 'Plan', `Isabelle's guns fire on ${FRONTS[f].name}: ${RULES.isabelleGuns} damage to the attackers, front unit first.${h ? ` Hit: ${h}.` : ''}`, { point: camp(s, f).id, fx: 'shell', side: 'F', guns: true });
  return '';
}

// What digging in costs here (owner, 2026-12-30 11:26: test digging that is free only where no attack is coming): a
// position facing an Assault card this turn costs RULES.digCost, any other RULES.digCostQuiet (default: the same).
export const attackComing = (s, id) => marked(s).some(f => target(s, f)?.id === id || splitPos(s, f)?.id === id);
export const digCostAt = (s, id) => attackComing(s, id) ? RULES.digCost : RULES.digCostQuiet ?? RULES.digCost;
export function canDig(s, id) {
  const p = point(s, id);
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (p.owner !== 'F') return 'Not your position.';
  if (s.mods.dug[id]) return 'Already dug in here this turn.';
  if (p.noDig === s.turn) return 'Still recovering from the sortie: no digging here this turn.';
  if (p.works >= RULES.worksMax) return `Works are at most ${RULES.worksMax}.`;
  if (s.ammo < digCostAt(s, id)) return `Needs ${digCostAt(s, id)} Ammo.`;
  return '';
}
export const digGainAt = p => Math.min(RULES.worksMax - p.works, p.works === 0 && RULES.digRestore ? RULES.digRestore : RULES.digGain || 1);
export function dig(s, id) {
  const error = canDig(s, id);
  if (error) return error;
  const p = point(s, id);
  stat(s, 'ammoDig', digCostAt(s, id)); stat(s, 'digs');
  s.ammo -= digCostAt(s, id);
  p.works = Math.min(RULES.worksMax, p.works + digGainAt(p));
  s.mods.dug[id] = true;
  p.saped = false; // digging fills the sap: no Tunnel mine here
  log(s, 'Plan', `The French dig in at ${name(id)}: Works ${p.works}.`, { point: id, fx: 'dig', side: 'F' });
  return '';
}

export const sapPrice = s => RULES.sapCost + (RULES.sapStep || 0) * Object.keys(s.mods.sapped).length;
export function canSap(s, f) {
  const t = target(s, f);
  if (s.step !== 'plan' || s.over) return 'Only in the Plan step.';
  if (!t || !active(s, f)) return 'That front is not open.';
  if (!vUnits(s, f).length) return 'You need units there to dig.';
  if (s.mods.sapped[f]) return 'Already sapped here this turn.';
  if (t.works <= 0) return 'No Works left to dig under.';
  if (s.supply < sapPrice(s)) return `Needs ${sapPrice(s)} supply.`;
  return '';
}
export function sap(s, f) {
  const error = canSap(s, f);
  if (error) return error;
  const t = target(s, f);
  s.supply -= sapPrice(s);
  if (RULES.sapLate) (s.mods.pend ||= {})[t.id] = 1; else t.works -= 1;
  s.mods.sapped[f] = true;
  t.saped = true;
  log(s, 'Plan', `The Viet Minh push a sap towards ${name(t.id)}: ${RULES.sapLate ? `Works ${t.works} now, 1 less at the fight` : `Works ${t.works}`}.`, { point: t.id, fx: 'dig', side: 'V' });
  return '';
}

// ---------- step 4: commit (secret) ----------
// A card costs its value: a 0 Assault card (a feint) is free. French Reserve cards are 1 to 3, or the Mobile reserve.
const cardCost = v => (v === 'mobile' ? RULES.mobileCost : v === 0 ? RULES.feintCost || 0 : v); // RULES.feintCost: a feint's supply (test lever)
export function canAssault(s, f, v) {
  if (s.commit.done.V) return 'The Viet Minh have already committed.';
  if (!active(s, f)) return 'That front is not open.';
  if (!vUnits(s, f).length) return 'You have no units at that front.';
  if (s.mods.noAssault?.[f]) return 'Digging zig-zags there: no Assault card this turn.';
  if (!(v >= 0 && v <= RULES.cardMax)) return 'Assault cards are 0 to 3.';
  const old = s.commit.assault[f];
  if (old === undefined && Object.keys(s.commit.assault).length >= RULES.assaultMax) return `At most ${RULES.assaultMax} Assault cards.`;
  // At most RULES.feintMax feints (0 cards) a turn (owner, 2026-12-28 23:03).
  if (v === 0 && old !== 0 && Object.values(s.commit.assault).filter(x => x === 0).length >= (RULES.feintMax ?? 99)) return `At most ${RULES.feintMax} feints a turn.`;
  if (cardCost(v) > s.supply + (old === undefined ? 0 : cardCost(old))) return `Needs ${cardCost(v)} supply.`;
  return '';
}
export function setAssault(s, f, v) {
  const old = s.commit.assault[f];
  if (v === null) {
    if (old === undefined) return '';
    s.supply += cardCost(old);
    delete s.commit.assault[f];
    if (s.commit.effort === f) s.commit.effort = null;
    return '';
  }
  const error = canAssault(s, f, v);
  if (error) return error;
  if (old !== undefined) s.supply += cardCost(old);
  s.supply -= cardCost(v);
  s.commit.assault[f] = v;
  return '';
}
export function setEffort(s, f) {
  if (s.commit.done.V) return 'Already committed.';
  if (s.commit.assault[f] === undefined) return 'The main assault needs an Assault card on that front.';
  s.commit.effort = f;
  return '';
}
export function setOrder(s, side, key) {
  if (s.commit.done[side]) return 'Already committed.';
  if (!ORDERS[side][key]) return 'No such order.';
  s.commit.order[side] = key;
  return '';
}
export function canReserve(s, f, v) {
  if (s.commit.done.F) return 'The French have already committed.';
  if (!active(s, f)) return 'That front is not under threat.';
  if (f === 'isabelle') return 'Isabelle is cut off: no Reserve can reach it.';
  const old = s.commit.reserve[f];
  if (old === undefined && Object.keys(s.commit.reserve).length >= reserveMax(s)) return `At most ${reserveMax(s)} Reserve cards.`;
  if (v === 'mobile') {
    if (f === 'claudine') return 'The Mobile reserve is already at Claudine.';
    if (!mobileUnit(s)) return 'No unit at Claudine to send.';
    if (Object.entries(s.commit.reserve).some(([k, x]) => x === 'mobile' && k !== f)) return 'Only one Mobile reserve.';
  } else if (!(v >= 1 && v <= RULES.cardMax)) return 'Reserve cards are 1 to 3.';
  if (cardCost(v) > s.ammo + (old === undefined ? 0 : cardCost(old))) return `Needs ${cardCost(v)} Ammo.`;
  return '';
}
export function setReserve(s, f, v) {
  const old = s.commit.reserve[f];
  if (v === null) {
    if (old !== undefined) { s.ammo += cardCost(old); delete s.commit.reserve[f]; }
    return '';
  }
  const error = canReserve(s, f, v);
  if (error) return error;
  if (old !== undefined) s.ammo += cardCost(old);
  s.ammo -= cardCost(v); stat(s, 'ammoReserve', cardCost(v));
  s.commit.reserve[f] = v;
  return '';
}
// What still has to be chosen before this side can commit.
export function missing(s, side) {
  if (side === 'V') return Object.keys(s.commit.assault).length && !s.commit.effort ? 'Pick the main assault.' : '';
  return '';
}
export function commit(s, side) {
  const error = missing(s, side);
  if (error) return error;
  if (side === 'V' && s.commit.effort && !s.commit.order.V) s.commit.order.V = 'bombard';
  if (side === 'F' && s.commit.effort && !s.commit.order.F) s.commit.order.F = 'cover';
  s.commit.done[side] = true;
  if (side === 'V') {
    const n = Object.keys(s.commit.assault).length;
    log(s, 'Commit', n ? `The Viet Minh commit: Assault cards on ${marked(s).map(f => FRONTS[f].name).join(', ')}. Main assault: ${FRONTS[s.commit.effort].name}.` : 'The Viet Minh hold back this turn: no Assault cards.', { side: 'V', point: s.commit.effort ? target(s, s.commit.effort).id : null });
  } else log(s, 'Commit', `The French commit ${Object.keys(s.commit.reserve).length} Reserve card${Object.keys(s.commit.reserve).length === 1 ? '' : 's'}.`, { side: 'F' });
  return '';
}

// ---------- steps 5 to 7: reveal, combat, end ----------
export function resolve(s) {
  // Saps pushed this turn bite now, after the French have had the chance to dig.
  for (const id of Object.keys(s.mods.pend || {})) point(s, id).works = Math.max(0, point(s, id).works - 1);
  s.mods.pend = {};
  s.step = 'combat';
  const c = s.commit, main = c.effort;
  if (main) log(s, 'Reveal', `Reveal. Main assault at ${FRONTS[main].name}: ${ORDERS.V[c.order.V].name} against ${ORDERS.F[c.order.F].name}${s.mods.boost.V ? ` (Viet Minh boost: ${ORDERS.V[s.mods.boost.V].name})` : ''}${s.mods.boost.F ? ` (French boost: ${ORDERS.F[s.mods.boost.F].name})` : ''}.`, { point: target(s, main).id, fx: 'warn' });
  for (const [f, id] of Object.entries(s.mods.give || {})) giveGround(s, f, id);
  // Every card turned over, for the record.
  const shown = Object.entries(c.assault).map(([f, v]) => `${FRONTS[f].name} ${v}`);
  const held = Object.entries(c.reserve).map(([f, v]) => `${FRONTS[f].name} ${v === 'mobile' ? 'Mobile reserve' : v}`);
  log(s, 'Reveal', `Cards turned over. Viet Minh Assault: ${shown.join(', ') || 'none'}${s.mods.dummy.length ? ` (dummy at ${s.mods.dummy.map(f => FRONTS[f].name).join(', ')})` : ''}. French Reserve: ${held.join(', ') || 'none'}.`, { debug: true, assault: c.assault, reserve: c.reserve, dummy: s.mods.dummy });
  if (main) s.orders.push({ turn: s.turn, front: main, v: c.order.V, f: c.order.F, boost: { ...s.mods.boost } });
  for (const f of FRONT_IDS) {
    const t = target(s, f);
    // The cards turn over one front at a time, each just before its fight, so playback shows them point by point.
    if (c.assault[f] !== undefined || c.reserve[f] !== undefined || s.mods.dummy.includes(f)) {
      const a = c.assault[f], r = c.reserve[f], dummy = s.mods.dummy.includes(f);
      const aText = a === undefined ? (dummy ? 'a dummy card, no real assault' : 'no Assault card') : a === 0 ? 'a FEINT (Assault card 0)' : `a REAL assault (Assault card ${a})`;
      const rText = r === undefined ? 'no French Reserve card' : r === 'mobile' ? 'the French Mobile reserve' : `French Reserve ${r}`;
      const idle = !t || !t.V.length ? ' Nobody attacks here, so the Reserve card is spent for nothing.' : '';
      log(s, 'Reveal', `${FRONTS[f].name} front: Viet Minh ${aText} against ${rText}.${main === f ? ' This is the main assault.' : ''}${idle}`, { point: t?.id, reveal: { front: f, assault: a, reserve: r, dummy, main: main === f } });
    }
    if (!t || !t.V.length) continue;
    // A feint (Assault card 0) brings no fight at all (owner, 2026-12-29 23:04; RULES.feintFight false): no Attack, no
    // Defence, no damage either way, no defensive fire, no main-assault orders. It only draws the French Reserve card.
    if (c.assault[f] === 0 && !RULES.feintFight) {
      // RULES.feintFire (test lever, 0 = off): the defenders fire on the show at the wire, that much per defender.
      const shot = RULES.feintFire && !(RULES.sapNoFire && t.works === 0) ? hurt(s, t.V, Math.min(RULES.feintFireMax ?? 99, t.F.length * RULES.feintFire), 'V', t.id) : 0;
      // Sap under cover (owner, 2027-01-01 10:46): behind the feint the sappers dig, Works −1. A French Reserve card on
      // the front catches them instead: no digging, and damage to them.
      const met = c.reserve[f] !== undefined;
      const caught = met && RULES.feintCatch ? hurt(s, t.V, RULES.feintCatch, 'V', t.id) : 0;
      const sapped = !met && t.V.length ? Math.min(RULES.feintSap || 0, t.works) : 0;
      t.works -= sapped;
      if (sapped) t.saped = true;
      const what = met ? ` The French Reserve catches the sappers${caught ? `: ${caught} damage` : ''}, and the digging stops.` : sapped ? ` Behind it the sappers dig in: Works down to ${t.works}.` : '';
      log(s, 'Combat', `${FRONTS[f].name}: the feint at ${name(t.id)} was a bluff. The Viet Minh make a show at the wire and pull back: no fight.${shot ? ` Defensive fire catches them: ${shot} damage.` : ''}${what}`, { point: t.id, fx: 'warn', side: met ? 'F' : 'V' });
      stat(s, 'feints'); if (sapped) stat(s, 'feintSaps'); if (met) stat(s, 'feintCaught');
    } else if (c.assault[f] !== undefined && t.F.length + (c.reserve[f] === 'mobile' ? 1 : 0)) fight(s, f);
    if (!t.F.length && t.V.length) blowMine(s, t);
    // Lit dugouts on an empty position: only a real assault goes in and finds them out.
    const empty = !t.F.length && t.V.length ? (s.fakes || []).find(x => x.lit && x.pos === t.id) : null;
    if (empty && !(c.assault[f] > 0)) { log(s, 'Combat', `${FRONTS[f].name}: the Viet Minh see a garrison at ${name(t.id)} and do not walk in.`, { point: t.id, fooled: 'V' }); stat(s, 'decoyStalls'); continue; }
    if (empty) { s.fakes = s.fakes.filter(x => x !== empty); (s.learnV ||= { fakes: 0 }).fakes += 1; if (s.learnF?.decoy) s.learnF.decoy.found++; stat(s, 'decoysFound'); log(s, 'Combat', `The assault on ${name(t.id)} finds only lit, empty dugouts.`, { point: t.id, fooled: 'V' }); }
    if (!t.F.length && t.V.length) fall(s, t, s.fought[t.id] ? 'force' : s.mods.left[t.id] ? 'abandoned' : 'empty');
  }
  for (const f of FRONT_IDS) { const q = splitPos(s, f); if (q && c.assault[f] > 0) splitFight(s, f, q); }
  for (const f of Object.keys(s.mods.counter)) counterFight(s, f);
  // A reserve committed where no assault came is spent all the same.
  end(s);
}

// Where a garrison giving ground goes: a neighbouring French position with room for all of it, nearer Claudine first,
// one not under attack first.
export function giveTo(s, id) {
  const p = point(s, id);
  return neighbours(id).map(n => point(s, n)).filter(q => q.owner === 'F' && q.id !== id && q.F.length + p.F.length <= RULES.roomF && CUT.includes(q.id) === CUT.includes(id) && !pinned(s, id, q.id))
    .sort((a, b) => underAttack(s, a.id) - underAttack(s, b.id) || DIST[a.id] - DIST[b.id] || a.F.length - b.F.length)[0] || null;
}
function giveGround(s, f, id) {
  const t = point(s, id), to = t.owner === 'F' && t.F.length && vUnits(s, f).length ? giveTo(s, id) : null;
  if (!to) return;
  if (!s.commit.assault[f]) { log(s, 'Combat', `${FRONTS[f].name}: no real attack comes, so the garrison of ${name(id)} stays where it is.`, { point: id, side: 'F' }); return; }
  const n = t.F.length;
  to.F.push(...t.F.splice(0));
  hits.length = 0;
  const dead = hurtEach(s, t, 'V', RULES.giveDmg, Infinity);
  stat(s, 'gaveGround'); stat(s, 'gaveKills', dead);
  delete s.commit.assault[f];
  s.fought[id] = true;
  log(s, 'Combat', `${FRONTS[f].name}: the garrison of ${name(id)} gives ground, ${n} unit${n === 1 ? '' : 's'} fall back to ${name(to.id)}. The attackers take ${RULES.giveDmg} damage each walking in: ${dead} destroyed.`, { point: id, fx: 'fire', side: 'F', n: dead || undefined });
  t.freeBack = s.turn + 1;
  s.mods.left[id] = 'gave ground';
  fall(s, t, 'abandoned');
}

function fight(s, f) {
  const c = s.commit, t = target(s, f), isMain = c.effort === f;
  // A dummy garrison is found out when attacked; it soaks up to RULES.decoyHp damage before the real defenders (owner,
  // 2026-12-28 23:04), but adds no Defence and no defensive fire.
  blowMine(s, t);
  if (!t.V.length) return;
  const fake = fakeOn(s, t.id), lit = !!fake?.lit;
  if (fake) {
    s.fakes = s.fakes.filter(x => x !== fake);
    (s.learnV ||= { fakes: 0 }).fakes += 1;
    if (s.learnF?.decoy) s.learnF.decoy.found++;
    stat(s, 'decoysFound');
  }
  const card = c.assault[f], res = c.reserve[f];
  const r = { front: f, pos: t.id, main: isMain, card, reserve: res, works: t.works, a: [], d: [] };
  // The Mobile reserve: a unit from Claudine fights here and goes back afterwards.
  let mobile = null;
  if (res === 'mobile') {
    const m = mobileUnit(s);
    if (m) { m.p.F.splice(m.p.F.indexOf(m.u), 1); t.F.push(m.u); mobile = m; r.mobile = UNITS[m.u.type].name; }
  }
  // Who stands here as the fight starts (Mobile reserve included), before any damage.
  hits.length = 0;
  r.before = { V: roster(t.V), F: roster(t.F) };
  const unitsF = t.F.length, unitsV = t.V.length; // before any damage, the even exchange included
  let order = null;
  if (isMain) {
    order = { ...RESULT[c.order.V][c.order.F] };
    r.orders = { V: c.order.V, F: c.order.F };
    if (order.even) { hurt(s, t.V, 1, 'V', t.id); hurt(s, t.F, 1, 'F', t.id); r.even = true; }
  }
  // The Mobile reserve unit fights but adds no defensive fire (owner, 2026-12-28 22:02; RULES.mobileFire).
  const defenders = t.F.length - (mobile && !RULES.mobileFire ? 1 : 0);
  const attackers = t.V.map(u => u.type), defendersAt = t.F.map(u => u.type); // for the playback
  const A = strength(t.V), D = strength(t.F);
  // Wasted assault (owner, 2026-12-31 10:08): a dummy that was already there when they planned makes the Assault card count
  // for nothing. RULES.decoyWaste 'prior': laid on an earlier turn (the French see the cards before they play, so one laid
  // this turn would cancel a card with no chance to avoid it); 'always': any dummy.
  const wasted = fake && !fake.mine && card > 0 && (RULES.decoyWaste === 'always' || (RULES.decoyWaste === 'prior' && fake.from < s.turn)) ? card : 0;
  if (wasted) { r.wasted = wasted; stat(s, 'decoyWasted', wasted); }
  r.a.push(['Units', A], ['Assault card', card - wasted]);
  r.d.push(['Units', D], ['Works', t.works]);
  if (typeof res === 'number') r.d.push(['Reserve card', res]);
  if (s.mods.atk[f]) r.a.push(['Political commissars', s.mods.atk[f]]);
  if (s.mods.def[f]) r.d.push(['Hold at all costs', s.mods.def[f]]);
  if (isMain) {
    if (order.a) r.a.push([`${ORDERS.V[c.order.V].name} beats ${ORDERS.F[c.order.F].name}`, order.a]);
    if (order.d) r.d.push([`${ORDERS.F[c.order.F].name} beats ${ORDERS.V[c.order.V].name}`, order.d]);
    if (s.mods.boost.V === c.order.V) r.a.push(['Order boost', RULES.boost]);
    if (s.mods.boost.F === c.order.F) r.d.push(['Order boost', RULES.boost]);
  }
  const atk = r.a.reduce((n, x) => n + x[1], 0), def = r.d.reduce((n, x) => n + x[1], 0);
  r.atk = atk; r.def = def;
  let toF = 0, toV = 0;
  if (atk > def) toF = atk - def;
  else if (def > atk) toV = def - atk;
  // Reserve cards (owner, 2027-01-01 14:11). A Reserve that holds the assault: the attackers take 1 more. An assaulted
  // position with no Reserve that falls short: the defenders take 1 more (not Isabelle, which can have none). An attack
  // that beats the defence by RULES.crushAt or more: 1 more again.
  const extra = [];
  if (res !== undefined && def >= atk && RULES.reserveHold) { toV += RULES.reserveHold; extra.push(`The Reserve holds: the attackers take ${RULES.reserveHold} more`); stat(s, 'reserveHeld'); }
  if (res === undefined && atk > def && f !== 'isabelle' && RULES.noReserveHit) { toF += RULES.noReserveHit; extra.push(`No Reserve behind them: the defenders take ${RULES.noReserveHit} more`); stat(s, 'noReserveHits'); }
  if (RULES.crushAt && atk - def >= RULES.crushAt) { toF += RULES.crushHit; extra.push(`Overrun (won by ${atk - def}): the defenders take ${RULES.crushHit} more`); stat(s, 'overruns'); }
  r.extra = extra;
  // Defensive fire (RULES.fireOnFeint false: none against a 0 Assault card).
  // No fire from a position that dug this turn; wire hurts the attackers whatever the sums.
  const digging = RULES.digBusy && s.mods.dug[t.id];
  // RULES.digFireLoss: how many defenders the digging keeps from firing (a number under 1 is a share, rounded up).
  const lossSet = RULES.digFireLoss ?? 99, busy = Math.min(defenders, lossSet < 1 ? Math.ceil(defenders * lossSet) : lossSet);
  const traps = (s.mods.wireAt?.[f] ? RULES.wireHurt || 0 : 0);
  const fire = ((RULES.fireOnFeint === false && card === 0) || (RULES.sapNoFire && r.works === 0) || lit ? 0 : (defenders - (digging ? busy : 0)) * RULES.fire) + traps;
  r.traps = traps; r.digging = !!digging;
  // What the sums say (r.lossF, r.lossV) and what was actually done: damage stops when no units are left to take it.
  r.lossF = toF; r.lossV = toV; r.fire = fire;
  const soak = fake ? Math.min(toF, RULES.decoyHp ?? 0) : 0;
  if (fake) { r.soak = soak; stat(s, 'decoySoak', soak); log(s, 'Combat', `The dummy garrison at ${name(t.id)} is found out: one unit fewer than the Viet Minh thought.${soak ? ` It soaks up ${soak} damage before the defenders.` : ''}${wasted ? ` The Assault card (+${wasted}) went on an empty trench and counts for nothing.` : ''}`, { point: t.id, fooled: 'V', decoy: 'decoy', soak }); }
  r.toF = hurt(s, t.F, toF - soak, 'F', t.id);
  // Political commissars: an attack that fails is pressed too long.
  if (s.mods.atk[f] && def > atk) { const dead = hurtEach(s, t, 'V', 1, Infinity); log(s, 'Combat', `The commissars drive the failed attack on ${name(t.id)} on: 1 more damage to each attacker${dead ? `, ${dead} destroyed` : ''}.`, { point: t.id, fx: 'hit', side: 'V' }); }
  // The sums' damage and the defensive fire are applied one after the other (the same result as one blow), so the playback
  // can show the fire as its own step.
  r.toV = hurt(s, t.V, toV, 'V', t.id);
  const fireFrom = hits.length;
  r.toV += hurt(s, t.V, fire, 'V', t.id);
  for (let i = fireFrom; i < hits.length; i++) hits[i].fire = true;
  r.deadF = unitsF - t.F.length; r.deadV = unitsV - t.V.length;
  // Beaten badly enough, the survivors fall back to an inner position next door (the Mobile reserve goes home as usual).
  if (RULES.rout && atk - def >= RULES.rout && t.front !== 'claudine') {
    const back = neighbours(t.id).map(id => point(s, id)).filter(q => q.owner === 'F' && q.id !== t.id && FRONTS[q.front].line !== 'outer' && q.F.length < RULES.roomF).sort((a, b) => a.F.length - b.F.length);
    for (const q of back) {
      let moved = 0;
      for (let i = 0; i < t.F.length && q.F.length < RULES.roomF;) {
        if (t.F[i] === mobile?.u) { i++; continue; }
        q.F.push(...t.F.splice(i, 1)); moved++;
      }
      if (moved) { r.routed = (r.routed || 0) + moved; log(s, 'Combat', `Beaten by ${atk - def} at ${name(t.id)}, ${moved} French unit${moved === 1 ? '' : 's'} fall back to ${name(q.id)}.`, { point: q.id, side: 'F' }); }
    }
    if (r.routed) stat(s, 'routs');
  }
  if (isMain && order.works) t.works = Math.max(0, t.works - order.works);
  s.fought[t.id] = true;
  const hitList = hits.map(h => ({ ...h })); // for the playback: who took what, in order
  const hurtNow = hitText();
  r.hits = hurtNow;
  log(s, 'Combat', `${FRONTS[f].name}${isMain ? ' (main assault)' : ''}${card === 0 ? ' — a FEINT (Assault card 0)' : ` — a REAL assault (Assault card ${card})`}: attackers ${r.before.V}; defenders ${r.before.F}. Attack ${atk} against Defence ${def}. ${toF ? `Attack wins by ${atk - def}: the defenders take ${atk - def}` : def > atk ? `Defence wins by ${def - atk}: the attackers take ${def - atk}` : 'Equal sums: no damage from the fight'}, and defensive fire does ${fire} to the attackers.${extra.map(x => ` ${x}.`).join('')} Destroyed: ${r.deadF} French, ${r.deadV} Viet Minh.${hurtNow ? ` Hit: ${hurtNow}.` : ''}`, { point: t.id, fx: 'assault', side: 'V', n: r.toF || undefined, unit: r.toF ? 'French HP' : undefined,
    fight: { atk, def, main: isMain, card, reserve: res, V: attackers, F: defendersAt, toF: r.toF, toV: r.toV, fire, deadF: r.deadF, deadV: r.deadV, a: r.a, d: r.d, hits: hitList } });
  if (mobile && mobile.u.hp > 0) {
    t.F.splice(t.F.indexOf(mobile.u), 1);
    const home = mobile.p.owner === 'F' ? mobile.p : FRONTS.claudine.pos.map(id => point(s, id)).find(p => p.owner === 'F');
    (home || t).F.push(mobile.u);
  }
  // The position falls when no defenders are left and attackers are there to take it, or when the Attack won even if
  // defensive fire killed the last attackers (owner, 2026-12-28): the winners' follow-up troops take the empty ground.
  r.fell = !t.F.length && (t.V.length > 0 || atk > def);
  if (r.fell && !t.V.length) fall(s, t, 'force');
  s.fights.push(r);
}

// The second attack of a split front: units against units and Works, defensive fire as usual, no cards and no order.
function splitFight(s, f, q) {
  blowMine(s, q);
  if (!q.V.length) return;
  if (q.F.length) {
    hits.length = 0;
    const before = { V: roster(q.V), F: roster(q.F) }, unitsF = q.F.length, unitsV = q.V.length, works = q.works;
    const attackers = q.V.map(u => u.type), defenders = q.F.map(u => u.type);
    const atk = strength(q.V), def = strength(q.F) + works, toF = Math.max(0, atk - def), toV = Math.max(0, def - atk);
    const busy = RULES.digBusy && s.mods.dug[q.id] ? Math.min(q.F.length, RULES.digFireLoss ?? 99) : 0;
    const fire = RULES.sapNoFire && works === 0 ? 0 : (q.F.length - busy) * RULES.fire;
    const r = { front: f, pos: q.id, main: false, split: true, card: s.commit.assault[f], works, a: [['Units', atk]], d: [['Units', def - works], ['Works', works]], before, atk, def, lossF: toF, lossV: toV, fire, extra: [] };
    r.toF = hurt(s, q.F, toF, 'F', q.id);
    r.toV = hurt(s, q.V, toV, 'V', q.id);
    const from = hits.length;
    r.toV += hurt(s, q.V, fire, 'V', q.id);
    for (let i = from; i < hits.length; i++) hits[i].fire = true;
    r.deadF = unitsF - q.F.length; r.deadV = unitsV - q.V.length;
    const hitList = hits.map(h => ({ ...h }));
    r.hits = hitText();
    s.fought[q.id] = true;
    stat(s, 'splitFights');
    log(s, 'Combat', `${FRONTS[f].name}, second attack at ${name(q.id)}: attackers ${before.V}; defenders ${before.F}. Attack ${atk} against Defence ${def}, and defensive fire does ${fire}. Destroyed: ${r.deadF} French, ${r.deadV} Viet Minh.${r.hits ? ` Hit: ${r.hits}.` : ''}`, { point: q.id, fx: 'assault', side: 'V',
      fight: { atk, def, main: false, card: r.card, V: attackers, F: defenders, toF: r.toF, toV: r.toV, fire, deadF: r.deadF, deadV: r.deadV, a: r.a, d: r.d, hits: hitList } });
    r.fell = !q.F.length && (q.V.length > 0 || atk > def);
    s.fights.push(r);
    if (r.fell) { fall(s, q, 'force'); stat(s, 'splitFalls'); }
  } else { fall(s, q, 'empty'); stat(s, 'splitFalls'); }
}

// How a position changed hands: 'force' (taken in a fight), 'abandoned' (the French left it this turn and the Viet Minh walked in),
// or 'empty' (no defenders were left from earlier: shelling, or a fight on another turn).
const gainOf = (id, how) => Math.round(worth(id) * TRACK.fallOnce * (how === 'abandoned' ? RULES.abandonWorth : 1));
function fall(s, p, how = 'force') {
  p.owner = 'V';
  for (const [id, c] of Object.entries(CAMPS)) if (c.opens?.includes(p.front) && !s.campsOpen[id]) {
    s.campsOpen[id] = true;
    log(s, 'Plan', `The ${c.name} opens: new units for ${c.fronts.map(f => FRONTS[f].name).join(', ')} gather there from now on.`, { point: 'camp:' + id, side: 'V' });
  }
  p.worksLost = p.works;
  p.lostTurn = s.turn;
  p.gain = p.id === 'claudine' ? 0 : gainOf(p.id, how); // what a night counter-attack takes back
  stat(s, `falls_${how}`);
  p.lostHow = how;
  s.lostNow.push(p.id);
  s.lostHow = { ...(s.lostHow || {}), [p.id]: how };
  const f = p.front, next = camp(s, f);
  if (next !== p) { next.V.push(...p.V); p.V = []; }
  if (s.split && (s.split[f] === p.id || s.split[f] === next.id)) delete s.split[f];
  if (p.id === 'claudine') { s.over = { winner: 'V', how: 'claudine', turn: s.turn }; }
  // A position the French gave up of their own accord can be set to count for less (RULES.abandonWorth, a share).
  else s.track += gainOf(p.id, how);
  const why = { force: 'taken by assault', shelled: 'its last defenders shelled out, and the attackers at the wire went straight in', abandoned: `abandoned: the French ${s.mods.left[p.id]} this turn, and the Viet Minh walked in`, empty: 'found empty: no defenders were left, and the Viet Minh walked in' }[how];
  log(s, 'Combat', `${name(p.id)} falls to the Viet Minh, ${why}${p.id === 'claudine' || !gainOf(p.id, how) ? '' : `: the track moves ${gainOf(p.id, how)} towards them`}.`, { point: p.id, fx: 'capture', side: 'V', how });
  settle(s);
}

// Fronts the Viet Minh have taken all of but left without a unit, where the French hold a position next door:
// one position named for each front.
// RULES.contestBy: 'near' (French units next door are enough) or 'unit' (a French unit next door spends its turn
// contesting it: canContest/contest below, RULES.contestCost Ammo).
export function contested(s) {
  return FRONT_IDS.filter(f => !target(s, f) && !vUnits(s, f).length && !CUT.includes(FRONTS[f].pos[0]))
    .filter(f => RULES.contestBy !== 'unit' || s.mods.contest[f])
    // 'quiet': automatic, but only from a French position with units that was not attacked this turn.
    .map(f => FRONTS[f].pos.find(id => neighbours(id).some(n => point(s, n).owner === 'F' && point(s, n).F.length && (RULES.contestBy !== 'quiet' || !s.fought[n]))))
    .filter(Boolean);
}
// A French unit at `from` contests the taken position `to` next door: it stays put this turn.
export function canContest(s, from, index, to) {
  if (RULES.contestBy !== 'unit') return 'Contesting needs no order.';
  if (s.step !== 'plan' || s.over) return 'Units contest only in the Plan step.';
  const a = point(s, from), b = point(s, to), u = a?.F[index];
  if (!u) return 'No unit there.';
  if (u.moved === s.turn) return 'That unit has already moved this turn.';
  if (!neighbours(from).includes(to) || b.owner !== 'V' || CUT.includes(to)) return 'Contest a lost position next to one you hold.';
  if (target(s, b.front) || vUnits(s, b.front).length) return 'The Viet Minh still hold that front with units.';
  if (s.mods.contest[b.front]) return 'That front is already contested this turn.';
  // RULES.contestBusy false: a position under assault (the target of a front with Viet Minh units) is too busy to contest.
  if (RULES.contestBusy === false && FRONT_IDS.some(x => target(s, x) === a && vUnits(s, x).length)) return `${name(from)} is under assault and cannot contest.`;
  if (RULES.contestCost > s.ammo) return `Needs ${RULES.contestCost} Ammo.`;
  return '';
}
export function contest(s, from, index, to) {
  const error = canContest(s, from, index, to);
  if (error) return error;
  const u = point(s, from).F[index];
  u.moved = s.turn;
  s.ammo -= RULES.contestCost;
  s.mods.contest[point(s, to).front] = from;
  log(s, 'Plan', `${UNITS[u.type].name} at ${name(from)} contest ${name(to)}${RULES.contestCost ? ` (${RULES.contestCost} Ammo)` : ''}.`, { point: to, fx: 'march', side: 'F' });
  return '';
}
// Ground held: the whole inner strongpoints and sets of strongpoints the Viet Minh hold every position of.
const allV = (s, g) => s.points.filter(p => groupOf(p.id) === g).every(p => p.owner === 'V');
export function ground(s) {
  return { whole: WHOLE.filter(g => allV(s, g)), sets: SETS.filter(x => x.groups.every(g => allV(s, g))).map(x => x.id) };
}
const NAMES = { huguette: 'Huguette', dominique: 'Dominique', eliane: 'Éliane' };
// Called after every change of hands: the bonus for whole strongpoints and sets is won when the last position falls
// and handed back when the French retake any of them.
function settle(s) {
  if (!TRACK.whole && !TRACK.set) return;
  const was = s.ground || { whole: [], sets: [] }, now = ground(s);
  for (const g of now.whole.filter(g => !was.whole.includes(g))) { s.track += TRACK.whole; log(s, s.step === 'plan' ? 'Plan' : 'Combat', `The Viet Minh hold all of ${NAMES[g]}: the track moves ${TRACK.whole} more towards them.`, { fx: 'capture', side: 'V', ground: g }); }
  for (const g of was.whole.filter(g => !now.whole.includes(g))) { s.track -= TRACK.whole; log(s, 'Plan', `${NAMES[g]} is no longer all Viet Minh: the track moves ${TRACK.whole} back.`, { fx: 'capture', side: 'F', ground: g }); }
  for (const x of SETS) {
    const a = was.sets.includes(x.id), b = now.sets.includes(x.id);
    if (TRACK.set && b && !a) { s.track += TRACK.set; log(s, 'Combat', `The Viet Minh hold all of ${x.name}: the track moves ${TRACK.set} more towards them.`, { fx: 'capture', side: 'V', ground: x.id }); }
    if (TRACK.set && a && !b) { s.track -= TRACK.set; log(s, 'Plan', `The Viet Minh no longer hold all of ${x.name}: the track moves ${TRACK.set} back.`, { fx: 'capture', side: 'F', ground: x.id }); }
  }
  s.ground = now;
}

function end(s) {
  s.step = 'end';
  if (s.fakes) {
    for (const x of s.fakes.filter(y => y.until <= s.turn && point(s, y.pos).owner === 'F')) {
      if (s.learnF?.decoy) s.learnF.decoy.held++;
      stat(s, 'decoysHeld');
      note(s, `The dummy garrison at ${name(x.pos)} was not attacked: it is taken down.`, { decoy: x, attacked: false });
    }
    s.fakes = s.fakes.filter(x => x.until > s.turn && point(s, x.pos).owner === 'F');
  }
  // Rear guards rejoin their front once it is wholly taken: there is nothing left behind to guard.
  for (const f of FRONT_IDS) {
    if (target(s, f)) continue;
    const c = camp(s, f);
    for (const id of FRONTS[f].pos) { const p = point(s, id); if (p !== c && p.V.length) { const n = p.V.length; c.V.push(...p.V.splice(0)); log(s, 'End', `${n} rear guard${n > 1 ? 's' : ''} at ${name(id)} rejoin${n > 1 ? '' : 's'} the units at ${name(c.id)}: ${FRONTS[f].name} is wholly taken.`, { point: c.id, side: 'V' }); } }
  }
  for (const p of s.points) {
    if (!RULES.strand || !stranded(s, p)) continue;
    const n = p.V.length;
    hits.length = 0;
    const dead = hurtEach(s, p, 'V', RULES.strand);
    stat(s, 'strandedDamage', n); if (dead) stat(s, 'strandedDeaths', dead);
    log(s, 'End', `Cut off at ${name(p.id)}: ${n} Viet Minh unit${n > 1 ? 's' : ''} lose ${RULES.strand} health${dead ? `, ${dead} destroyed` : ''}. ${hitText()}.`, { point: p.id, fx: 'hit', side: 'V' });
  }
  for (const p of s.points) {
    if (p.owner !== 'F' || s.fought[p.id]) continue;
    const n = RULES.heal + (p.front === 'claudine' ? RULES.hospital : 0);
    for (const u of p.F) u.hp = Math.min(UNITS[u.type].hp, u.hp + n);
  }
  if (TRACK.holdTurn) { const w = ground(s).whole; if (w.length) { s.track += w.length * TRACK.holdTurn; log(s, 'End', `The Viet Minh hold all of ${w.map(g => NAMES[g]).join(', ')}: the track moves ${w.length * TRACK.holdTurn} towards them.`, { ground: w }); } }
  if (TRACK.perTurn) {
    const held = s.points.filter(p => p.owner === 'V' && p.id !== 'claudine'), value = held.reduce((n, p) => n + worth(p.id), 0);
    s.bank = (s.bank || 0) + value * TRACK.perTurn;
    const move = Math.floor(s.bank);
    s.bank -= move;
    if (held.length) { s.track += move; log(s, 'End', `The Viet Minh hold ${held.length} position${held.length > 1 ? 's' : ''} worth ${value}: the track moves ${move} towards them.`, { hold: value }); }
  }
  if (TRACK.contest) { const c = contested(s); if (c.length) { s.track -= c.length * TRACK.contest; log(s, 'End', `The French contest ${c.map(id => name(id)).join(', ')} (no Viet Minh guard): the track moves ${c.length * TRACK.contest} towards the French.`, { contest: c }); } }
  // TRACK.frenchHold (test, 2026-12-29 15:08): each End step the French gain this for every inner strongpoint (Huguette,
  // Dominique, Éliane) they still hold whole: holding out, in place of a quiet turn.
  if (TRACK.frenchHold) {
    const whole = ['huguette', 'dominique', 'eliane'].filter(g => s.points.filter(p => groupOf(p.id) === g).every(p => p.owner === 'F'));
    if (whole.length) { s.track -= whole.length * TRACK.frenchHold; log(s, 'End', `The French still hold all of ${whole.map(g => NAMES[g]).join(', ')}: the track moves ${whole.length * TRACK.frenchHold} towards them.`, { frenchHold: whole }); }
  }
  if (TRACK.quiet && !s.lostNow.length && s.turn >= (RULES.quietFrom || 1)) { s.track -= TRACK.quiet; log(s, 'End', `No position lost this turn: the track moves ${TRACK.quiet} towards the French.`); }
  if (s.mods.dumps) s.kept = Math.min(4, s.supply);
  if (FRONTS.claudine.pos.every(id => point(s, id).owner === 'V')) s.over ||= { winner: 'V', how: 'claudine', turn: s.turn };
  if (!s.over && !RULES.claudineOnly && s.track >= TRACK.win) s.over = { winner: 'V', how: 'track', turn: s.turn };
  // TRACK.line (test, 2026-12-29): the line the marker must be past for the Viet Minh to win after the last turn (0 today).
  if (!s.over && s.turn >= TURNS) s.over = { winner: !RULES.claudineOnly && s.track > (TRACK.line || 0) ? 'V' : 'F', how: 'end', turn: s.turn };
  const held = side => s.points.filter(p => p.owner === side).map(p => p.id);
  (s.curve ||= []).push({ t: s.turn, track: s.track, ammo: s.ammo, supply: s.supply, siege: s.siege, heldF: held('F').length, unitsF: unitsOn(s, 'F'), unitsV: unitsOn(s, 'V') });
  note(s, `Turn ${s.turn} summary: track ${s.track}; French hold ${held('F').length} positions with ${unitsOn(s, 'F')} units; Viet Minh hold ${held('V').length} with ${unitsOn(s, 'V')} units (${rearCount(s)} as rear guards); Ammo ${s.ammo}, supply left ${s.supply}; siege ${s.siege}; road to Claudine ${claudineSteps(s)} position(s); open fronts ${activeFronts(s).join(', ') || 'none'}; lost this turn ${s.lostNow.map(name).join(', ') || 'none'}.`,
    { summary: 'turn', track: s.track, held: { F: held('F'), V: held('V') }, units: { F: unitsOn(s, 'F'), V: unitsOn(s, 'V'), rear: rearCount(s) }, ammo: s.ammo, supply: s.supply, siege: s.siege, road: claudineSteps(s), open: activeFronts(s), lost: s.lostNow, temper: s.aiTemperNow, stats: { ...s.stats } });
  if (s.over) note(s, `Battle summary: ${s.over.winner === 'F' ? 'French' : 'Viet Minh'} win (${s.over.how}) on turn ${s.over.turn}, track ${s.track}. ${s.aiStyle?.stance ? `French computer defence: ${s.aiStyle.stance}. ` : ''}Destroyed: ${s.kills.F} French, ${s.kills.V} Viet Minh. ${Object.entries(s.stats || {}).map(([k, v]) => `${k} ${v}`).join(', ')}.${s.aiMood ? ` Computer temperaments: ${Object.entries(s.aiMood).map(([k, v]) => `${k === 'V' ? 'Viet Minh' : 'French'} ${v.toFixed(2)}`).join(', ')}.` : ''}`,
    { summary: 'battle', over: s.over, track: s.track, kills: { ...s.kills }, stats: { ...s.stats }, moods: s.aiMood, frenchStyle: s.aiStyle, tally: s.tally, orTally: s.orTally || null, curve: s.curve, reshuffles: s.reshuffles || 0, firstReshuffle: s.firstReshuffle || null, skill: s.skill, opening: s.opening || null });
  if (s.over && RULES.claudineOnly && s.over.how === 'end') log(s, 'End', `The French hold: Claudine still stands after turn ${s.over.turn}.`);
  else if (s.over) log(s, 'End', `${s.over.winner === 'F' ? 'The French hold' : 'The Viet Minh win'}: ${s.over.how === 'claudine' ? 'Claudine has fallen' : s.over.how === 'track' ? 'the track reached their end' : `after turn ${TURNS} the marker is on the ${s.over.winner === 'F' ? 'French' : 'Viet Minh'} side`}.`, { fx: 'warn' });
}
