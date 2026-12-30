// Balance tool for the rebuild: computer-vs-computer battles on the real game code (src/game).
//   node tools/balance.mjs                 a 60% player against the Regular computer, on both sides
//   node tools/balance.mjs --profiles      players at 50%, 60% and 70% against Regular, both sides
//   node tools/balance.mjs --cards        per-card plays a battle and win rate when played, Ammo spent and wasted, track/Ammo by turn
//   node tools/balance.mjs --fixed         fixed-plan test: any fixed plan that wins over 55% is a dominant choice
//   node tools/balance.mjs --games 3000    battles per line (default 2000)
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
  const [a, b] = key.split('.');
  const val = (() => { try { return JSON.parse(v); } catch { return v; } })(); // numbers, or plain words such as two
  if (a === 'TRACK') TRACK[b] = val; else if (b) RULES[a][b] = val; else RULES[a] = val;
}
mute(true);
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const REG = LEVELS.regular;

// The same deals for every line (common random numbers), so lines compare fairly.
function run(skill, fixed = null, n = N) {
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
const line = (label, r, mine) => console.log(`${label.padEnd(44)} ${mine === 'F' ? `French win ${r.fWin}%` : `Viet Minh win ${r.vWin}%`}`.padEnd(70)
  + `Claudine ${r.claudine}% · track ${r.track}% · to the end ${r.end}% · losses V:F ${r.losses} · positions lost ${r.positions}`);


// --cards: what each card is worth. For the player's side at 60% against Regular: plays a battle, how often the card is
// played at all, and the win rate of battles with and without it (a correlation, not a cause), then where the Ammo went
// and the average track / Ammo / units by turn. Uses the totals the engine keeps in s.tally, s.stats and s.curve.
function cardsReport(side) {
  const skill = side === 'F' ? { F: 0.6, V: REG.V } : { F: REG.F, V: 0.6 };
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
  console.log(`\n${side === 'F' ? 'French' : 'Viet Minh'} player at 60% vs Regular, ${N} battles: wins ${f(100 * wins / N)}%`);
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

console.log(`${N} battles a line. Regular computer: French ${REG.F}, Viet Minh ${REG.V}.`);
if (flag('--cards')) { cardsReport('F'); cardsReport('V'); }
else if (flag('--fixed')) {
  console.log('Fixed plans (a 60% player who always does one thing) against Regular. Over 55% is a dominant choice.');
  for (const o of ['wave', 'bombard', 'infil']) line(`Viet Minh always ${o}`, run({ F: REG.F, V: 0.6 }, { V: o }), 'V');
  for (const o of ['stand', 'cover', 'counter']) line(`French always ${o}`, run({ F: 0.6, V: REG.V }, { F: o }), 'F');
  for (const f of [...OUTPOSTS, 'isabelle']) line(`Viet Minh main effort always ${f} when open`, run({ F: REG.F, V: 0.6 }, { effort: f }), 'V');
} else {
  const skills = flag('--profiles') ? [0.5, 0.6, 0.7] : [0.6];
  for (const k of skills) {
    line(`French player at ${k * 100}% vs Regular`, run({ F: k, V: REG.V }), 'F');
    line(`Viet Minh player at ${k * 100}% vs Regular`, run({ F: REG.F, V: k }), 'V');
  }
  if (flag('--profiles')) line('Both at 60%', run({ F: 0.6, V: 0.6 }), 'V');
}
