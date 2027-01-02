// Balance tool for the rebuild: computer-vs-computer battles on the real game code (src/game).
//   node tools/balance.mjs                 a 60% player against the Regular computer, on both sides
//   node tools/balance.mjs --profiles      players at 50%, 60% and 70% against Regular, both sides
//   node tools/balance.mjs --cards        per-card plays a battle and win rate when played, Ammo spent and wasted, track/Ammo by turn
//   node tools/balance.mjs --fixed         fixed-plan test: any fixed plan that wins over 55% is a dominant choice
//   node tools/balance.mjs --habits       a long list of one-habit players (--only F.digAll,V.focus1 for some)
//   node tools/balance.mjs --combos       habits played together, ten a side
//   node tools/balance.mjs --habit A+B    these habits on both computers and the player
//   node tools/balance.mjs --games 3000    battles per line (default 2000)
//   node tools/balance.mjs --ai                          each computer personality: win rate and what it does
//   node tools/balance.mjs --set supplyBase=11 --set TRACK.start=-11   try other numbers (RULES or TRACK)
// Target (owner, 2026-12): a 60% player wins 50-55% against Regular, on either side.
import { playGame } from '../src/game/flow.js';
import { mute } from '../src/game/logger.js';
import { setRandom } from '../src/game/engine.js';
import { RULES, TRACK, LEVELS, OUTPOSTS } from '../src/data/rules.js';

const args = process.argv.slice(2);
const flag = f => args.includes(f);
const value = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const N = Number(value('--games', 2000));
for (let i = 0; i < args.length; i++) {
  if (args[i] !== '--set') continue;
  const [key, v] = args[i + 1].split('=');
  const [a, b, c] = key.split('.');
  const val = (() => { try { return JSON.parse(v); } catch { return v; } })(); // numbers, or plain words such as two
  if (a === 'TRACK') TRACK[b] = val; else if (c) RULES[a][b][c] = val; else if (b) RULES[a][b] = val; else RULES[a] = val;
}
mute(true);
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const REG = LEVELS.regular;
// How often the simulated player makes the best choice it knows (owner, 2027-01-01 16:14: 70%; --player to change).
const PLAYER = Number(value('--player', 0.7));

// The same deals for every line (common random numbers), so lines compare fairly.
// The French computer's defence (hold / delay) is drawn only when the computer plays the French. The simulated French
// player always delays, so a change to the computer's styles does not move the player's line. --side V runs one side.
const STANCES = { ...RULES.aiStancesF }, STANCES_VM = { ...RULES.aiStancesV }, ONLY_SIDE = value('--side', null);
function run(skill, fixed = null, n = N) {
  if (ONLY_SIDE && ONLY_SIDE !== (skill.F === PLAYER ? 'F' : 'V')) return null;
  RULES.aiStancesF = skill.F === PLAYER ? { delay: 1 } : STANCES;
  // Likewise the simulated Viet Minh player plays 'flex'; --strategy rush tests one computer strategy.
  RULES.aiStancesV = skill.F === PLAYER ? (value('--strategy', null) ? { [value('--strategy', null)]: 1 } : STANCES_VM) : { flex: 1 };
  const out = { V: 0, claudine: 0, track: 0, end: 0, turns: 0, fLost: 0, vLost: 0, pos: 0 };
  for (let i = 0; i < n; i++) {
    setRandom(mulberry(i * 7919 + 13));
    const s = playGame({ skill, fixed });
    if (s.over.winner === 'V') out.V++;
    out[s.over.how]++;
    out.turns += s.over.turn; out.fLost += s.kills.F; out.vLost += s.kills.V; out.pos += s.points.filter(p => p.owner === 'V').length;
  }
  const pct = x => +(100 * x / n).toFixed(1);
  return { vWin: pct(out.V), fWin: pct(n - out.V), claudine: pct(out.claudine), track: pct(out.track), end: pct(out.end),
    turns: +(out.turns / n).toFixed(1), losses: `${(out.vLost / n).toFixed(1)} : ${(out.fLost / n).toFixed(1)}`, positions: +(out.pos / n).toFixed(1) };
}
// --ai: how each computer personality does against the 60% Viet Minh player, and what it does on the way.
function aiReport() {
  RULES.aiStancesF = STANCES;
  const rows = {};
  for (let i = 0; i < N; i++) {
    setRandom(mulberry(i * 7919 + 13));
    const s = playGame({ skill: { F: REG.F, V: PLAYER } });
    const temper = (s.aiMood?.F ?? 0) > 0.33 ? 'stubborn' : (s.aiMood?.F ?? 0) < -0.33 ? 'careful' : 'middling';
    for (const key of [`${s.aiStyle.stance} defence`, `${s.aiStyle.F} spending`, `${temper} temperament`]) {
      const r = rows[key] ||= { games: 0, won: 0, turns: 0, kills: 0, lost: 0, stats: {} };
      r.games++; r.won += s.over.winner === 'F'; r.turns += s.over.turn; r.kills += s.kills.V; r.lost += s.kills.F;
      for (const [k, v] of Object.entries(s.stats || {})) r.stats[k] = (r.stats[k] || 0) + v;
    }
  }
  const keys = [['fallBacks', 'fall backs'], ['stoodFast', 'stood fast'], ['forwardMarches', 'marched forward'], ['digs', 'digs'], ['retakes', 'retakes'], ['ammoReserve', 'Reserve Ammo'], ['ammoWasted', 'Ammo wasted'], ['wideGained', 'wide drop +'], ['wideLost', 'wide drop −']];
  console.log(`${N} battles, computer French against a 60% Viet Minh player. Figures are per battle.`);
  for (const [name, r] of Object.entries(rows).sort()) {
    const avg = x => (x / r.games).toFixed(1);
    const broke = r.stats.lineBroke && name === 'hold defence' ? `, outer line broke about turn ${avg(r.stats.lineBroke)}` : '';
    console.log(`${name.padEnd(22)} ${String(r.games).padStart(5)} battles, French win ${(100 * r.won / r.games).toFixed(1)}%, ends turn ${avg(r.turns)}, units destroyed ${avg(r.kills)} V / ${avg(r.lost)} F${broke}`);
    console.log(`${''.padEnd(22)} ${keys.filter(([k]) => r.stats[k]).map(([k, label]) => `${label} ${avg(r.stats[k])}`).join(', ')}`);
  }
}
const line = (label, r, mine) => r && console.log(`${label.padEnd(44)} ${mine === 'F' ? `French win ${r.fWin}%` : `Viet Minh win ${r.vWin}%`}`.padEnd(70)
  + `Claudine ${r.claudine}% · track ${r.track}% · to the end ${r.end}% · losses V:F ${r.losses} · positions lost ${r.positions}`);


// --cards: what each card is worth. For the player's side at 60% against Regular: plays a battle, how often the card is
// played at all, and the win rate of battles with and without it (a correlation, not a cause), then where the Ammo went
// and the average track / Ammo / units by turn. Uses the totals the engine keeps in s.tally, s.stats and s.curve.
function cardsReport(side) {
  const skill = side === 'F' ? { F: PLAYER, V: REG.V } : { F: REG.F, V: PLAYER };
  const cards = {}, st = {}, curve = [];
  let wins = 0;
  for (let i = 0; i < N; i++) {
    setRandom(mulberry(i * 7919 + 13));
    const s = playGame({ skill });
    const won = s.over.winner === side;
    if (won) wins++;
    for (const [id, n] of Object.entries(s.tally[side])) { const c = (cards[id] ||= { plays: 0, games: 0, wins: 0 }); c.plays += n; c.games++; if (won) c.wins++; }
    for (const [k, v] of Object.entries(s.stats || {})) st[k] = (st[k] || 0) + v;
    (s.curve || []).forEach(r => { const c = (curve[r.t] ||= { n: 0, track: 0, ammo: 0, supply: 0, heldF: 0, unitsF: 0, unitsV: 0 }); c.n++; for (const k of ['track', 'ammo', 'supply', 'heldF', 'unitsF', 'unitsV']) c[k] += r[k]; });
  }
  const f = (x, d = 1) => (x).toFixed(d);
  console.log(`\n${side === 'F' ? 'French' : 'Viet Minh'} player at ${Math.round(PLAYER * 100)}% vs Regular, ${N} battles: wins ${f(100 * wins / N)}%`);
  console.log('  card'.padEnd(18) + 'plays/battle  in % of battles  win% with  win% without');
  for (const [id, c] of Object.entries(cards).sort((a, b) => b[1].plays - a[1].plays)) {
    const without = N - c.games, wWith = 100 * c.wins / c.games, wWithout = without ? 100 * (wins - c.wins) / without : NaN;
    console.log(`  ${id.padEnd(16)}${f(c.plays / N, 2).padStart(8)}${f(100 * c.games / N).padStart(15)}${f(wWith).padStart(14)}${(without ? f(wWithout) : '-').padStart(13)}`);
  }
  const per = k => f((st[k] || 0) / N, 2);
  console.log(`  Ammo a battle: cards ${per('ammoCard')}, reserve ${per('ammoReserve')}, digs ${per('ammoDig')} (${per('digs')} digs), marches ${per('ammoMarch')}, wasted at the cap ${per('ammoWasted')}`);
  console.log('  turn   track   Ammo  supply  French pos  French units  Viet units');
  curve.forEach((c, t) => { if (c) console.log(`  ${String(t).padStart(4)}${f(c.track / c.n).padStart(8)}${f(c.ammo / c.n).padStart(7)}${f(c.supply / c.n).padStart(8)}${f(c.heldF / c.n).padStart(12)}${f(c.unitsF / c.n).padStart(14)}${f(c.unitsV / c.n).padStart(12)}`); });
}

// --habits: one habit forced on the 60% player (ai.js H()). '' is the same player with no habit.
const HABITS = {
  '': 'no habit', 'F.digAll': 'digs in everywhere it can', 'F.digNever': 'never digs', 'F.fireAll': 'fires support as soon as it can',
  'F.fireBig': 'saves fire support for big targets', 'F.fireNever': 'never uses fire support (cashes it)', 'F.cbNever': 'never fires Counter-battery',
  'F.unitsFirst': 'deploys units before anything else', 'F.unitsNever': 'never deploys new units', 'F.moveNever': 'never moves units between positions',
  'F.counterAlways': 'always looks to counter-attack and retake', 'F.counterNever': 'never counter-attacks or retakes',
  'F.fightOn': 'never pulls back', 'F.pullEarly': 'pulls back early', 'F.resNone': 'never plays Reserve cards', 'F.resMax': 'largest Reserve on every assault seen',
  'F.tacticAlways': 'plays tactic cards whenever it can', 'F.tacticNever': 'never plays tactic cards (cashes them)', 'F.medFirst': 'heals any wound at once',
  'V.dumpUnits': 'discards unit cards and buys from the hills', 'V.artyFirst': 'artillery before units',
  'V.artyNever': 'never uses artillery', 'V.barrageKill': 'Barrage always to kill', 'V.barrageDig': 'Barrage always on the Works',
  'V.sapAlways': 'saps every open front first', 'V.sapNever': 'never saps', 'V.focus1': 'builds up one front', 'V.focus3': 'builds up three fronts',
  'V.claudine': 'always drives for Claudine', 'V.isabelle': 'always presses Isabelle', 'V.allIn': 'all in on one front every turn from 4',
  'V.assault3': 'biggest assault on every front it can', 'V.assault1': 'only ever smallest assaults', 'V.noFeint': 'never feints', 'V.feintAll': 'feints on every other front',
};
// Habits played together (--combos): the likeliest strong mixes of the single ones. Regional infantry is left out of the
// Viet Minh ten, as it swamps the rest; the last line shows it on top.
const COMBOS = [
  'F.tacticNever+F.digNever', 'F.tacticNever+F.counterAlways', 'F.digNever+F.counterAlways', 'F.tacticNever+F.unitsFirst',
  'F.counterAlways+F.unitsFirst', 'F.tacticNever+F.digNever+F.counterAlways', 'F.tacticNever+F.counterAlways+F.fireBig',
  'F.tacticNever+F.digNever+F.counterAlways+F.unitsFirst', 'F.tacticNever+F.digNever+F.counterAlways+F.fireBig',
  'F.digNever+F.counterAlways+F.unitsFirst+F.fireBig',
  'V.artyNever+V.isabelle', 'V.artyNever+V.sapNever', 'V.artyNever+V.noFeint', 'V.artyNever+V.focus3',
  'V.artyNever+V.isabelle+V.sapNever', 'V.artyNever+V.isabelle+V.noFeint', 'V.isabelle+V.sapNever+V.noFeint',
  'V.artyNever+V.isabelle+V.sapNever+V.noFeint', 'V.artyNever+V.isabelle+V.allIn', 'V.artyNever+V.claudine+V.sapNever',
  'V.dumpUnits+V.artyFirst+V.focus3',
];
function combos() {
  const only = value('--only', null);
  console.log('Several habits together on a 60% player, against Regular.');
  for (const id of COMBOS) {
    if (only !== null && !only.split(',').includes(id)) continue;
    const side = id[0];
    line(`${side} ${id.replaceAll(`${side}.`, '')}`, run(side === 'F' ? { F: PLAYER, V: REG.V } : { F: REG.F, V: PLAYER }, { habit: id }), side);
  }
}
// --habit 'F.counterAlways+V.isabelle': both computers and the player play with these, so each side has its own.
function shared(id) {
  console.log(`Both sides play with: ${id}`);
  line('F French 60% player', run({ F: PLAYER, V: REG.V }, { habit: id }), 'F');
  line('V Viet Minh 60% player', run({ F: REG.F, V: PLAYER }, { habit: id }), 'V');
}
function habits() {
  const only = value('--only', null);
  console.log('One habit forced on a 60% player, against Regular.');
  for (const [id, label] of Object.entries(HABITS)) {
    if (only !== null && !only.split(',').includes(id || 'none')) continue;
    for (const side of id ? [id[0]] : ['F', 'V']) line(`${side} ${label}`, run(side === 'F' ? { F: PLAYER, V: REG.V } : { F: REG.F, V: PLAYER }, id ? { habit: id } : null), side);
  }
}

console.log(`${N} battles a line. Regular computer: French ${REG.F}, Viet Minh ${REG.V}.`);
if (value('--habit', null)) shared(value('--habit', null));
else if (flag('--combos')) combos();
else if (flag('--habits')) habits();
else if (flag('--ai')) aiReport();
else if (flag('--cards')) { cardsReport('F'); cardsReport('V'); }
else if (flag('--fixed')) {
  console.log('Fixed plans (a 60% player who always does one thing) against Regular. Over 55% is a dominant choice.');
  for (const o of ['wave', 'bombard', 'infil']) line(`Viet Minh always ${o}`, run({ F: REG.F, V: PLAYER }, { V: o }), 'V');
  for (const o of ['stand', 'cover', 'counter']) line(`French always ${o}`, run({ F: PLAYER, V: REG.V }, { F: o }), 'F');
  for (const f of [...OUTPOSTS, 'isabelle']) line(`Viet Minh main effort always ${f} when open`, run({ F: REG.F, V: PLAYER }, { effort: f }), 'V');
} else {
  const skills = flag('--profiles') ? [0.5, 0.6, 0.7] : [PLAYER];
  for (const k of skills) {
    line(`French player at ${k * 100}% vs Regular`, run({ F: k, V: REG.V }), 'F');
    line(`Viet Minh player at ${k * 100}% vs Regular`, run({ F: REG.F, V: k }), 'V');
  }
  if (flag('--profiles')) line('Both at 60%', run({ F: 0.6, V: 0.6 }), 'V');
}
