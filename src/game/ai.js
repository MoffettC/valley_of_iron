// The computer opponent, for either side. It sees only what a player on its side would see.
// skill (0 to 1) is how often each choice is the sensible one rather than a random one.
// Orders are mixed: half the equilibrium of this turn's order game (with the boosts in play), half regret matching
// against how the other side has actually chosen so far.
import { UNITS, FRONTS, FRONT_IDS, FRONT_LINKS, RULES, ORDERS, swing, worth, TURNS, OUTPOSTS, INNER } from '../data/rules.js';
import { CARDS } from '../data/cards.js';
import { DIST, neighbours, POINTS } from '../data/strongpoints.js';
import * as E from './engine.js';
import { dryRun } from './logger.js';

const R = () => E.rnd();
const pickOne = list => list[Math.floor(R() * list.length)];
const sample = mix => { let x = R(); for (const [k, w] of Object.entries(mix)) { if ((x -= w) < 0) return k; } return Object.keys(mix)[0]; };
const wise = k => R() < k;
// A habit the balance test forces on one side (tools/balance.mjs --habits). Never set in play.
const H = (s, x) => !!s.fixed?.habit && s.fixed.habit.split('+').includes(x); // several are joined with +
const BOLD = ['counter-attack', 'attacking a rear guard', 'retaking ground', 'retaking an empty position', 'Bigeard'];
const BACK = ['giving up a doomed position', 'pulling back'];
const MOVE = ['moving a spare unit', 'covering the second road'];
// Turns the listed cards into Ammo / supply straight away, for a habit that never plays them.
const burn = (s, side, test) => { for (let i = s.hands[side].length - 1; i >= 0; i--) if (test(CARDS[s.hands[side][i]])) if (E.playOr(s, side, i)) s.discard[side].push(s.hands[side].splice(i, 1)[0]); }; // one that cannot be cashed is thrown away
// The same roll for a whole decision; a failed one is written down, so the log separates a skill slip (expected at this
// level) from a choice the commander made with its wits about it (a gap in its strategy, or balance).
function sharpAt(k, s, side, what) {
  let ok = wise(k);
  if ((H(s, 'F.counterAlways') || (RULES.aiBoldF && !H(s, 'F.counterNever'))) && BOLD.includes(what)) ok = true;
  if ((H(s, 'F.counterNever') && BOLD.includes(what)) || (H(s, 'F.fightOn') && BACK.includes(what)) || (H(s, 'F.moveNever') && MOVE.includes(what))) return false;
  if (!ok) (s.aiSlips ||= []).push(`${side}: ${what}`);
  return ok;
}
function slips(s, side, k) {
  const mine = (s.aiSlips || []).filter(x => x.startsWith(side + ':')).map(x => x.slice(3));
  s.aiSlips = (s.aiSlips || []).filter(x => !x.startsWith(side + ':'));
  E.note(s, `${side === 'F' ? 'French' : 'Viet Minh'} computer, skill ${k}, temperament ${mood(s, side).toFixed(2)}: ${mine.length ? `skill slips this turn (chose at random or did not look): ${[...new Set(mine)].join(', ')}` : 'no skill slips this turn'}.`, { ai: side, slips: mine, skill: k, mood: s.aiMood?.[side] ?? 0 });
}
// RULES.aiMoods: each battle both commanders get a temperament, so the computer is not the same opponent every time and
// is not always right: the Viet Minh commander leans bold (rush) or patient (grind), the French one stubborn (holds won
// ground, chases retakes) or careful (gives ground up, takes only safe retakes). -1 to 1, set on first use.
const mood = (s, side) => {
  if (!RULES.aiMoods) return 0;
  s.aiMood ||= {};
  if (s.aiMood[side] === undefined) s.aiMood[side] = R() * 2 - 1;
  return s.aiMood[side] * (side === 'F' ? RULES.aiMoodF ?? 1 : 1);
};
// RULES.aiStylesF: how the French commander spends, drawn once a battle by weight (owner, 2026-12-30 11:26: the
// player's way is the usual one, the others stay as variations). 'digger': the player's way, dig every threatened
// position first while any Ammo is left and put down at most one Reserve card; 'reserves': the older way, keep Ammo back
// for Reserve cards and dig only with what is spare.
export const styleF = s => {
  s.aiStyle ||= {};
  if (!s.aiStyle.F) {
    const w = Object.entries(RULES.aiStylesF || { reserves: 1 }), t = w.reduce((n, [, x]) => n + x, 0);
    let r = R() * t; s.aiStyle.F = w.find(([, x]) => (r -= x) < 0)?.[0] || w[0][0];
  }
  return s.aiStyle.F;
};
// RULES.aiStancesF: how the French commander defends, drawn once a battle by weight (owner, 2027-01-01 15:17: keep both).
// 'hold': new units go forward, outer positions are held until hopeless, emptied Works are refilled first.
// 'delay': units stay near Claudine, garrisons fall back early and the outer positions only buy time.
export const stanceF = s => {
  s.aiStyle ||= {};
  if (!s.aiStyle.stance) {
    const w = Object.entries(RULES.aiStancesF || { delay: 1 }), t = w.reduce((n, [, x]) => n + x, 0);
    let r = R() * t; s.aiStyle.stance = w.find(([, x]) => (r -= x) < 0)?.[0] || w[0][0];
  }
  return s.aiStyle.stance;
};
// RULES.aiStancesV: the Viet Minh commander's strategy, drawn once a battle by weight (owner, 2027-01-01 16:43).
// flex: weighs each turn afresh. rush: all in on one road to Claudine. feint: show everywhere, hide the real blow.
// sap: guns and trenches first, assault when the Works are down. squeeze: two roads, split attacks.
// stretch: wide for two turns, then everything on one front. strangle: take Huguette and the airstrip.
// massed: build up, then hit all at once every third turn.
export const stanceV = s => {
  s.aiStyle ||= {};
  if (!s.aiStyle.V) {
    const w = Object.entries(RULES.aiStancesV || { flex: 1 }), t = w.reduce((n, [, x]) => n + x, 0);
    let r = R() * t; s.aiStyle.V = w.find(([, x]) => (r -= x) < 0)?.[0] || w[0][0];
  }
  return s.aiStyle.V;
};
const ROADS = ['claudine', 'huguette', 'dominique', 'eliane'];
// RULES.aiSwitchV (owner, 2027-01-01 17:57): the strategy changes during the battle. Below `sharpAt` skill it is drawn
// again by weight every `every` turns; at or above it, every `everySharp` turns and picked to suit the board. A single
// strategy in aiStancesV (the balance tool's simulated player) never changes.
function switchStance(s, k) {
  const cfg = RULES.aiSwitchV, now = stanceV(s);
  const w = Object.entries(RULES.aiStancesV || {}).filter(([n, x]) => n !== now && x > 0);
  if (!cfg || !w.length) return;
  const sharp = k >= cfg.sharpAt, every = sharp ? cfg.everySharp : cfg.every;
  if (s.turn - (s.aiSwitched || 1) < every) return;
  s.aiSwitched = s.turn;
  let pool = w, why = 'drawn by weight';
  if (sharp) {
    const open = E.activeFronts(s), works = open.reduce((n, f) => n + (E.target(s, f)?.works || 0), 0) / Math.max(1, open.length);
    const units = open.reduce((n, f) => n + E.vUnits(s, f).length, 0);
    const fits = open.includes('claudine') ? ['rush', 'squeeze'] : [
      works >= 2.5 && 'sap', open.includes('huguette') && 'strangle', units >= 10 && 'massed', units >= 10 && 'stretch', 'squeeze', 'feint', 'flex'].filter(Boolean);
    const fit = w.filter(([n]) => fits.includes(n));
    if (fit.length) { pool = fit; why = 'picked to suit the board'; }
  }
  let r = R() * pool.reduce((n, [, x]) => n + x, 0);
  s.aiStyle.V = pool.find(([, x]) => (r -= x) < 0)?.[0] || pool[0][0];
  s.aiRushFront = null;
  E.note(s, `Viet Minh computer changes strategy: ${now} → ${s.aiStyle.V} (${why}).`, { ai: 'V', switched: { from: now, to: s.aiStyle.V, sharp } });
}
// The push on Claudine (owner, 2027-01-01 17:57). Viable: what is there and what can march in, with a full Assault card,
// comes within reach of the defence. Late in the battle it is pushed whether viable or not.
const strengthNear = s => {
  let spare = room(s, 'claudine'), n = 0;
  for (const x of FRONT_LINKS.claudine.filter(y => y !== 'claudine' && E.active(s, y))) for (const u of E.vUnits(s, x).slice(1)) if (spare > 0) { n += UNITS[u.type].str; spare--; }
  return n;
};
const pushClaudine = s => RULES.aiPush !== 0 && E.active(s, 'claudine') && (RULES.aiPush === 'late' ? behind(s) && atk0(s, 'claudine') + strengthNear(s) + 3 - defV(s, 'claudine') >= 0 : behind(s) || atk0(s, 'claudine') + strengthNear(s) + 3 - defV(s, 'claudine') >= 0);
// Holding back is allowed only to gather one big blow: the attack would not win now, the units still to come would change
// that, there are turns left to use it, and it did not already wait last turn.
const massing = (s, edge) => edge < 0 && TURNS - s.turn >= 2 && s.aiMassed !== s.turn - 1 && edge + strengthNear(s) >= 0;
const striking = s => s.turn % 3 === 0;
// The fronts a strategy builds on, from the fronts ranked by how good they look.
function stanceFocus(s, ranked, focus) {
  const road = ranked.filter(f => ROADS.includes(f));
  switch (stanceV(s)) {
    case 'rush': {
      if (!ranked.includes(s.aiRushFront) || (!ROADS.includes(s.aiRushFront) && road.length)) s.aiRushFront = road[0] || ranked[0];
      return [s.aiRushFront];
    }
    case 'strangle': {
      if (ranked.includes('huguette')) return ['huguette'];
      if (E.fHolds(s, 'huguette')) { const gate = ranked.filter(f => f === 'annemarie' || f === 'gabrielle'); if (gate.length) return gate.slice(0, 1); }
      return focus;
    }
    case 'squeeze': return [...new Set([...road, ...ranked])].slice(0, 2);
    case 'stretch': return ranked.slice(0, striking(s) ? 1 : 3);
    case 'massed': return ranked.slice(0, 2);
    default: return focus;
  }
}
// How much a strategy moves the attack line at a front: lower means it attacks at worse odds.
function stanceLine(s, f, late) {
  const mine = f === s.aiFocus, works = E.target(s, f)?.works || 0;
  switch (stanceV(s)) {
    case 'rush': return mine ? -1 : 1;
    case 'sap': return works >= 2 ? 2 : 0;
    case 'squeeze': return mine ? -0.5 : 0;
    case 'strangle': return mine ? -1 : 0.5;
    case 'stretch': return striking(s) ? -1 : 1;
    case 'massed': return striking(s) ? -1.5 : late ? 0 : 3;
    default: return 0;
  }
}
// One of the stance's settings (RULES.STANCES_F).
const stance = (s, key) => RULES.STANCES_F[stanceF(s)][key];
const digFirst = s => H(s, 'F.digAll') || (RULES.aiDigFirst ?? styleF(s) === 'digger');
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const norm = o => { const t = sum(o) || 1; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / t])); };

// ---------- orders ----------
const V_KEYS = Object.keys(ORDERS.V), F_KEYS = Object.keys(ORDERS.F);
// Payoff to the Viet Minh of a pairing, boosts included.
const payoff = (v, f, boost) => swing(v, f) + (boost.V === v ? RULES.boost : 0) - (boost.F === f ? RULES.boost : 0);
// Fictitious play on the 3x3 game: the equilibrium mix for both sides.
const eqCache = {};
export function equilibrium(boost) {
  const key = `${boost.V}|${boost.F}`;
  if (eqCache[key]) return eqCache[key];
  const cv = Object.fromEntries(V_KEYS.map(k => [k, 0])), cf = Object.fromEntries(F_KEYS.map(k => [k, 0]));
  let v = 'bombard', f = 'cover';
  const vVal = a => F_KEYS.reduce((n, x) => n + cf[x] * payoff(a, x, boost), 0);
  const fVal = b => V_KEYS.reduce((n, x) => n + cv[x] * payoff(x, b, boost), 0);
  for (let i = 0; i < 3000; i++) {
    cv[v]++; cf[f]++;
    v = V_KEYS.reduce((a, b) => (vVal(b) > vVal(a) ? b : a));
    f = F_KEYS.reduce((a, b) => (fVal(b) < fVal(a) ? b : a));
  }
  return (eqCache[key] = { V: norm(cv), F: norm(cf) });
}
// The order game's worth to the Viet Minh with these boosts in play, both sides at the equilibrium.
export function gameValue(boost) {
  const eq = equilibrium(boost);
  let v = 0;
  for (const a of V_KEYS) for (const b of F_KEYS) v += eq.V[a] * eq.F[b] * payoff(a, b, boost);
  return v;
}
// Combos (owner, 2026-12-30 11:53; RULES.aiCombos, on): which order boost card in hand gains this side the most in
// the order game, against the boost the other side has face up; null if none gains at least `min`.
function bestBoost(s, side, ids, min = 0.5) {
  if (RULES.aiCombos === false) return ids[0] && R() < 0.75 ? ids[0] : null;
  const base = { ...s.mods.boost }, sign = side === 'V' ? 1 : -1;
  const now = sign * gameValue(base);
  const scored = ids.map(id => ({ id, gain: sign * gameValue({ ...base, [side]: CARDS[id].boost }) - now })).sort((x, y) => y.gain - x.gain);
  return scored[0] && scored[0].gain >= min ? scored[0].id : null;
}
// Air cards still to come from the French: those in their deck and hand, not yet played this battle.
const airLeft = s => ['napalm', 'b26', 'guns105', 'bearcat'].filter(id => CARDS[id].air).reduce((n, id) => n + Math.max(0, (CARDS[id].count ?? 1) - s.discard.F.filter(x => x === id).length), 0);

// After each main assault, both sides learn how each of their orders would have done against what was actually chosen.
export function learn(s) {
  // What the French saw this turn once the cards turned over (RULES.aiLearn).
  const c = s.commit, L = (s.learnF ||= { mains: { n: 0, fake: 0 }, marks: { n: 0, fake: 0 } });
  for (const f of new Set([...Object.keys(c.assault), ...s.mods.dummy])) { L.marks.n++; if (!c.assault[f]) L.marks.fake++; }
  if (c.effort) {
    const r = s.fights.find(x => x.main), won = s.fights.some(x => !x.main && x.atk > x.def);
    L.mains.n++;
    if (!c.assault[c.effort] || (r && r.atk <= r.def && won)) L.mains.fake++;
  }
  if (RULES.aiLearn !== false) E.note(s, `French computer learns: main assaults seen ${L.mains.n}, bluffs ${L.mains.fake} (trust ${trust(s, 'mains').toFixed(2)}); marked fronts seen ${L.marks.n}, empty ${L.marks.fake} (trust ${trust(s, 'marks').toFixed(2)})${L.decoy ? `; dummies played ${L.decoy.played}, found out ${L.decoy.found}, not attacked ${L.decoy.held}` : ''}. Viet Minh doubt of French units ${doubtV(s).toFixed(2)} (${s.learnV?.fakes || 0} dummies found).`,
    { ai: 'learn', learnF: structuredClone(L), trust: { mains: trust(s, 'mains'), marks: trust(s, 'marks') }, learnV: { ...(s.learnV || {}) }, doubtV: doubtV(s) });
  const o = s.orders.at(-1);
  if (!o || o.turn !== s.turn) return;
  const uV = k => payoff(k, o.f, o.boost), uF = k => -payoff(o.v, k, o.boost);
  for (const k of V_KEYS) s.regret.V[k] += uV(k) - uV(o.v);
  for (const k of F_KEYS) s.regret.F[k] += uF(k) - uF(o.f);
}
export function orderMix(s, side, k) {
  const eq = equilibrium(s.mods.boost)[side];
  const pos = Object.fromEntries(Object.entries(s.regret[side]).map(([a, r]) => [a, Math.max(0, r)]));
  const rm = sum(pos) > 0 ? norm(pos) : eq;
  const keys = side === 'V' ? V_KEYS : F_KEYS;
  return Object.fromEntries(keys.map(a => [a, k * (0.5 * eq[a] + 0.5 * rm[a]) + (1 - k) / 3]));
}
export const chooseOrder = (s, side, k) => s.fixed?.[side] || sample(orderMix(s, side, k));

// ---------- reading a front ----------
const def0 = (s, f) => { const t = E.target(s, f); return t ? E.strength(t.F) + t.works - (s.mods.pend?.[t.id] || 0) + (s.mods.def[f] || 0) : 99; };
// A sap is pushed only to strip a position's last Works where the fight there is close enough to matter.
const sapWorth = (s, f) => E.target(s, f).works === 1 && atk0(s, f) - def0(s, f) >= -3;
const atk0 = (s, f) => E.strength(E.vUnits(s, f)) + (s.mods.atk[f] || 0);
// The defence as the Viet Minh see it: a French dummy garrison shows as one more Colonial infantry (3), less what the
// commander has learned to doubt after finding dummies out (RULES.aiLearn).
const doubtV = s => (RULES.aiLearn === false ? 0 : Math.min(2, 4 * (s.learnV?.fakes || 0) / Math.max(4, s.turn)));
// Can the French still dig this position back before the fight?
const canDigBack = (s, t) => !s.mods.dug?.[t.id] && s.ammo >= E.digCostAt(s, t.id);
const defV = (s, f) => def0(s, f) + (E.fakeAt(s, f) ? 3 - doubtV(s) : 0);
// Time is running out for the Viet Minh: by the track, or (claudineOnly) by the turn alone.
const behind = s => (RULES.claudineOnly ? s.turn >= TURNS - (RULES.aiLateTurns ?? 5) : s.turn >= 9 && s.track < 0);
const room = (s, f) => RULES.roomV - E.vUnits(s, f).length - E.staged(s, f).length;
// French reinforcements come in at Claudine or Huguette (paratroops also at Isabelle). The nearest such position to
// the one that needs them, by a road through French ground, and the first step of that road.
let left = new Set(); // positions the French computer gave up this turn
function hubFor(s, id, t) {
  const open = p => p.owner === 'F' && p.F.length < RULES.roomF && E.hubOk(p.id, id) && !left.has(p.id);
  if (open(t)) return { at: t.id };
  const next = { [t.id]: null }, queue = [t.id];
  while (queue.length) {
    const here = queue.shift();
    for (const n of neighbours(here)) {
      if (n in next || E.point(s, n).owner !== 'F') continue;
      next[n] = here;
      if (open(E.point(s, n))) return { at: n, step: next[n] };
      queue.push(n);
    }
  }
  const any = s.points.find(open);
  return any ? { at: any.id } : null;
}
// Brings a unit card in for the position that needs it and marches it the first step there.
function reinforce(s, id, t) {
  const hub = hubFor(s, id, t), i = s.hands.F.indexOf(id);
  if (!hub || i < 0 || E.playCard(s, 'F', i, hub.at)) return false;
  const units = E.point(s, hub.at).F, cost = hub.step ? E.marchCost(s, hub.at, hub.step) : 0;
  if (hub.step && !H(s, 'F.moveNever') && !stance(s, 'noForward') && !left.has(hub.step) && cost <= s.ammo && !E.march(s, hub.at, units.length - 1, hub.step)) E.stat(s, 'forwardMarches');
  return true;
}

// A split attack's second position (RULES.split): dig it and march a spare unit in when the attackers outweigh it.
function meetSplits(s, k) {
  for (const f of E.marked(s)) {
    const q = E.splitPos(s, f);
    if (!q || E.strength(q.V) <= E.strength(q.F) + q.works || !sharpAt(k, s, 'F', 'meeting the second attack')) continue;
    E.note(s, `French computer: answering the second attack at ${E.name(q.id)}.`, { ai: 'F', split: q.id });
    if (!H(s, 'F.digNever')) E.dig(s, q.id);
    for (const n of neighbours(q.id)) {
      const from = E.point(s, n);
      if (E.strength(q.V) <= E.strength(q.F) + q.works) break;
      if (from.owner !== 'F' || from.F.length < 2 || E.underAttack(s, n) || H(s, 'F.moveNever')) continue;
      E.march(s, n, from.F.length - 1, q.id);
    }
  }
}
// The Viet Minh computer splits an attack (RULES.split) when the main one can spare enough to beat a second position.
function splitV(s, k) {
  if (!RULES.split || H(s, 'V.splitNever')) return;
  for (const [f, card] of Object.entries(s.commit.assault)) {
    const t = E.target(s, f);
    if (!(card > 0) || !t || E.splitPos(s, f)) continue;
    const need = q => (q.F.length ? E.strength(q.F) + q.works + (stanceV(s) === 'squeeze' ? 0 : RULES.aiSplitEdge ?? 1) : 1);
    const q = E.reach(s, f).filter(x => x !== t && !E.stranded(s, x)).sort((a, b) => need(a) - need(b))[0];
    if (!q) continue;
    const spare = [];
    let sum = 0;
    for (const u of [...E.vUnits(s, f)].reverse()) {
      if (sum >= need(q) || spare.length >= E.vUnits(s, f).length - 1) break;
      if (u.moved === s.turn) continue;
      spare.push(u); sum += UNITS[u.type].str;
    }
    // The main attack must still be worth making without them.
    if (sum < need(q) || atk0(s, f) - sum + card < def0(s, f) + (stanceV(s) === 'squeeze' ? 0 : RULES.aiSplitMargin ?? 1)) continue;
    if (!sharpAt(k, s, 'V', 'splitting the attack')) continue;
    for (const u of spare) E.splitAttack(s, f, E.vUnits(s, f).indexOf(u), q.id);
    E.note(s, `Viet Minh computer: the attack on ${FRONTS[f].name} splits, ${spare.length} unit(s) (Attack ${sum}) against ${E.name(q.id)}.`, { ai: 'V', split: q.id });
  }
}

// ---------- Viet Minh ----------
export function planV(s, k) {
  // A bold commander forces the pace on turn 1 (RULES.earlyLoan).
  if (RULES.earlyLoan && s.turn === 1 && mood(s, 'V') > (RULES.earlyLoanAt ?? 0.3)) {
    const i = s.hands.V.indexOf('forcepace');
    if (RULES.earlyLoan === 'card' ? i >= 0 && !E.playCard(s, 'V', i) : !E.forcePace(s)) E.note(s, `Viet Minh computer forces the pace (temperament ${mood(s, 'V').toFixed(2)}).`, { ai: 'V', forcePace: true });
  }
  mood(s, 'V');
  const hand = () => s.hands.V;
  const play = (id, at, choice) => { const i = hand().indexOf(id); return i >= 0 && !E.playCard(s, 'V', i, at, choice); };
  for (const id of ['porters', 'shootdown']) if (hand().includes(id)) play(id);
  if (hand().includes('column') && hand().filter(id => id !== 'forcepace').length <= 4) play('column');
  // Which road to take where there is a choice (RULES.aimable): the weakest garrison, leaning to the gates to Claudine and
  // to ground worth more. A commander who misjudges takes either.
  for (const f of E.activeFronts(s)) {
    const roads = E.reach(s, f);
    if (roads.length < 2) continue;
    const cost = p => p.F.reduce((n, u) => n + u.hp + UNITS[u.type].str, 0) + 2 * p.works - 2 * worth(p.id) - (E.CLAUDINE_GATES.includes(p.id) ? 5 : 0);
    const best = sharpAt(k, s, 'V','which road to attack') ? roads.reduce((a, b) => (cost(b) < cost(a) - (E.target(s, f) === a ? 1 : 0) ? b : a), E.target(s, f)) : pickOne(roads);
    if (best !== E.target(s, f) && !E.aim(s, f, best.id)) E.note(s, `Viet Minh computer: the attack on ${FRONTS[f].name} goes for ${E.name(best.id)}${E.CLAUDINE_GATES.includes(best.id) ? ', a gate to Claudine' : ''}.`, { ai: 'V', aim: best.id });
  }
  // Units at fronts with nothing left to take move on.
  for (const f of FRONT_IDS) {
    if (E.target(s, f)) continue;
    const to = FRONT_LINKS[f].filter(x => E.active(s, x));
    // With RULES.aiLeaveOne (test setting: true, or 'smart') one unit stays behind to guard what was taken.
    // 'smart': keep a guard only where the French hold a position next door and could contest or retake it.
    // 'quiet': only where that French neighbour is not itself under assault (its garrison is busy defending, so it cannot retake).
    const besieged = q => FRONT_IDS.some(x => E.target(s, x) === q && E.vUnits(s, x).length);
    // 'access': only where a retake there would close a front or Claudine again, or the position is worth 2 or more.
    const access = RULES.aiLeaveOne === 'access' && FRONTS[f].pos.some(id => E.point(s, id).owner === 'V' && neighbours(id).some(n => E.point(s, n).owner === 'F' && E.point(s, n).F.length) && (E.seals(s, id).length || worth(id) >= 2 || (RULES.aiRoad && E.delays(s, id))));
    const guard = RULES.aiLeaveOne === 'access' ? access : RULES.aiLeaveOne === 'smart' || RULES.aiLeaveOne === 'quiet'
      ? FRONTS[f].pos.some(id => neighbours(id).some(n => { const q = E.point(s, n); return q.owner === 'F' && q.F.length && (RULES.aiLeaveOne === 'smart' || !besieged(q)); }))
      : !!RULES.aiLeaveOne;
    for (let i = E.vUnits(s, f).length - 1; i >= (guard ? 1 : 0) && to.length; i--) E.marchV(s, f, i, sharpAt(k, s, 'V','where to march') ? to.reduce((a, b) => (defV(s, a) <= defV(s, b) ? a : b)) : pickOne(to));
  }
  // Rear guards come back to their front's attackers first; RULES.aiRear then decides afresh below.
  for (const p of s.points) if (p.V.length && p !== E.camp(s, p.front)) E.rejoin(s, p.id);
  const open = E.activeFronts(s);
  if (!open.length) return;
  switchStance(s, k);
  // Where to push: the weakest defence, the fronts already engaged, and the deeper positions worth more.
  // Isabelle is worth taking while its guns fire on the main camp.
  // How the computer meets cut-offs. 'risk': rear guards. 'path': rear guards and a safer road. 'mixed': each battle starts
  // as a rush (no rear guards, shortest road) or a grind (rear guards, safer road), half and half; late and behind on the
  // track it rushes, well ahead it grinds.
  if (RULES.aiRear === 'mixed' && !s.aiTemper) s.aiTemper = R() < RULES.aiRushChance ? 'rush' : 'grind';
  // 'adaptive': weighed afresh every turn. Rush when Claudine is close, when time is short and the track is against them,
  // or when the French have not cut anyone off yet and have few spare units behind the attacks; grind when the French
  // threaten to cut in, have already done it, or the track is well in their favour.
  const adapt = () => {
    let threat = 0;
    for (const f of open) for (const id of E.exposed(s, f)) {
      const t = E.target(s, f);
      threat += neighbours(id).filter(n => n !== t?.id).map(n => E.point(s, n)).filter(q => q.owner === 'F').reduce((n, q) => n + Math.max(0, q.F.length - 1), 0);
    }
    let rush = (E.claudineSteps(s) <= 1 ? 2 : 0) + (behind(s) ? 2 : 0) + (!s.cuts && s.turn >= 4 && threat <= 1 ? 1 : 0);
    const grind = (threat >= 3 ? 2 : threat > 0 ? 1 : 0) + (s.cuts ? 1 : 0) + (s.track >= 4 ? 1 : 0);
    if (RULES.aiMoods) {
      // Temperament, a hunch that misreads the board as often as a player at this skill would, and a habit of sticking
      // with last turn's plan unless the case for changing is clear.
      rush += mood(s, 'V') * 1.5 + (wise(k) ? 0 : (R() * 2 - 1) * 2);
      if (s.aiTemperNow && Math.abs(rush - grind) < 1) { s.aiWhy = { rush, grind, threat, kept: true }; return s.aiTemperNow; }
    }
    s.aiWhy = { rush, grind, threat };
    return rush > grind ? 'rush' : 'grind';
  };
  const temper = RULES.aiRear === 'adaptive' ? adapt() : RULES.aiRear !== 'mixed' ? (RULES.aiRear ? 'grind' : 'rush') : (RULES.claudineOnly ? s.turn >= TURNS - 6 : s.turn >= 8 && s.track < 0) ? 'rush' : s.track >= 6 ? 'grind' : s.aiTemper;
  s.aiTemperNow = temper;
  if (RULES.aiRear) {
    E.stat(s, temper === 'rush' ? 'turnsRush' : 'turnsGrind');
    const w = s.aiWhy || {};
    E.note(s, `Viet Minh computer (${stanceV(s)}): ${temper}${w.kept ? ' (kept from last turn: the case to change was not clear)' : ''}. Temperament ${mood(s, 'V').toFixed(2)} (−1 patient, +1 bold), skill ${k}. Rush ${w.rush?.toFixed?.(2) ?? '–'} against grind ${w.grind ?? '–'}; French spare units behind the attacks ${w.threat ?? '–'}; road to Claudine ${E.claudineSteps(s)}; cut-offs suffered ${s.cuts || 0}; track ${s.track}.`,
      { ai: 'V', stance: stanceV(s), temper, mood: s.aiMood?.V, why: w, road: E.claudineSteps(s), cuts: s.cuts || 0 });
  }
  const safer = RULES.aiRear === 'path' || ((RULES.aiRear === 'mixed' || RULES.aiRear === 'adaptive') && temper === 'grind');
  const score = f => (safer ? -1.5 * E.exposed(s, f).length : 0) + atk0(s, f) - defV(s, f) + (f === 'claudine' ? 3 : 0) + (FRONTS[f].line === 'inner' ? 1 : 0) + (f === 'isabelle' ? (RULES.isabelleGuns && (E.gunsReady(s) || s.mods.guns) ? RULES.aiIsabelle : -1) : 0);
  const ranked = [...open].sort((a, b) => score(b) - score(a));
  let focus = sharpAt(k, s, 'V','which fronts to reinforce') ? ranked.slice(0, 2) : [pickOne(open), pickOne(open)];
  if (H(s, 'V.focus1')) focus = focus.slice(0, 1);
  if ((H(s, 'V.focus3') || RULES.aiFocus3)) focus = ranked.slice(0, 3);
  if (H(s, 'V.claudine')) focus = [...ranked].sort((a, b) => ['claudine', 'huguette', 'dominique', 'eliane'].includes(b) - ['claudine', 'huguette', 'dominique', 'eliane'].includes(a)).slice(0, 2);
  if (H(s, 'V.isabelle') && open.includes('isabelle')) focus = ['isabelle', ...focus.filter(f => f !== 'isabelle')].slice(0, 2);
  focus = stanceFocus(s, ranked, focus);
  // Whatever the strategy, an open and viable road to Claudine comes first.
  if (!s.fixed && pushClaudine(s)) {
    focus = ['claudine', ...focus.filter(f => f !== 'claudine')].slice(0, 2);
    s.aiPush = s.turn;
    E.note(s, `Viet Minh computer pushes on Claudine: strength ${atk0(s, 'claudine')} there, ${strengthNear(s)} next door, defence ${defV(s, 'claudine')}.`, { ai: 'V', push: 'claudine' });
  }
  s.aiFocus = focus[0];
  // All in (owner, 2026-12-28 22:50): a final push, late with the track within reach (RULES.aiAllInReach) or with
  // Claudine one step away, and now and then for a bold commander: the units next door march into one front and no
  // decoys are made; easy attacks elsewhere still go in (commitSmart).
  const late = behind(s);
  if (RULES.aiAssault === 'smart' && RULES.aiAllIn !== false && open.length >= 2 && !s.fixed?.effort
    && (((late && (RULES.claudineOnly || s.track >= -(RULES.aiAllInReach ?? 5))) || E.claudineSteps(s) <= 1) && R() < 0.35 + 0.3 * mood(s, 'V')
      || (stanceV(s) === 'rush' && s.turn >= 3) || (stanceV(s) === 'stretch' && striking(s) && s.turn >= 6)
      || (s.turn >= 4 && mood(s, 'V') > 0.4 && R() < 0.06) || (H(s, 'V.allIn') && s.turn >= 4))) {
    // Only when it pays: the units pulled in come from fronts that would not win anyway, and together they break through.
    const f0 = focus[0], from = FRONT_LINKS[f0].filter(y => E.active(s, y) && y !== f0 && atk0(s, y) - defV(s, y) < 0);
    const gain = from.reduce((n, y) => n + E.vUnits(s, y).filter(u => u.moved !== s.turn).slice(0, Math.max(0, room(s, f0))).reduce((m, u) => m + UNITS[u.type].str, 0), 0);
    if (atk0(s, f0) + gain - defV(s, f0) >= (stanceV(s) === 'rush' ? 1 : RULES.aiAllInEdge ?? 3)) s.aiAllIn = s.turn;
  }
  if (s.aiAllIn === s.turn) {
    focus = [focus[0]];
    const f = focus[0];
    let moved = 0;
    for (const x of FRONT_LINKS[f].filter(y => E.active(s, y) && y !== f && atk0(s, y) - defV(s, y) < 0)) for (let i = E.vUnits(s, x).length - 1; i >= 0 && room(s, f) > 0 && s.supply > 3; i--) if (E.vUnits(s, x)[i].moved !== s.turn && !E.marchV(s, x, i, f)) moved++;
    E.stat(s, 'allIns');
    E.note(s, `Viet Minh computer goes all in at ${FRONTS[f].name}${late ? ' (late and behind)' : ''}: ${moved} unit(s) march in from next door.`, { ai: 'V', allIn: f, moved });
  }
  // A focus that new units cannot reach is fed by marches from next door.
  for (const f of focus) {
    if (E.canArrive(s, f)) continue;
    const from = FRONT_LINKS[f].filter(x => E.vUnits(s, x).length > 1).sort((a, b) => E.vUnits(s, b).length - E.vUnits(s, a).length);
    for (const x of from) for (let i = E.vUnits(s, x).length - 1; i >= 1 && room(s, f) > 0 && s.supply > 4; i--) if (E.vUnits(s, x)[i].moved !== s.turn) E.marchV(s, x, i, f);
  }
  const arrive = focus.filter(f => E.canArrive(s, f)).concat(open.filter(f => E.canArrive(s, f)).sort((a, b) => score(b) - score(a)));
  const keep = Math.min(s.supply, 3 + Math.floor(s.supply * 0.2)); // for the Assault cards
  const spend = () => s.supply - keep;
  { const id = spend() >= 1 && bestBoost(s, 'V', ['wavedoc', 'nightinf'].filter(x => hand().includes(x))); if (id) play(id); }
  if ((H(s, 'V.dumpUnits') || RULES.aiDumpUnits)) burn(s, 'V', c => c.unit);
  if (H(s, 'V.artyNever')) burn(s, 'V', c => c.artillery);
  if ((H(s, 'V.artyFirst') || RULES.aiArtyFirst)) for (const id of hand().filter(x => CARDS[x].artillery)) { const t = E.target(s, focus[0]); if (t && CARDS[id].cost <= spend()) play(id, t.id, id === 'barrage' ? (t.works >= 2 || !t.F.length ? 'works' : 'damage') : undefined); }
  if (H(s, 'V.sapAlways')) for (const f of open) if (E.target(s, f)?.works > 0 && s.supply >= E.sapPrice(s)) E.sap(s, f);
  // Mountain guns in place fire again, free, at a focus front (else any open one).
  if (E.gunsIn(s)) { const t = [...focus, ...open].map(f => E.target(s, f)).find(p => p && !E.canFireBattery(s, p.id)); if (t) E.fireBattery(s, t.id); }
  // Unit cards, then reinforcements from the hills.
  for (const id of [...hand()]) {
    const c = CARDS[id];
    if (!c.unit || c.cost > spend()) continue;
    const f = arrive.find(x => room(s, x) >= (c.units || 1));
    if (f && E.target(s, f)) play(id, E.target(s, f).id);
  }
  // Artillery on the focus. Combos (RULES.aiCombos): the Works come down first (Mountain guns), then the guns that
  // kill (Katyusha on two or more defenders, then the Barrage); a Barrage goes for the defenders when that kills the
  // last of them with attackers at the wire (the position is taken at once), else for the Works if 2 or more are left.
  const artOrder = { mountain: 0, katyusha: 1, barrage: 2 };
  const arts = [...hand()].filter(id => CARDS[id].artillery);
  if (RULES.aiCombos !== false) arts.sort((a, b) => (artOrder[a] ?? 3) - (artOrder[b] ?? 3));
  for (const id of arts) {
    const c = CARDS[id];
    if (!hand().includes(id) || c.cost > spend()) continue;
    const t = E.target(s, focus[0]);
    if (!t) continue;
    const hp = t.F.reduce((n, u) => n + u.hp, 0), killAll = RULES.aiCombos !== false && t.F.length && hp <= 2 && E.vUnits(s, focus[0]).length;
    // Works taken to 0 come back as 2 if the French can dig, so do not hand them that (RULES.aiArtyWise).
    const back = cut => RULES.aiArtyWise && t.works <= cut && canDigBack(s, t);
    if (id === 'barrage') play(id, t.id, killAll ? 'damage' : (t.works >= ((H(s, 'V.barrageKill') || RULES.aiBarrageKill) ? 99 : H(s, 'V.barrageDig') ? 1 : 2) && !back(2)) || !t.F.length ? 'works' : 'damage');
    else if (id === 'katyusha' && (t.F.length >= 2 || (RULES.aiCombos !== false && t.F.length && t.F.every(u => u.hp <= 1)))) play(id, t.id);
    else if (id === 'mountain' && t.works > 0 && !(back(1) && t.works === 1)) play(id, t.id);
  }
  // Tunnel mine: on the most fortified sapped position in front of an attack.
  if (hand().includes('tunnel') && spend() >= CARDS.tunnel.cost) {
    const t = focus.map(f => E.target(s, f)).filter(t => t?.saped && t.works >= 2).sort((a, b) => b.works - a.works)[0];
    if (t) play('tunnel', t.id);
  }
  // Zig-zags cost that front its attack this turn, so only where an attack would not get through anyway.
  if (hand().includes('zigzag') && spend() >= 2) { const f = focus.find(x => E.target(s, x)?.works >= 2 && atk0(s, x) - def0(s, x) < -1); if (f) play('zigzag', E.target(s, f).id); }
  if (hand().includes('commissar') && spend() >= 1 && E.target(s, focus[0]) && atk0(s, focus[0]) - def0(s, focus[0]) >= -2) play('commissar', E.target(s, focus[0]).id);
  // Flak when French air can hurt: Ammo for it, air cards still to come, and a big stack where it would land (napalm
  // kills a stack of weak units). Hidden batteries when Counter-battery is likely: Siege 2 or more and it is unplayed.
  if (RULES.aiCombos === false) {
    if (hand().includes('flak') && spend() >= 1 && R() < 0.5) play('flak');
    if (hand().includes('hidden') && spend() >= 1 && R() < 0.4) play('hidden');
  } else {
    const stack = Math.max(0, ...focus.map(f => E.vUnits(s, f).length));
    if (hand().includes('flak') && spend() >= 1 && s.ammo >= 1 && airLeft(s) && stack >= 3) play('flak');
    if (hand().includes('hidden') && spend() >= 1 && s.siege >= 2 && !s.hidden && !s.discard.F.includes('counterbty')) play('hidden');
  }
  // Saps where the Works are.
  // A sap the French can dig straight back is wasted (RULES.aiSapWise): then the supply goes to men.
  for (const f of H(s, 'V.sapNever') ? [] : focus) if (spend() >= E.sapPrice(s) && E.target(s, f)?.works > 0 && (RULES.sapLate ? E.vUnits(s, f).length && sapWorth(s, f) : stanceV(s) === 'sap' || !RULES.aiSapWise || !canDigBack(s, E.target(s, f)))) E.sap(s, f);
  let guard = 0;
  while (spend() >= RULES.recruit.main && guard++ < 20) {
    const f = arrive.find(x => room(s, x) > 0);
    if (!f) break;
    E.recruit(s, f, 'main');
  }
  // The Dummy positions card is kept for the commit, where it thickens a bluff or a drain (RULES.aiAssault 'smart').
  if (RULES.aiAssault !== 'smart' && hand().includes('dummy') && s.supply >= 2) { const f = open.find(x => !focus.includes(x)); if (f && E.target(s, f)) play('dummy', E.target(s, f).id); }
  // RULES.aiRear 'risk' or 'path': leave the weakest attacker behind at each lost position the French could retake from
  // next door, as long as at least two attackers go on (one if the French next door outnumber what would stay).
  // Rear guards big enough that the French next door (all but one unit per position, as they keep) cannot wipe them out
  // or cannot outlast their fire; where that would leave fewer than two attackers, none (a lone weak guard only feeds them).
  if (RULES.aiRear && temper === 'grind') for (const f of open) {
    const t = E.target(s, f);
    for (const id of E.exposed(s, f).concat(FRONTS[f].pos.filter(x => E.point(s, x).V.length && E.point(s, x) !== t))) {
      const spare = neighbours(id).filter(n => n !== t?.id).map(n => E.point(s, n)).filter(q => q.owner === 'F')
        .flatMap(q => [...q.F].sort((a, b) => UNITS[a.type].str - UNITS[b.type].str).slice(1));
      const A = spare.reduce((n, u) => n + UNITS[u.type].str, 0), life = spare.reduce((n, u) => n + u.hp, 0);
      const here = () => E.point(s, id).V;
      const safe = () => { const g = here(); const D = g.reduce((n, u) => n + UNITS[u.type].str, 0), hp = g.reduce((n, u) => n + u.hp, 0); return g.length && (A - D < hp || life <= g.length * RULES.fire); };
      while (!safe()) {
        const men = E.vUnits(s, f);
        if (men.length < 3) break;
        const i = men.reduce((b, u, j) => (UNITS[u.type].str < UNITS[men[b].type].str ? j : b), 0);
        if (E.rearGuard(s, f, i, id)) break;
      }
      const ok = safe();
      if (!ok) E.rejoin(s, id);
      E.note(s, `Viet Minh computer, rear guard at ${E.name(id)}: French spare units next door Attack ${A}, HP ${life}. ${ok ? `Left ${here().length} unit(s), Attack ${here().reduce((n, u) => n + UNITS[u.type].str, 0)}.` : 'None left: a guard big enough would leave fewer than two attackers.'}`, { ai: 'V', rear: id, frenchAttack: A, frenchHp: life, guard: here().length });
    }
  }
  // Cards with no use now are turned into supply, keeping a hand for later.
  // Supply dumps when supply would be left over after the Assault cards (it keeps up to 4 into next turn).
  if (RULES.aiCombos !== false && hand().includes('dumps') && s.supply - keep >= 2) play('dumps');
  // (Stops if the card cannot be played, e.g. the game ended mid-plan when a position was taken at once.)
  while (hand().filter(id => id !== 'forcepace').length > 5) { const ok = id => id !== 'forcepace' && !CARDS[id].noCash; const i = hand().findIndex(id => CARDS[id].kind === 'logistics' && ok(id)); if (E.playOr(s, 'V', i >= 0 ? i : hand().findIndex(ok))) break; }
}

// The commander's last step of the turn: its skill slips are logged after it.
export function commitV(s, k) {
  commitV0(s, k);
  slips(s, 'V', k);
}
function commitV0(s, k) {
  if (RULES.aiAssault === 'smart') return commitSmart(s, k);
  const fronts = E.activeFronts(s).filter(f => E.vUnits(s, f).length && !s.mods.noAssault?.[f]);
  const margin = f => atk0(s, f) - def0(s, f) - 1;
  const ranked = [...fronts].sort((a, b) => margin(b) - margin(a));
  for (const f of ranked.slice(0, RULES.assaultMax)) {
    const m = margin(f);
    let v;
    if (!sharpAt(k, s, 'V','assault strength')) v = Math.floor(R() * 4);
    else if (m >= -1) v = m >= 2 ? 2 : 3;
    else if (m >= -4) v = R() < 0.5 ? 0 : 2;
    else v = R() < 0.35 ? 0 : null;
    if (v === null) continue;
    while (v > 0 && v > s.supply) v--;
    E.setAssault(s, f, v);
  }
  const placed = Object.keys(s.commit.assault);
  if (placed.length) {
    const best = placed.reduce((a, b) => (margin(a) + s.commit.assault[a] >= margin(b) + s.commit.assault[b] ? a : b));
    const forced = s.fixed?.effort && placed.includes(s.fixed.effort) ? s.fixed.effort : null;
    const planned = placed.includes(s.aiFocus) ? s.aiFocus : best;
    E.setEffort(s, forced || (sharpAt(k, s, 'V','main assault front') ? planned : pickOne(placed)));
    E.setOrder(s, 'V', chooseOrder(s, 'V', k));
  }
  E.commit(s, 'V');
}

// RULES.aiAssault 'smart' (owner, 2026-12-28 22:19): front by front the computer attacks, feints or holds, and picks
// its main assault, by its edge there as it reads it. Its mistakes are misreadings of the edge (more at lower skill),
// not random cards, and its temperament moves the lines: a bold commander attacks at worse odds, feints more and aims
// the main assault at the most valuable ground; a patient one holds until the odds are good and puts the main assault
// where the edge is biggest. Late in the battle and behind on the track, both take more risks.
const lookInfo = s => s.aiLookLast?.turn === s.turn ? s.aiLookLast : null;
function commitSmart(s, k) {
  const fronts = E.activeFronts(s).filter(f => E.vUnits(s, f).length && !s.mods.noAssault?.[f]);
  const b = mood(s, 'V'), late = behind(s) ? 1 : 0;
  const misread = () => (R() * 2 - 1) * 3 * (1 - k);
  // What it has learned of French dummy garrisons (owner, 2026-12-28 22:50): a visible unit may be a fake.
  const doubt = doubtV(s);
  // The edge before cards, as read: a French Reserve card is expected where one could go (−1).
  const edge = Object.fromEntries(fronts.map(f => [f, atk0(s, f) - defV(s, f) - 1 + misread()]));
  const attackAt = (RULES.aiAttackAt ?? -1.5) - b - late, feintAt = attackAt - 1 + 0.5 * b;
  const ground = f => (f === 'claudine' ? 3 : FRONTS[f].line === 'inner' ? 1 : 0);
  const plan = {}, why = [];
  let feints = 0, shape = 'normal';
  // The push on Claudine: it takes the main assault and the first supply, unless one big blow is being gathered.
  const pushing = s.aiPush === s.turn && fronts.includes('claudine') && !!E.target(s, 'claudine');
  const wait = pushing && massing(s, atk0(s, 'claudine') - defV(s, 'claudine') + 2);
  if (wait) { s.aiMassed = s.turn; why.push('Claudine held back one turn to gather a bigger attack'); }
  const st = stanceV(s), wide = st === 'feint' || (st === 'stretch' && !striking(s));
  const patient = !late && ((st === 'massed' && !striking(s)) || st === 'sap'); // waits rather than go in at bad odds
  // A feint costs supply (RULES.feintCost, owner 2027-01-01): budgeted like any card, and worth most where there are Works to sap.
  const fc = RULES.feintCost || 0, spent = () => Object.values(plan).reduce((a, v) => a + (v || fc), 0), room = () => s.supply - spent() >= fc;
  const saps = f => (E.target(s, f)?.works || 0) > 0, cheap = f => (E.target(s, f)?.F.length || 0) <= (RULES.aiFeintGarr ?? 99);
  const ranked = [...fronts].sort((x, y) => edge[y] - edge[x]);
  // Early on a hopeless push is not forced; in the last three turns it always goes in.
  const press = pushing && !wait && (TURNS - s.turn <= 2 || edge.claudine >= attackAt - 3);
  const forced = s.fixed?.effort && fronts.includes(s.fixed.effort) ? s.fixed.effort : press ? 'claudine' : null;
  if (forced === 'claudine') { ranked.splice(ranked.indexOf('claudine'), 1); ranked.unshift('claudine'); }
  if (wait) ranked.splice(ranked.indexOf('claudine'), 1);
  const hand = () => s.hands.V;
  const dummy = f => { const i = hand().indexOf('dummy'); if (i < 0 || s.supply < CARDS.dummy.cost || !E.target(s, f)) return false; return !E.playCard(s, 'V', i, E.target(s, f).id); };
  // All in (owner, 2026-12-28 22:50): planned in planV; one front gets everything, no decoys.
  const allIn = s.aiAllIn === s.turn && fronts.includes(s.aiFocus) && !forced;
  // Draining Ammo: no strong attack anywhere, the French rich in Ammo: feints only (and a dummy card), so their Reserve
  // cards are spent for nothing while the Viet Minh build up. A patient commander does it more.
  const drain = !allIn && !forced && !late && RULES.aiDrain !== false && fronts.length >= 2 && !fronts.some(f => edge[f] >= 1)
    && s.ammo >= (RULES.aiDrainAmmo ?? 5) && R() < 0.45 - 0.2 * b;
  if (allIn) {
    const f = s.aiFocus;
    plan[f] = Math.min(3, s.supply);
    shape = 'allIn';
    why.push(`all in at ${FRONTS[f].name}: attack ${plan[f]} (edge ${edge[f].toFixed(1)})`);
    for (const x of ranked) if (x !== f && edge[x] >= 1 && s.supply - spent() >= 1) { plan[x] = Math.min(2, s.supply - spent()); why.push(`${FRONTS[x].name} easy attack ${plan[x]} (edge ${edge[x].toFixed(1)})`); }
  } else if (drain) {
    shape = 'drain';
    for (const f of ranked.filter(x => edge[x] >= feintAt - 1 && cheap(x)).slice(0, RULES.feintMax ?? 3)) { if (!room()) break; plan[f] = 0; why.push(`${FRONTS[f].name} feint to drain Ammo (edge ${edge[f].toFixed(1)})`); }
    const spare = ranked.filter(f => plan[f] === undefined);
    if (spare.length && dummy(spare[0])) why.push(`dummy card at ${FRONTS[spare[0]].name}`);
    if (!Object.keys(plan).length) shape = 'normal';
  }
  if (shape === 'normal') for (const f of ranked) {
    const m = edge[f];
    if (Object.keys(plan).length >= RULES.assaultMax) break;
    if (m >= attackAt + stanceLine(s, f, late) || f === forced) {
      // Every point over the defence is damage, so the card is as big as can be afforded (2 where the edge is already
      // wide, unless the commander is bold).
      let v = m >= 2 && b < 0.3 && !(press && f === 'claudine') ? 2 : 3;
      while (v > 0 && v > s.supply - spent()) v--;
      if (!v && !room()) { why.push(`${FRONTS[f].name} hold: no supply (edge ${m.toFixed(1)})`); continue; }
      plan[f] = v;
      why.push(`${FRONTS[f].name} ${v ? `attack ${v}` : 'feint (no supply for more)'} (edge ${m.toFixed(1)})`);
    } else if (m >= feintAt - (saps(f) ? RULES.aiSapReach ?? 0 : 0) && feints < (wide ? 3 : 2) && room() && cheap(f) && R() < (wide ? 0.85 : saps(f) ? 0.45 + 0.3 * b : RULES.aiBareFeint ?? 0.2)) {
      plan[f] = 0; feints++;
      why.push(`${FRONTS[f].name} feint (edge ${m.toFixed(1)})`);
    } else why.push(`${FRONTS[f].name} hold (edge ${m.toFixed(1)})`);
  }
  // Nobody attacks: a bold or desperate commander still goes in at its best front.
  if (shape === 'normal' && !patient && !Object.values(plan).some(v => v > 0) && ranked.length && (late || R() < 0.25 + 0.5 * Math.max(0, b))) {
    const f = ranked[0];
    delete plan[f];
    plan[f] = Math.min(3, Math.max(1, s.supply - spent()));
    if (s.supply - spent() + plan[f] < 1) plan[f] = 0;
    why.push(`${FRONTS[f].name} goes in anyway`);
  }
  // Three fronts: now and then a third front gets a feint too, to spread the Reserve cards thinner.
  if (shape === 'normal' && Object.values(plan).some(v => v > 0) && Object.keys(plan).length === 2 && Object.values(plan).filter(v => v === 0).length < (RULES.feintMax ?? 99) && room() && R() < 0.3 + 0.2 * b) {
    const f = ranked.find(x => plan[x] === undefined && edge[x] >= feintAt - 1 && cheap(x));
    if (f) { plan[f] = 0; shape = 'three'; why.push(`${FRONTS[f].name} feint as a third front (edge ${edge[f].toFixed(1)})`); }
  }
  if (H(s, 'V.assault1')) for (const f of Object.keys(plan)) plan[f] = Math.min(1, plan[f]);
  if ((H(s, 'V.noFeint') || RULES.aiNoFeint)) for (const f of Object.keys(plan)) if (!plan[f]) delete plan[f];
  if (H(s, 'V.feintAll')) for (const f of fronts) plan[f] ??= 0;
  for (const [f, v] of Object.entries(plan)) E.setAssault(s, f, v);
  if (H(s, 'V.assault3')) for (const f of ranked) for (let v = 3; v > (s.commit.assault[f] ?? 0); v--) if (!E.setAssault(s, f, v)) break;
  // A front that shows one unit more than it should may hide mines or a dummy: now and then, more the more it has
  // found before, the weakest unit goes in front to take the mines (owner, 2026-12-29 16:45).
  for (const f of Object.keys(plan)) {
    if (!E.fakeAt(s, f) || RULES.aiMines === false) continue;
    const list = E.vUnits(s, f);
    const weak = list.reduce((w, u, i) => (u.hp < list[w].hp ? i : w), 0);
    if (weak > 0 && R() < 0.25 + 0.5 * Math.min(1, doubtV(s))) { E.leadWith(s, f, weak); why.push(`${FRONTS[f].name}: the weakest unit goes in front, in case of mines`); E.stat(s, 'mineBait'); }
  }
  // A position that shows a garrison has to be assaulted, even if it is only lit dugouts (they cannot tell).
  for (const f of E.activeFronts(s)) {
    const t = E.target(s, f);
    if (t && !t.F.length && E.fakeOn(s, t.id) && E.vUnits(s, f).length && !(s.commit.assault[f] > 0)) E.setAssault(s, f, 1);
  }
  const placed = Object.keys(s.commit.assault), real = placed.filter(f => s.commit.assault[f] > 0);
  let how = '', kind = shape;
  if (placed.length) {
    const pool = real.length ? real : placed;
    // A patient commander puts the main assault where its edge is biggest; a bold one leans to valuable ground.
    const score = f => edge[f] + s.commit.assault[f] + Math.max(0, b) * ground(f) + (f === s.aiFocus ? 0.5 : 0);
    let main = pool.reduce((x, y) => (score(x) >= score(y) ? x : y));
    how = real.length > 1 ? 'one strong attack as the main assault, the others to split the Reserve cards' : real.length ? 'biggest edge' : 'the feint with the best edge';
    let plan2 = 'honest';
    // Two attacks or more (owner, 2026-12-28 22:38). The French see where the main assault is, not how strong any card
    // is, so the computer has four ways to set up its two best attacks:
    //  1. two fairly equal attacks (edges within 1.5): either can be the main assault, picked by a toss (a bold
    //     commander leans to the more valuable ground);
    //  2. the strong one is the main assault and the weaker one splits the French Reserve cards (the honest default);
    //  3. a bluff: the weaker one is the main assault, with the order and the French Reserve cards drawn there, while
    //     the strong one is left to win on its own (only when the strong one can win through a Reserve card, edge 1+,
    //     and the weaker one has a chance with the main-assault order, edge −1 or better);
    //  4. or a feint is the main assault (below), the real blow elsewhere.
    // Cases 3 and 4 are bluffs: by temperament about half the time it can for the boldest, 1 in 20 for the most patient,
    // a quarter as likely the turn after a bluff. Any of these can be no bluff at all.
    // Patterns across turns (owner, 2026-12-28 22:50): after a bluff at X, a real main assault at X next turn (a double
    // bluff); after an honest main assault at Y, staying at Y while it is still among the best (steady), and the longer
    // it stays, the likelier a bluff to break the pattern.
    const last = s.aiMains?.at(-1), prev = last?.turn === s.turn - 1 ? last : null;
    const streak = (() => { let n = 0; for (let i = (s.aiMains?.length || 0) - 1; i >= 0; i--) { const m = s.aiMains[i]; if (m.turn !== s.turn - 1 - n || m.front !== prev?.front || m.bluff) break; n++; } return n; })();
    const bluffing = !forced && RULES.aiBluff !== false && (!late || RULES.aiBluffLate) && shape !== 'allIn' && shape !== 'drain';
    const p = (st === 'feint' ? 0.85 : 0.3 + 0.25 * b) * (s.aiBluffed === s.turn - 1 ? 0.25 : 1) * (1 + 0.3 * Math.min(3, streak));
    const byEdge = [...real].sort((x, y) => edge[y] - edge[x]);
    const strong = real.filter(f => edge[f] >= 1);
    let settled = false;
    if (forced && placed.includes(forced)) { main = forced; how = s.fixed ? 'fixed plan' : 'the push on Claudine'; plan2 = s.fixed ? 'fixed' : 'push'; settled = true; }
    else if (shape === 'allIn' || shape === 'drain') { plan2 = shape; settled = true; }
    else if (pool.length > 1 && R() < (1 - k) * 0.5) { main = pickOne(pool); how = 'a hunch'; plan2 = 'hunch'; settled = true; }
    else if (RULES.aiPatterns !== false && prev?.bluff && real.includes(prev.front) && edge[prev.front] >= -0.5 && R() < 0.35 + 0.2 * b) {
      main = prev.front; how = `a double bluff: last turn's fake main assault at ${FRONTS[main].name} is real this time`; plan2 = 'doubleBluff'; settled = true;
    } else if (RULES.aiPatterns !== false && prev && !prev.bluff && real.includes(prev.front) && byEdge.length && edge[prev.front] >= edge[byEdge[0]] - 1.5 && R() < 0.5 - 0.2 * b) {
      main = prev.front; how = `steady: the main assault stays at ${FRONTS[main].name} (${streak + 1} turns running)`; plan2 = 'steady';
    } else if (byEdge.length >= 2 && edge[byEdge[0]] - edge[byEdge[1]] < 1.5) {
      const [x, y] = byEdge, lean = 0.5 + 0.25 * Math.max(0, b) * Math.sign(ground(x) - ground(y));
      main = R() < lean ? x : y;
      how = `two fairly equal attacks: main at ${FRONTS[main].name}, ${FRONTS[main === x ? y : x].name} just as strong`;
      plan2 = 'equal';
    }
    let bluffed = false;
    if (bluffing && !settled && strong.length) {
      // Case 3 candidates: a weaker real attack that could win with the main-assault order.
      const weaker = byEdge.filter(f => edge[f] >= -1 && edge[f] < edge[byEdge[0]] - 1.5 && !strong.every(g => g === f));
      // Case 4 candidates: a feint, or a held front not too weak to take a 0 card.
      let fake = placed.filter(f => s.commit.assault[f] === 0);
      if (!fake.length && placed.length < RULES.assaultMax && placed.filter(f => s.commit.assault[f] === 0).length < (RULES.feintMax ?? 99)) fake = fronts.filter(f => !placed.includes(f) && edge[f] >= feintAt - (RULES.aiBluffReach ?? 3));
      if ((weaker.length || fake.length) && R() < p) {
        const useWeak = weaker.length && (!fake.length || R() < 0.5);
        const again = s.aiBluffed === s.turn - 1 ? ', bluffing two turns running' : streak >= 2 ? `, breaking ${streak + 1} turns at ${FRONTS[prev.front].name}` : '';
        if (useWeak) {
          main = weaker[0];
          const blow = strong.filter(f => f !== main);
          how = `a bluff: the weaker attack at ${FRONTS[main].name} is the main assault, the strong one at ${blow.map(f => FRONTS[f].name).join(', ')}${again}`;
          plan2 = 'bluffWeak';
        } else {
          main = fake.reduce((x, y) => (edge[x] >= edge[y] ? x : y));
          if (s.commit.assault[main] === undefined) E.setAssault(s, main, 0);
          how = `a bluff: a feint at ${FRONTS[main].name}, the real blow at ${strong.map(f => FRONTS[f].name).join(', ')}${again}`;
          plan2 = 'bluffFeint';
        }
        // A dummy card on one more front now and then, to thicken the bluff.
        const spare = fronts.filter(f => s.commit.assault[f] === undefined && !s.mods.dummy.includes(f));
        if (spare.length && R() < 0.5 && dummy(spare[0])) how += `, and a dummy card at ${FRONTS[spare[0]].name}`;
        s.aiBluffed = s.turn;
        bluffed = true;
        E.stat(s, 'bluffs');
      }
    }
    // Lookahead (owner, 2026-12-29 14:00): some turns, by skill, the commander plays its candidate main assaults out on a
    // copy of the battle against the French computer's likely reply (their commit and the fights; not the cards they would
    // play first, which it cannot see) and keeps the one that does best on average. RULES.aiLook 'V' turns it on;
    // aiLookN copies per candidate; aiLookAt how much better a candidate must be to change its mind.
    let look = null;
    if (RULES.aiLook === 'V' || RULES.aiLook === 'both') {
      const cands = [...new Set([main, ...[...placed].sort((x, y) => edge[y] - edge[x])])].slice(0, 4);
      if (!forced && !s.noLook && cands.length >= 2 && R() < k) {
        const n = RULES.aiLookN ?? 3, kF = RULES.aiLookSkill ?? 0.57;
        const score = {};
        for (const f of cands) {
          let total = 0;
          for (let i = 0; i < n; i++) {
            dryRun(() => {
              const c = structuredClone(s);
              c.noLook = true;
              // It plays the battle as it sees it: a French dummy garrison is a real Colonial infantry in the copy.
              for (const x of c.fakes || []) { const p = E.point(c, x.pos); if (E.fakeOn(c, x.pos)) p.F.push({ type: 'colonial', hp: UNITS.colonial.hp, uid: ++c.uid, moved: 0 }); }
              c.fakes = [];
              E.setEffort(c, f);
              E.setOrder(c, 'V', chooseOrder(c, 'V', k));
              E.commit(c, 'V');
              commitF(c, kF);
              E.resolve(c);
              total += c.track - s.track + (c.over ? (c.over.winner === 'V' ? 15 : -15) : 0);
            });
          }
          score[f] = +(total / n).toFixed(2);
        }
        const best = cands.reduce((x, y) => (score[y] > score[x] ? y : x));
        look = { score, before: main, after: main };
        if (best !== main && score[best] - score[main] >= (RULES.aiLookAt ?? 0.5)) {
          how += `; on a closer look the main assault goes to ${FRONTS[best].name} instead (${Object.entries(score).map(([f, v]) => `${FRONTS[f].name} ${v >= 0 ? '+' : ''}${v}`).join(', ')})`;
          main = best; look.after = best;
          if (bluffed && s.commit.assault[best] > 0 && strong.includes(best)) bluffed = false;
          E.stat(s, 'lookChanged');
        } else how += `; on a closer look it stays (${Object.entries(score).map(([f, v]) => `${FRONTS[f].name} ${v >= 0 ? '+' : ''}${v}`).join(', ')})`;
        E.stat(s, 'looks');
        s.aiLookLast = { turn: s.turn, ...look };
      }
    }
    E.stat(s, `plan_${plan2}`);
    if (shape === 'three') E.stat(s, 'plan_threeFronts');
    kind = plan2;
    (s.aiMains ||= []).push({ turn: s.turn, front: main, bluff: bluffed });
    E.setEffort(s, main);
    E.setOrder(s, 'V', chooseOrder(s, 'V', k));
  }
  E.note(s, `Viet Minh computer, assaults (temperament ${b.toFixed(2)}${late ? ', late and behind' : ''}${doubt ? `, doubting French units by ${doubt.toFixed(1)}` : ''}; attack line ${attackAt.toFixed(1)}, feint line ${feintAt.toFixed(1)}): ${why.join('; ') || 'nowhere to attack'}.${s.commit.effort ? ` Main assault ${FRONTS[s.commit.effort].name} (${how}).` : ''}`, { ai: 'V', assaults: { ...s.commit.assault }, edge, main: s.commit.effort, how, kind, shape, look: lookInfo(s), doubt, attackAt, feintAt, drainTried: drain, allIn, history: (s.aiMains || []).slice(-4), supplyLeft: s.supply, frenchAmmo: s.ammo, bluffChance: s.commit.effort ? +((0.3 + 0.25 * b) * (s.aiBluffed === s.turn - 1 ? 0.25 : 1)).toFixed(2) : null });
  splitV(s, k);
  E.commit(s, 'V');
}

// French lookahead (owner, 2026-12-29 14:11; RULES.aiLook 'both'): a retake or a pull-back is tried on copies of the
// battle, with and without it, played on through this turn's fights and the whole next turn (both computers, with no
// lookahead of their own inside the copy). The score is how far the track ends up on the French side.
function playOutF(c, kF) {
  c.noLook = true;
  dryRun(() => {
    commitF(c, kF);
    E.resolve(c);
    if (c.over) return;
    learn(c);
    E.startTurn(c);
    aiTurn(c, 'V', RULES.aiLookSkillV ?? 0.56);
    if (c.over) return;
    aiTurn(c, 'F', kF);
    E.resolve(c);
  });
  return -c.track + (c.over ? (c.over.winner === 'F' ? 15 : -15) : 0);
}
// Returns null when it does not look; otherwise { yes, no, go } with the average scores.
function lookF(s, k, act) {
  if ((RULES.aiLook !== 'both' && RULES.aiLook !== 'F') || s.noLook || R() >= k) return null;
  const n = RULES.aiLookN ?? 3, kF = RULES.aiLookSkill ?? 0.57;
  let yes = 0, no = 0;
  for (let i = 0; i < n; i++) {
    const a = structuredClone(s); a.noLook = true; dryRun(() => act(a)); yes += playOutF(a, kF);
    const b = structuredClone(s); b.noLook = true; no += playOutF(b, kF);
  }
  yes /= n; no /= n;
  E.stat(s, 'looksF');
  return { yes: +yes.toFixed(2), no: +no.toFixed(2) };
}

// ---------- French ----------
// How much a front threatens, as the French see it: units, any Assault card they can see, and the main assault.
// RULES.aiLearn (owner, 2026-12-28 22:50): the French commander learns, battle by battle, how often the main assault
// was a bluff (a feint, or a fight that failed while another front's went through) and how often a marked front was
// empty (a feint or a dummy card), and trusts them less in proportion (with a prior, so one bluff does not undo it).
const trust = (s, key) => { if (RULES.aiLearn === false) return 1; const l = s.learnF?.[key]; return l ? 1 - Math.min(0.8, 1.5 * l.fake / (l.n + 3)) : 1; };
const danger = (s, f) => atk0(s, f) + (E.marked(s).includes(f) ? 1.5 * trust(s, 'marks') : 0) + (s.commit.effort === f ? 2 * trust(s, 'mains') : 0) - def0(s, f);

export function keepF(s, k) {
  // Napalm is kept over a unit (owner, 2026-12-30: it kills 4–6 attackers a play in the player's games).
  const value = id => { const c = CARDS[id]; return (c.unit ? 4 : 0) + (c.kind === 'logistics' && s.ammo < 5 ? 3 : 0) + (c.kind === 'support' ? 2 : 0) + (id === 'napalm' && RULES.aiNapalm !== false ? 3 : 0) + (RULES.aiSharp !== false && STRIKES.includes(id) ? 1.5 : 0) + (c.boost ? 1.5 : 0) + R(); };
  const order = s.offer.map((id, i) => [i, wise(k) ? value(id) : R()]).sort((a, b) => b[1] - a[1]);
  E.keepOffer(s, order.slice(0, 2).map(x => x[0]));
}

// RULES.aiSharp: how the French use their damage cards (owner, 2026-12-31 09:56). The computer was spending its Ammo on
// digging and turning B-26, 105mm and Napalm into +1 Ammo. Now it fires them first, where they hurt the attack most,
// keeps a card that has no good target yet (with its Ammo), and digs with what is left.
const STRIKES = ['napalm', 'b26', 'guns105', 'bearcat'];
// What a card would do to the front's attackers: Attack destroyed, plus a little for damage that only wounds.
function strikeWorth(s, id, units) {
  const base = { napalm: 2, b26: 3, guns105: 2, bearcat: 1 }[id];
  const n = base + (RULES.cardDmg?.[id] || 0) - (CARDS[id].air ? E.airCut(s) : 0);
  if (n <= 0) return 0;
  let left = n, v = 0;
  for (const u of units) {
    const hit = Math.min(u.hp, id === 'napalm' ? n : left);
    v += hit >= u.hp ? UNITS[u.type].str + 1 : 0.4 * hit;
    if (id !== 'napalm' && (left -= hit) <= 0) break;
  }
  return v;
}
function strikes(s) {
  const at = RULES.aiSharpAt ?? { napalm: 6, b26: 4, guns105: 3, bearcat: 2 };
  const rate = H(s, 'F.fireAll') ? 0.01 : H(s, 'F.fireBig') ? 2 : RULES.aiStrikeRate ?? 1;
  for (;;) {
    let best = null;
    for (const id of s.hands.F.filter(x => STRIKES.includes(x) && CARDS[x].cost <= s.ammo)) {
      for (const f of E.activeFronts(s)) for (const t of [E.target(s, f), E.splitPos(s, f)]) {
        if (!t || E.canPlay(s, 'F', id, t.id)) continue;
        // An attack coming in here this turn counts for more than units still waiting.
        // Less what the card costs the French side: Works at a position about to be hit (napalm, B-26), or a wounded
        // unit lost to short rounds (105mm).
        const own = (id === 'napalm' || id === 'b26') && E.marked(s).includes(f) && t.works > 0 ? 1.5 : id === 'guns105' && t.F[0] ? (t.F[0].hp <= 1 ? 2 : 0.5) : 0;
        const v = strikeWorth(s, id, E.foeAt(s, t).V) * (E.marked(s).includes(f) ? 1.3 : 1) * (s.commit.effort === f ? 1.2 : 1) - own;
        // Late on, any hit is better than a card left in hand.
        if (v > 0 && v >= at[id] * rate * (s.turn >= 10 ? 0.5 : 1) && (!best || v - at[id] > best.over)) best = { id, f, t, v, over: v - at[id] };
      }
    }
    // The staging camps: men who will be at the wire next turn, and no cost to the French positions.
    for (const id of s.hands.F.filter(x => STRIKES.includes(x) && x !== 'bearcat' && CARDS[x].cost <= s.ammo)) {
      for (const camp of Object.keys(s.camps || {})) {
        const units = E.inCamp(s, camp);
        const guns = E.gunsAt(s, camp) ? RULES.aiGunWorth ?? 5 : 0;
        if (!units.length && !guns) continue;
        const v = strikeWorth(s, id, units) * (RULES.aiCampWeight ?? 1) + guns;
        if (v > 0 && v >= at[id] * rate * (s.turn >= 10 ? 0.5 : 1) && (!best || v - at[id] > best.over)) best = { id, camp, v, over: v - at[id] };
      }
    }
    if (!best) return;
    if (best.camp) {
      E.note(s, `French computer: ${CARDS[best.id].name} on the ${E.name('camp:' + best.camp)} (worth ${best.v.toFixed(1)}).`, { ai: 'F', strike: best.id, camp: best.camp, worth: best.v });
      if (E.playCard(s, 'F', s.hands.F.indexOf(best.id), 'camp:' + best.camp)) return;
      continue;
    }
    E.note(s, `French computer: ${CARDS[best.id].name} on ${FRONTS[best.f].name}, the biggest threat it can reach (worth ${best.v.toFixed(1)}).`, { ai: 'F', strike: best.id, front: best.f, worth: best.v });
    if (E.playCard(s, 'F', s.hands.F.indexOf(best.id), best.t.id)) return;
  }
}

export function planF(s, k) {
  const fm = mood(s, 'F'); // drawn at the first plan, so every battle has one
  const hand = () => s.hands.F;
  const play = (id, at) => { const i = hand().indexOf(id); return i >= 0 && !E.playCard(s, 'F', i, at); };
  if (H(s, 'F.fireNever')) burn(s, 'F', c => c.kind === 'support');
  if (H(s, 'F.tacticNever') || (RULES.aiNoTactics && !H(s, 'F.tacticAlways'))) burn(s, 'F', c => ['hold', 'feign', 'wire', 'mines', 'decoy'].includes(c.id));
  if (H(s, 'F.unitsNever')) burn(s, 'F', c => c.unit);
  // Tactic cards worth more as supply than on the table (RULES.aiCashF).
  if (!H(s, 'F.tacticAlways')) for (const id of RULES.aiCashF || []) burn(s, 'F', c => c.id === id);
  if (s.ammo < 8) for (const id of ['airlift', 'nightdrop']) if (hand().includes(id)) play(id);
  // Counter-battery (RULES.aiCB, test): fired first while any Ammo is left, when the Siege counts (perm/siege modes) or
  // their guns can be silenced (silence mode); never into Hidden batteries the Viet Minh showed.
  if (!H(s, 'F.cbNever') && RULES.aiCB && hand().includes('counterbty') && s.ammo >= E.costOf(s, 'counterbty') && !s.hidden && (s.gunsShown || RULES.cbMode === 'silence' || s.siege >= 2 || (RULES.cbMode === 'guns' && FRONT_IDS.some(f => E.vUnits(s, f).some(u => u.type === 'heavy'))))) play('counterbty');
  if (hand().includes('flight') && hand().length <= 3 && s.ammo >= 3) play('flight');
  const open = E.activeFronts(s).filter(f => E.target(s, f));
  const ranked = [...open].sort((a, b) => danger(s, b) - danger(s, a));
  const worst = sharpAt(k, s, 'F','ranking the threats') ? ranked : [...ranked].sort(() => R() - 0.5);
  if (H(s, 'F.unitsFirst')) for (const id of [...hand()]) {
    if (!CARDS[id].unit || CARDS[id].cost > s.ammo - 1) continue;
    const f = worst.find(x => E.target(s, x).F.length < 2 && danger(s, x) >= -1 && (x !== 'isabelle' || id === 'paradrop'));
    if (f) reinforce(s, id, E.target(s, f));
  }
  const sharp = RULES.aiSharp !== false && sharpAt(k, s, 'F','fire support');
  if (sharp) strikes(s);
  meetSplits(s, k);
  // Ammo spare after keeping some for Reserve cards; RULES.aiMoodWide: a careful commander keeps more back, a stubborn one less.
  const keep = () => s.ammo - Math.min(4, 2 + E.marked(s).length * 0.5) + (RULES.aiMoodWide ? fm * 1.5 : 0);
  { const id = s.commit.effort && keep() >= 1 && bestBoost(s, 'F', ['oncall', 'dugouts', 'plan'].filter(x => hand().includes(x))); if (id) play(id); }
  // Positions given up this turn: nothing is sent back into them (owner, 2027-01-01 16:00).
  left = new Set();
  // Hopeless garrisons fall back for free rather than die.
  // Nearest Claudine first, so a position further out does not fall back into one that is about to be given up.
  if (sharpAt(k, s, 'F','giving up a doomed position')) for (const f of [...open].sort((a, b) => DIST[E.target(s, a).id] - DIST[E.target(s, b).id])) {
    const t = E.target(s, f);
    const hp = t.F.reduce((n, u) => n + u.hp, 0);
    // RULES.aiMoodWide: a careful commander falls back sooner, a stubborn one holds on longer.
    const giveUp = H(s, 'F.pullEarly') ? 0 : stance(s, 'giveUp') ?? (RULES.aiMoodWide ? 5 + fm * 2.5 : 5);
    if (danger(s, f) >= giveUp && hp <= (H(s, 'F.pullEarly') ? 99 : stance(s, 'giveHp') ?? (RULES.aiMoodWide ? 2 - Math.round(fm) : 2)) && t.id !== 'claudine') {
      const back = neighbours(t.id).find(id => E.point(s, id).owner === 'F' && !left.has(id) && DIST[id] < DIST[t.id] && E.point(s, id).F.length < RULES.roomF && !E.canMarch(s, t.id, 0, id));
      if (back) {
        E.stat(s, 'fallBacks'); left.add(t.id);
        E.note(s, `French computer (${stanceF(s)}): falls back from ${E.name(t.id)} to ${E.name(back)} (danger ${danger(s, f).toFixed(1)} at or over ${giveUp.toFixed(1)}, garrison health ${hp}).`, { ai: 'F', fallBack: t.id, to: back, danger: danger(s, f), giveUp, hp, stance: stanceF(s) });
        for (let i = t.F.length - 1; i >= 0; i--) E.march(s, t.id, i, back);
      }
    } else if (t.F.length && danger(s, f) >= 0 && t.id !== 'claudine') {
      E.stat(s, 'stoodFast');
      E.note(s, `French computer (${stanceF(s)}): stays at ${E.name(t.id)} (danger ${danger(s, f).toFixed(1)}, would leave at ${giveUp.toFixed(1)}; garrison health ${hp}).`, { ai: 'F', stay: t.id, danger: danger(s, f), giveUp, hp, stance: stanceF(s) });
    }
  }
  // RULES.aiRetreat: a position won back in the last two turns, now facing an Assault card or a stronger attack, is given
  // up again before the fight: its units fall back to a French neighbour with room (free), so no unit is lost with it.
  if (RULES.aiRetreat && sharpAt(k, s, 'F','pulling back')) for (const f of open) {
    const t = E.target(s, f);
    if (!t.retakenTurn || t.retakenTurn < s.turn - 2 || t.id === 'claudine' || !(E.marked(s).includes(f) || danger(s, f) > 0)) continue;
    const pull = st => {
      const p = E.point(st, t.id);
      const back = neighbours(t.id).filter(id => E.point(st, id).owner === 'F' && E.point(st, id).F.length < RULES.roomF).sort((a, b) => DIST[a] - DIST[b]);
      for (let i = p.F.length - 1; i >= 0; i--) { const to = back.find(id => !E.canMarch(st, t.id, i, id)); if (to) E.march(st, t.id, i, to); }
    };
    // A stubborn commander holds won ground unless the attack is clearly stronger.
    let rule = !(RULES.aiMoods && mood(s, 'F') > 0.3 && danger(s, f) < 2 + mood(s, 'F') * 2);
    const look = lookF(s, k, pull), margin = RULES.aiLookAt ?? 0.5;
    let go = rule;
    if (look) {
      if (rule && look.no - look.yes >= margin) go = false;
      if (!rule && look.yes - look.no >= margin) go = true;
      E.note(s, `French computer, a closer look at pulling back from ${E.name(t.id)}: pulling back ${look.yes >= 0 ? '+' : ''}${look.yes}, holding ${look.no >= 0 ? '+' : ''}${look.no} (track spaces on the French side, two turns on). ${go === rule ? `Keeps to its first idea: ${go ? 'pull back' : 'hold'}.` : `Changes its mind: ${go ? 'pull back' : 'hold'}.`}`, { ai: 'F', look: 'retreat', at: t.id, ...look, rule, go });
      if (go !== rule) E.stat(s, 'lookChangedF');
    }
    if (!go) continue;
    E.stat(s, 'retreats'); left.add(t.id);
    E.note(s, `French computer: giving ${E.name(t.id)} up again before the attack (won back on turn ${t.retakenTurn}).`, { ai: 'F', retreat: t.id });
    pull(s);
  }
  // Claudine is the last line: once it is open, both its positions keep two units if they can.
  if (E.active(s, 'claudine')) for (const id of ['claudine5', 'claudine']) {
    const p = E.point(s, id);
    if (p.owner !== 'F' || left.has(id)) continue;
    for (const n of neighbours(id)) {
      const q = E.point(s, n);
      if (p.F.length >= 2 || q.owner !== 'F' || q.F.length < 2 || !sharpAt(k, s, 'F','moving a spare unit')) continue;
      const i = q.F.findIndex(u => u.moved !== s.turn);
      if (i >= 0 && E.marchCost(s, n, id) <= Math.max(0, keep())) E.march(s, n, i, id);
    }
    if (p.F.length < 2) for (const id2 of [...hand()]) if (CARDS[id2].unit && CARDS[id2].cost <= s.ammo - 1 && p.F.length < 2) reinforce(s, id2, p);
  }
  // A second road the attack could swing to next turn: keep a unit on it, the gates to Claudine first.
  if (sharpAt(k, s, 'F','covering the second road')) for (const f of open) for (const alt of E.reach(s, f)) {
    if (left.has(alt.id) || alt === E.target(s, f) || alt.F.length >= (E.CLAUDINE_GATES.includes(alt.id) ? 2 : 1)) continue;
    for (const n of neighbours(alt.id)) {
      const q = E.point(s, n);
      if (q.owner !== 'F' || q.F.length < 2 || open.some(x => E.target(s, x) === q)) continue;
      const i = q.F.findIndex(u => u.moved !== s.turn);
      if (i >= 0 && E.marchCost(s, n, alt.id) <= Math.max(0, keep()) && !E.march(s, n, i, alt.id)) break;
    }
  }
  // Reinforce the most threatened position with new units, then from next door.
  for (const id of [...hand()]) {
    const c = CARDS[id];
    if (!c.unit || c.cost > keep()) continue;
    const f = worst.find(x => E.target(s, x).F.length < RULES.roomF && !left.has(E.target(s, x).id) && (x !== 'isabelle' || id === 'paradrop'));
    if (f) reinforce(s, id, E.target(s, f));
  }
  for (const f of worst.slice(0, 2)) {
    if (danger(s, f) < 0) continue;
    const t = E.target(s, f);
    if (left.has(t.id)) continue;
    for (const n of neighbours(t.id)) {
      const q = E.point(s, n);
      if (q.owner !== 'F' || q.F.length < 2 || t.F.length >= RULES.roomF) continue;
      if (open.some(x => E.target(s, x) === q && danger(s, x) > -2)) continue;
      const i = q.F.findIndex(u => u.moved !== s.turn);
      if (i >= 0 && !H(s, 'F.moveNever') && E.marchCost(s, n, t.id) <= keep()) E.march(s, n, i, t.id);
    }
  }
  // RULES.aiCounter (true, or 'bold': a lone unit next door may go, and less Ammo is kept back): clear a lone guard off a taken front with napalm, a B-26 raid or 105mm fire, when that kills it outright
  // and a quiet French neighbour can then march in (the retake below). Once a turn.
  if (RULES.aiCounter && sharpAt(k, s, 'F','counter-attack')) for (const f of FRONT_IDS) {
    if (f === 'isabelle' || E.target(s, f)) continue;
    const guard = E.vUnits(s, f);
    if (!guard.length) continue;
    const from = FRONTS[f].pos.filter(id => E.point(s, id).owner === 'V').flatMap(id => neighbours(id).map(n => [n, id]))
      .find(([n]) => { const q = E.point(s, n); return q.owner === 'F' && q.F.length >= (RULES.aiCounter === 'bold' ? 1 : 2) && q.F.some(u => u.moved !== s.turn) && !open.some(x => E.target(s, x) === q && danger(s, x) > -2); });
    if (!from) continue;
    const cut = E.airCut(s), hp = guard.reduce((n, u) => n + u.hp, 0), most = Math.max(...guard.map(u => u.hp));
    const up = id => RULES.cardDmg?.[id] || 0;
    const kills = { guns105: hp <= 2 + up('guns105'), b26: hp <= 3 + up('b26') - cut, napalm: most <= 2 + up('napalm') - cut };
    const id = ['guns105', 'napalm', 'b26'].find(x => hand().includes(x) && kills[x] && CARDS[x].cost + E.marchCost(s, from[0], from[1]) <= (RULES.aiCounter === 'bold' ? s.ammo - 1 : keep()));
    if (id && play(id, E.camp(s, f).id)) break;
  }
  // Counter-attack a rear guard (RULES.counterRear) when spare units from quiet positions next door, each keeping one at
  // home, can wipe it out and outlast its fire: the position comes back and the attack in front is cut off.
  if (RULES.counterRear && RULES.retakeBehind && sharpAt(k, s, 'F','attacking a rear guard')) for (const f of FRONT_IDS) {
    const t = E.target(s, f);
    if (!t || !t.V.length) continue;
    for (const id of FRONTS[f].pos.filter(x => E.rearGuarded(s, x))) {
      const g = E.point(s, id).V, D = g.reduce((n, u) => n + UNITS[u.type].str, 0), hp = g.reduce((n, u) => n + u.hp, 0), fire = g.length * RULES.fire;
      const pool = [];
      for (const n of neighbours(id)) {
        const q = E.point(s, n);
        if (n === t.id || q.owner !== 'F' || FRONT_IDS.some(x => E.target(s, x) === q && E.vUnits(s, x).length)) continue;
        q.F.filter(u => u.moved !== s.turn).sort((a, b) => UNITS[b.type].str - UNITS[a.type].str).slice(0, Math.max(0, q.F.length - 1)).forEach(u => pool.push({ u, n }));
      }
      pool.sort((a, b) => UNITS[b.u.type].str - UNITS[a.u.type].str);
      const go = []; let A = RULES.counterBonus, life = 0;
      for (const x of pool) { if (A - D >= hp && life > fire + Math.max(0, D - A)) break; go.push(x); A += UNITS[x.u.type].str; life += x.u.hp; }
      if (!go.length || A - D < hp || life <= fire || E.marchCost(s, go[0].n, id) > s.ammo - 1) { E.note(s, `French computer: no attack on the rear guard at ${E.name(id)} (guard Attack ${D}, HP ${hp}; spare French Attack ${A}, HP ${life}).`, { ai: 'F', rearAttack: id, go: false }); continue; }
      E.note(s, `French computer: attacking the rear guard at ${E.name(id)} with ${go.length} unit(s), Attack ${A} against ${D}.`, { ai: 'F', rearAttack: id, go: true });
      for (const x of go) E.counter(s, x.n, E.point(s, x.n).F.indexOf(x.u), id);
      break;
    }
  }
  // RULES.aiRetake 'hard': look harder. Every empty lost position is ranked by what winning it back is worth (track
  // value, +3 for each front it closes again, +2 for each step it adds to the road to Claudine). A neighbour that is not
  // under attack this turn (no Viet Minh units at a front aimed at it) may send its spare unit, or its only unit when the
  // position is worth 2 or more, or bring a unit forward from a quiet position behind it first and send that one on.
  if (RULES.aiRetake === 'hard' && sharpAt(k, s, 'F','retaking ground')) {
    const busy = q => FRONT_IDS.some(x => E.target(s, x) === q && E.vUnits(s, x).length);
    const value = id => worth(id) + 3 * E.seals(s, id).length + 2 * E.delays(s, id) + (E.behindAttack(s, id) ? E.vUnits(s, E.point(s, id).front).length : 0);
    const free = q => q.F.findIndex(u => u.moved !== s.turn);
    const lost = s.points.filter(p => p.owner === 'V' && p.id !== 'claudine' && ((!E.target(s, p.front) && !E.vUnits(s, p.front).length) || E.behindAttack(s, p.id)) && !FRONTS.isabelle.pos.includes(p.id))
      // RULES.aiRetakeOuter false: skip the outer line, where new Viet Minh units can arrive straight back.
      .filter(p => RULES.aiRetakeOuter !== false || FRONTS[p.front].line !== 'outer' || E.behindAttack(s, p.id))
      .map(p => ({ id: p.id, v: value(p.id) })).sort((a, b) => b.v - a.v);
    if (lost.length) E.note(s, `French computer, retakes on offer: ${lost.map(x => `${E.name(x.id)} worth ${x.v}${E.behindAttack(s, x.id) ? ' (cuts off an attack)' : ''}`).join(', ')}. Temperament ${mood(s, 'F').toFixed(2)} (−1 careful, +1 stubborn), skill ${k}, Ammo ${s.ammo}.`, { ai: 'F', retakes: lost, mood: s.aiMood?.F });
    for (const { id, v } of lost) {
      if (E.point(s, id).owner !== 'V') continue;
      // A careful French commander passes over ground worth little; a stubborn one goes for it; and now and then either
      // misjudges (skill).
      if (RULES.aiMoods && wise(k) && v + mood(s, 'F') * 1.5 < 1.5) continue;
      if (RULES.aiMoods && !wise(k) && R() < 0.5) continue;
      const spend = v >= 2 ? s.ammo - 1 : keep();
      const retake = st => {
        const busyS = q => FRONT_IDS.some(x => E.target(st, x) === q && E.vUnits(st, x).length);
        let done = false;
        for (const n of neighbours(id)) {
          const q = E.point(st, n);
          if (q.owner !== 'F' || busyS(q) || E.marchCost(st, n, id) > spend) continue;
          const i = free(q);
          if (i < 0) continue;
          if (q.F.length >= 2 || v >= 2) { done = !E.march(st, n, i, id); if (done) break; }
          // Bring a unit forward from behind, then send the one already here.
          for (const r of neighbours(n)) {
            const b = E.point(st, r);
            if (b.owner !== 'F' || r === id || busyS(b) || b.F.length < 2) continue;
            const j = free(b);
            if (j < 0 || E.march(st, r, j, n)) continue;
            const i2 = free(q);
            done = i2 >= 0 && !E.march(st, n, i2, id);
            break;
          }
          if (done) break;
        }
        return done;
      };
      const look = lookF(s, k, retake);
      if (look) {
        const skip = look.no - look.yes >= (RULES.aiLookAt ?? 0.5);
        E.note(s, `French computer, a closer look at retaking ${E.name(id)}: retaking ${look.yes >= 0 ? '+' : ''}${look.yes}, leaving it ${look.no >= 0 ? '+' : ''}${look.no} (track spaces on the French side, two turns on). ${skip ? 'Changes its mind: leaves it.' : 'Goes ahead.'}`, { ai: 'F', look: 'retake', at: id, value: v, ...look, skip });
        if (skip) { E.stat(s, 'lookChangedF'); continue; }
      }
      retake(s);
    }
  }
  // Test setting RULES.aiRetake: march back into lost positions left empty, from a quiet neighbour with units to spare.
  if (RULES.aiRetake && RULES.aiRetake !== 'hard' && sharpAt(k, s, 'F','retaking an empty position')) for (const lost of s.points.filter(p => p.owner === 'V' && !p.V?.length && p.id !== 'claudine')) {
    for (const n of neighbours(lost.id)) {
      const q = E.point(s, n);
      if (q.owner !== 'F' || q.F.length < (RULES.aiCounter === 'bold' || (RULES.aiSeal && (E.seals(s, lost.id).length || (RULES.aiRoad && E.delays(s, lost.id)))) ? 1 : 2) || open.some(x => E.target(s, x) === q && danger(s, x) > -2)) continue;
      const i = q.F.findIndex(u => u.moved !== s.turn);
      if (i >= 0 && E.marchCost(s, n, lost.id) <= keep() && !E.march(s, n, i, lost.id)) break;
    }
  }
  // Counter-attacks (RULES.counter): win back a guarded lost position when units from quiet neighbours, each keeping one
  // unit at home, can kill the whole guard and outlast its fire.
  if (RULES.counter && sharpAt(k, s, 'F','counter-attack')) for (const f of FRONT_IDS) {
    if (f === 'isabelle' || E.target(s, f)) continue;
    const guard = E.vUnits(s, f);
    if (!guard.length) continue;
    const D = guard.reduce((n, u) => n + UNITS[u.type].str, 0), hp = guard.reduce((n, u) => n + u.hp, 0), fire = guard.length * RULES.fire;
    for (const to of FRONTS[f].pos.filter(id => E.point(s, id).owner === 'V')) {
      // RULES.aiSeal: only for ground worth it, a position worth 2 or more or one whose retake closes a front again.
      if (RULES.aiSeal && worth(to) < 2 && !E.seals(s, to).length && !(RULES.aiRoad && E.delays(s, to))) continue;
      const pool = [];
      for (const n of neighbours(to)) {
        const q = E.point(s, n);
        if (q.owner !== 'F' || open.some(x => E.target(s, x) === q && E.vUnits(s, x).length)) continue;
        q.F.filter(u => u.moved !== s.turn).sort((x, y) => UNITS[y.type].str - UNITS[x.type].str).slice(0, Math.max(0, q.F.length - 1)).forEach(u => pool.push({ u, n }));
      }
      pool.sort((x, y) => UNITS[y.u.type].str - UNITS[x.u.type].str);
      const go = []; let A = RULES.counterBonus, life = 0;
      for (const x of pool) { if (A - D >= hp && life > fire + Math.max(0, D - A)) break; go.push(x); A += UNITS[x.u.type].str; life += x.u.hp; }
      if (!go.length || A - D < hp || life <= fire || E.marchCost(s, go[0].n, to) > keep()) continue;
      for (const x of go) E.counter(s, x.n, E.point(s, x.n).F.indexOf(x.u), to);
      break;
    }
  }
  // Contest unguarded taken fronts with a unit that has not moved (RULES.contestBy 'unit'); retakes above come first.
  if (RULES.contestBy === 'unit') for (const p of s.points) {
    if (p.owner !== 'V') continue;
    for (const n of neighbours(p.id)) {
      const q = E.point(s, n);
      if (q.owner !== 'F' || open.some(x => E.target(s, x) === q && danger(s, x) > 0)) continue;
      const i = q.F.findIndex(u => u.moved !== s.turn);
      if (i >= 0 && RULES.contestCost <= Math.max(0, keep()) && !E.contest(s, n, i, p.id)) break;
    }
  }
  // Isabelle's guns on the biggest threat they can reach.
  if (E.gunsReady(s)) { const f = worst.find(x => !E.canGuns(s, x)); if (f && wise(k)) E.guns(s, f); else if (f) E.guns(s, pickOne(worst.filter(x => !E.canGuns(s, x)))); }
  // Air and guns on the biggest threats.
  for (const id of [...hand()]) {
    const c = CARDS[id];
    const nN = 2 + (RULES.cardDmg?.napalm || 0), bigBurn = id === 'napalm' && wise(k) && RULES.aiNapalm !== false && E.activeFronts(s).some(x => E.vUnits(s, x).filter(u => u.hp <= nN).length >= 4);
    if (sharp && STRIKES.includes(id)) continue; // already dealt with in strikes()
    if (c.kind !== 'support' || c.cost > (bigBurn ? s.ammo : keep())) continue; // napalm on 4+ kills is worth the Ammo kept back
    const f = worst[0];
    if (!f) break;
    // Napalm where it kills the most (owner, 2026-12-30 08:53: the player napalms the biggest stack of weak units, wherever
    // it is, for 4 to 6 kills): a wise commander picks the front with the most attackers it would kill outright.
    if (id === 'napalm') {
      const n = 2 + (RULES.cardDmg?.napalm || 0) - (RULES.aiCombos !== false ? E.airCut(s) : 0), killsAt = x => E.vUnits(s, x).filter(u => u.hp <= n).length; // less under flak
      const best = wise(k) ? [...worst, ...E.activeFronts(s)].filter(x => E.target(s, x)).sort((x, y) => killsAt(y) - killsAt(x))[0] : f;
      if (best && (wise(k) ? killsAt(best) >= 3 : E.vUnits(s, best).length >= 3)) play(id, E.target(s, best).id);
    }
    else if (['b26', 'guns105'].includes(id) && E.vUnits(s, f).length) play(id, E.target(s, f).id);
    else if (id === 'bearcat') { // where the saps went deepest and attackers stand to be strafed
      const g = RULES.aiCombos !== false ? [...worst].filter(x => E.target(s, x) && E.target(s, x).works < RULES.worksMax && E.vUnits(s, x).length).sort((a, b) => E.target(s, a).works - E.target(s, b).works)[0] : f;
      if (g && E.target(s, g).works < RULES.worksMax) play(id, E.target(s, g).id);
    }
    else if (id === 'counterbty' && !H(s, 'F.cbNever') && s.siege >= 2 && !(RULES.aiCombos !== false && s.hidden)) play(id); // not into Hidden batteries, which they showed
  }
  // Minefields (owner, 2026-12-29 16:45; only on positions not under attack, 17:00): laid ahead of the attack, on the
  // next position in line behind a front under attack, or on the front position of a quiet front with units at it.
  // It deters (the Viet Minh see one more unit), weakens whoever attacks a defended position, or makes the walk into an
  // empty one costly.
  if (hand().includes('mines') && (keep() >= 1 || H(s, 'F.tacticAlways') && s.ammo >= 1) && RULES.aiMines !== false) {
    const M = (s.learnF ||= { mains: { n: 0, fake: 0 }, marks: { n: 0, fake: 0 } }).mines ||= { laid: 0, blown: 0 };
    const cands = [];
    for (const f of open) {
      const t = E.target(s, f), units = E.vUnits(s, f).length;
      if (!t || !units) continue;
      // The other road counts as next in line too.
      const i = FRONTS[f].pos.indexOf(t.id), other = E.reach(s, f).find(p => p !== t), next = other?.id ?? FRONTS[f].pos[i + 1];
      const spot = E.underAttack(s, t.id) ? (next && E.point(s, next)) : t;
      if (spot && spot.owner === 'F' && spot.id !== 'claudine' && !E.fakeOn(s, spot.id) && !E.underAttack(s, spot.id)) cands.push({ p: spot, v: units + (spot === t ? 1 : 0) + worth(spot.id) });
    }
    const best = cands.sort((a, b) => b.v - a.v)[0];
    const go = best && R() < 0.75;
    E.note(s, `French computer, minefield: ${best ? `best place ${E.name(best.p.id)} (worth ${best.v})` : 'nowhere quiet that the attack will reach'}; laid so far ${M.laid}, gone off ${M.blown}: ${go ? 'laid' : 'kept'}.`, { ai: 'F', mines: { at: best?.p.id ?? null, ...M, laid: go } });
    if (go && play('mines', best.p.id)) M.laid++;
  }
  // Lit dugouts: on an empty position they are about to walk into, else on a thin, quiet one they are closing on, where
  // losing the defensive fire does not matter this turn and the dummy is "old" when they next plan.
  if (hand().includes('decoy') && (keep() >= 0 || H(s, 'F.tacticAlways'))) {
    const cands = E.activeFronts(s).map(f => ({ f, t: E.target(s, f) }))
      .filter(x => x.t && E.vUnits(s, x.f).length && !E.canPlay(s, 'F', 'decoy', x.t.id) && (!x.t.F.length || x.t.works === 0 || !E.marked(s).includes(x.f)))
      .sort((a, b) => !!a.t.F.length - !!b.t.F.length || danger(s, b.f) - danger(s, a.f));
    if (cands[0]) play('decoy', cands[0].t.id);
  }
  // Bigeard's sortie: where the attack is close and there are Works to win back.
  if (hand().includes('bigeard') && (keep() >= 0 || H(s, 'F.tacticAlways'))) {
    const best = E.marked(s).map(f => ({ f, t: E.target(s, f) })).filter(x => x.t && !E.canPlay(s, 'F', 'bigeard', x.t.id))
      .map(x => { const e = atk0(s, x.f) - def0(s, x.f), front = E.vUnits(s, x.f)[0]; return { ...x, e, value: RULES.worksMax - x.t.works + (front.hp <= RULES.sortieDmg ? 1 : 0) + worth(x.t.id) }; })
      .filter(x => x.e >= -2 && x.e <= 7 && RULES.worksMax - x.t.works >= (s.turn >= 9 ? 1 : 2)).sort((a, b) => b.value - a.value)[0];
    if (best) play('bigeard', best.t.id);
  }
  // Feigned withdrawal: give up ground where the damage is worth more than the position, or it is lost anyway.
  if (hand().includes('feign')) {
    for (const f of E.marked(s)) {
      const t = E.target(s, f);
      if (!t || E.canPlay(s, 'F', 'feign', t.id)) continue;
      const kills = E.vUnits(s, f).filter(u => u.hp <= RULES.giveDmg).length, lost = atk0(s, f) - def0(s, f) >= (RULES.rout || 3);
      if (lost ? E.vUnits(s, f).length : kills > worth(t.id)) { play('feign', t.id); break; }
    }
  }
  // Combos (RULES.aiCombos): Hold at all costs where +2 Defence tips the fight (their edge 0 to 2), else the worst
  // front; Feigned withdrawal where the Defence should win (the 3 extra damage only comes then), the main assault first;
  // Barbed wire where it covers the most threatened positions of one strongpoint.
  const C = RULES.aiCombos !== false, edge = f => atk0(s, f) - def0(s, f);
  if (hand().includes('hold') && worst[0] && (keep() >= 1 || H(s, 'F.tacticAlways') && s.ammo >= 1)) { const f = C ? worst.find(x => edge(x) >= -1 && edge(x) <= 3) || (H(s, 'F.tacticAlways') ? worst[0] : null) : worst[0]; if (f) play('hold', E.target(s, f).id); }
  if (hand().includes('wire') && worst[0] && (keep() >= 1 || H(s, 'F.tacticAlways') && s.ammo >= 1)) {
    const cover = id => { const g = POINTS.find(p => p.id === id)?.group; return s.points.filter(q => q.owner === 'F' && POINTS.find(p => p.id === q.id)?.group === g && q.works < RULES.worksMax && worst.some(f => E.target(s, f)?.id === q.id || E.marked(s).includes(f) && E.target(s, f)?.id === q.id)).length; };
    const f = C ? [...worst].filter(x => E.target(s, x)).sort((a, b) => cover(E.target(s, b).id) - cover(E.target(s, a).id) || danger(s, b) - danger(s, a))[0] : worst[0];
    if (f) play('wire', E.target(s, f).id);
  }
  if (hand().includes('medevac')) { const p = s.points.find(q => q.owner === 'F' && q.F.some(u => u.hp < UNITS[u.type].hp - (H(s, 'F.medFirst') ? 0 : 1))); if (p) play('medevac', p.id); }
  // Fill emptied Works first (RULES.fillFirst), outside the one-dig limit: without Works there is no defensive fire.
  if (stance(s, 'fillFirst') && !H(s, 'F.digNever')) for (const f of worst) { const t = E.target(s, f); if (t && t.works === 0 && E.vUnits(s, f).length) E.dig(s, t.id); }
  // A sap on its way is answered first where it would strip the last Works.
  if (RULES.sapLate && !H(s, 'F.digNever')) for (const f of worst) { const t = E.target(s, f); if (t && s.mods.pend?.[t.id] && t.works <= 1 && E.vUnits(s, f).length && keep() >= 0) E.dig(s, t.id); }
  // Dig where the threat is.
  // RULES.aiDigFirst (test, 2026-12-30): dig like the player, who digs in on most turns (0.9 a turn against the
  // computer's 0.13) and spends little on Reserve cards: every threatened position while any Ammo is left.
  // Sharp: Ammo for the dearest damage card still in hand is left alone, and only so many digs a turn.
  const held = sharp && (RULES.aiHoldAmmo ?? true) ? Math.max(0, ...hand().filter(id => STRIKES.includes(id)).map(id => CARDS[id].cost)) : 0;
  let digs = H(s, 'F.digAll') ? 99 : sharp ? RULES.aiDigMax ?? 2 : 99;
  for (const f of H(s, 'F.digNever') ? [] : worst) { const t = E.target(s, f); if (!t) continue; if (digs <= 0 || (digFirst(s) ? s.ammo - held < E.digCostAt(s, t.id) : keep() - held < E.digCostAt(s, t.id))) break; // A position under assault keeps its defensive fire while it still has Works.
    if (RULES.digBusy && !RULES.aiDigMarked && !H(s, 'F.digAll') && E.marked(s).includes(f) && t.works > 0) continue;
    if (danger(s, f) > -3 && !E.dig(s, t.id)) digs--; }
  // Quiet positions dig freely of that cost, with Ammo left over.
  if (RULES.digBusy && !H(s, 'F.digNever')) for (const p of s.points) { if (keep() < 2) break; if (p.owner === 'F' && p.F.length && p.works < RULES.worksMax && p.front !== 'isabelle' && !E.marked(s).includes(p.front)) E.dig(s, p.id); }
  // Free digging (RULES.digCostQuiet 0): every other position too, the cheapest Works there are.
  if (!(RULES.digCostQuiet ?? RULES.digCost)) for (const p of s.points) if (p.owner === 'F' && !E.digCostAt(s, p.id)) E.dig(s, p.id);
  // Mountain guns still in place: spend Counter-battery, or else an air card, to destroy them (RULES.aiKillGuns false: not).
  if (RULES.aiKillGuns !== false && E.gunsIn(s)) {
    if (hand().includes('counterbty')) play('counterbty');
    // Otherwise an air or 105mm strike on the camp where they stand.
    for (const id of ['guns105', 'b26', 'napalm']) {
      const g = E.gunsIn(s);
      if (!g) break;
      if (hand().includes(id) && CARDS[id].cost <= s.ammo) play(id, 'camp:' + g.camp);
    }
  }
  // Cashed for Ammo: anything but a unit or (sharp) a damage card first.
  while (hand().length > 5 || (s.ammo < 2 && hand().length > 2)) {
    let i = hand().findIndex(id => !CARDS[id].unit && !(sharp && (STRIKES.includes(id) || id === 'bigeard')));
    if (i < 0 && sharp && hand().length <= 5) break;
    if (i < 0) i = hand().findIndex(id => !CARDS[id].unit);
    if (E.playOr(s, 'F', i >= 0 ? i : 0)) break;
  }
}

// The commander's last step of the turn: its skill slips are logged after it.
export function commitF(s, k) {
  commitF0(s, k);
  slips(s, 'F', k);
}
function commitF0(s, k) {
  const seen = E.marked(s).filter(f => f !== 'isabelle' && E.active(s, f) && E.target(s, f));
  const ranked = [...seen].sort((a, b) => danger(s, b) - danger(s, a));
  const order = sharpAt(k, s, 'F','reading the assaults') ? ranked : [...seen].sort(() => R() - 0.5);
  for (const f of order.slice(0, H(s, 'F.resNone') ? 0 : H(s, 'F.resMax') ? E.reserveMax(s) : RULES.aiReserveN ?? (styleF(s) === 'digger' ? 1 : E.reserveMax(s)))) { // the digger: at most one Reserve card
    const d = danger(s, f);
    let v = !wise(k) ? 1 + Math.floor(R() * 3) : d >= 1 ? 3 : d >= -2 ? 2 : 1;
    const m = E.mobileUnit(s);
    if (wise(k) && d >= 2 && f !== 'claudine' && m && m.u.hp > 1 && !Object.values(s.commit.reserve).includes('mobile')) v = 'mobile';
    // Taught against a Viet Minh computer that builds up three fronts (RULES.aiReserveTip): a Reserve card only where it can
    // change the result, and only as large as that takes.
    if (RULES.aiReserveTip && !H(s, 'F.resMax')) {
      if (d < RULES.aiReserveTip[0] || d > RULES.aiReserveTip[1]) {
        // It may be a feint with sappers behind it (owner, 2027-01-01): a small card there catches them, if Ammo allows.
        if (!(wise(k) && (E.target(s, f).works || 0) > 0 && s.ammo >= (RULES.aiBlockAmmo ?? 1) && R() < (RULES.aiBlockSap ?? 1))) continue;
        v = 1;
      } else v = Math.max(1, Math.min(3, Math.ceil(d)));
    }
    if (H(s, 'F.resMax')) v = 3;
    if (s.ammo < 1) break;
    if (v !== 'mobile') while (v > 1 && v > s.ammo) v--;
    E.setReserve(s, f, v);
  }
  if (s.commit.effort) E.setOrder(s, 'F', chooseOrder(s, 'F', k));
  E.commit(s, 'F');
}

// The computer's whole turn for one side.
export function aiTurn(s, side, k) {
  if (side === 'F' && s.offer) keepF(s, k);
  const before = snapshot(s, side);
  if (side === 'V') planV(s, k); else planF(s, k);
  report(s, side, k, before); // before the commit, which hands the turn on
  if (side === 'V') commitV(s, k); else commitF(s, k);
}

// Tuning log (owner, 2027-01-01 15:48): one line a turn for each computer side with its personality, what it faced and
// what it did. Read from the board before and after, so every kind of decision shows without a note of its own.
const where = (s, side) => new Map([
  ...s.points.flatMap(p => p[side].map(u => [u.uid ?? u, { u, at: p.id }])),
  ...(side === 'V' ? Object.entries(s.camps || {}).flatMap(([c, list]) => list.map(u => [u.uid ?? u, { u, at: 'camp:' + c }])) : []),
]);
const snapshot = (s, side) => ({ units: where(s, side), tally: { ...(s.tally?.[side] || {}) }, hand: [...s.hands[side]],
  works: Object.fromEntries(s.points.map(p => [p.id, p.works])), spend: side === 'F' ? s.ammo : s.supply,
  assault: { ...s.commit.assault } });
function report(s, side, k, before) {
  const after = where(s, side), unit = x => UNITS[x.u.type].name;
  const moved = [], arrived = [], gone = [];
  for (const [key, x] of after) {
    const was = before.units.get(key);
    if (!was) arrived.push({ unit: unit(x), at: x.at });
    else if (was.at !== x.at) moved.push({ unit: unit(x), from: was.at, to: x.at });
  }
  for (const [key, x] of before.units) if (!after.has(key)) gone.push({ unit: unit(x), at: x.at });
  const played = Object.entries(s.tally?.[side] || {}).flatMap(([id, n]) => Array(Math.max(0, n - (before.tally[id] || 0))).fill(id));
  const spend = side === 'F' ? s.ammo : s.supply;
  const list = [
    played.length ? `played ${played.map(id => CARDS[id].name).join(', ')}` : 'played no cards',
    arrived.length ? `new ${arrived.map(x => `${x.unit} at ${E.name(x.at)}`).join(', ')}` : '',
    moved.length ? `moved ${moved.map(x => `${x.unit} ${E.name(x.from)} → ${E.name(x.to)}`).join(', ')}` : '',
    gone.length ? `lost or withdrawn ${gone.map(x => `${x.unit} at ${E.name(x.at)}`).join(', ')}` : '',
  ];
  const data = { ai: side, plan: true, skill: k, mood: s.aiMood?.[side] ?? 0, style: s.aiStyle ? { ...s.aiStyle } : null,
    handAtStart: before.hand, handLeft: [...s.hands[side]], played, arrived, moved, gone, spend: [before.spend, spend] };
  let head;
  if (side === 'F') {
    const held = [...OUTPOSTS, ...INNER].filter(id => E.fHolds(s, id)).length;
    const dug = s.points.filter(p => p.works > before.works[p.id]).map(p => ({ at: p.id, works: [before.works[p.id], p.works] }));
    const threats = E.activeFronts(s).filter(f => E.target(s, f)).map(f => ({ front: f, danger: +danger(s, f).toFixed(1), marked: E.marked(s).includes(f) })).sort((a, b) => b.danger - a.danger);
    Object.assign(data, { held, wideDrop: E.wideDrop(s), dug, threats, assaults: before.assault, main: s.commit.effort });
    list.push(dug.length ? `dug ${dug.map(x => `${E.name(x.at)} ${x.works[0]}→${x.works[1]}`).join(', ')}` : '');
    head = `French computer plan (${stanceF(s)} defence, ${styleF(s)} spending, temperament ${mood(s, 'F').toFixed(2)}; outer held ${held}/6${data.wideDrop ? `, drop ${data.wideDrop > 0 ? '+' : ''}${data.wideDrop}` : ''}; Ammo ${before.spend}→${spend}; threats ${threats.slice(0, 3).map(t => `${FRONTS[t.front].name} ${t.danger}${t.marked ? '!' : ''}`).join(', ') || 'none'})`;
  } else {
    const assaults = { ...s.commit.assault };
    Object.assign(data, { temper: s.aiTemperNow, assaults, main: s.commit.effort });
    list.push(Object.keys(assaults).length ? `Assault cards on ${Object.entries(assaults).map(([f, n]) => `${FRONTS[f].name}${n > 0 ? '' : ' (feint)'}${s.commit.effort === f ? ' (main)' : ''}`).join(', ')}` : 'no Assault cards');
    head = `Viet Minh computer plan (${stanceV(s)}, ${s.aiTemperNow || 'rush'}, temperament ${mood(s, 'V').toFixed(2)}; supply ${before.spend}→${spend})`;
  }
  E.note(s, `${head}: ${list.filter(Boolean).join('; ')}.`, data);
}
