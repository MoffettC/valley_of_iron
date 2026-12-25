// Computer-against-computer balance runs, using every core. Run from the project folder:
//   node tools/balance.mjs                                   current rules, 7 matchups, 600 games each
//   node tools/balance.mjs --games 200                       a quick look (noise about 4 points)
//   node tools/balance.mjs --variant two:othersWithClaudine=2 --variant "any6:win=claud||n>=6"
// A variant changes numbers in RULES, or the Viet Minh win test (claud: Claudine held, n: strongpoints held).
//   node tools/balance.mjs --variant orders:yomi=1           with the Orders (yomi) switch on
//   node tools/balance.mjs --styles                          how good and bad ways of playing fare, and card coverage
// Both sides are the computer: it does not look ahead or bluff the way a person can, so treat results as a guide.
// Game i is dealt from the same random seed in every variant, so differences come from the rules.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir, availableParallelism } from 'node:os';
import { join, dirname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NAMES = { F: ['none', 'gunners', 'colonial', 'air'], V: ['none', 'heavy', 'assault', 'siege'] };
const label = ([f, v]) => (f ? NAMES.F[f] : v ? `vs ${NAMES.V[v]}` : 'no detachment');

// Ways of playing, made by holding the computer back or bending its choices. `standard` is the computer as shipped.
const STYLES = {
  standard: {}, 'favours infantry': { only: 'assault' }, 'favours guns': { only: 'guns' }, 'favours works': { only: 'works' },
  'favours tricks': { only: 'tricks' }, 'never marches': { noMarch: true }, 'never gambles': { noGamble: true },
  'never digs': { noDig: true }, 'ignores counters': { noCounters: true }, 'plays 2 cards a turn': { cards: 2 },
  'sloppy': { noise: 10 }, 'random cards': { random: true },
};

// A copy of the game without the replay snapshots and log saving, which take most of the time.
function fastCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'voi-'));
  const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
  cpSync(src, dir, { recursive: true, filter: p => !/[\\/](art|logs)([\\/]|$)/.test(p.slice(src.length) + sep) });
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  const patch = (file, from, to) => {
    const path = join(dir, file), text = readFileSync(path, 'utf8');
    from.lastIndex = 0;
    if (!from.test(text)) throw new Error(`balance.mjs is out of step with ${file}: ${from}`);
    writeFileSync(path, text.replace(from, to));
  };
  patch('game/logger.js', /if \(last\) last\.board = structuredClone\(state\.points\);/, '');
  patch('game/logger.js', /board: structuredClone\(state\.points\),/, '');
  patch('game/logger.js', /hands: structuredClone\(state\.hands\),/, '');
  patch('game/logger.js', /export async function save\(state\) \{/, '$& return;');
  patch('game/ai.js', /const SIDES = \{/, "const opt = side => globalThis.PLAY?.[side] || {};\n$&");
  patch('game/ai.js', /const total = score \+ .*;/, 'const o = opt(side); const total = o.random ? 3 + Math.random() * 10 : score + massing + (!o.noCounters && countering(state, id, point) ? 3 : 0) + Math.random() + (o.noise ? (Math.random() - 0.5) * o.noise : 0);');
  patch('game/ai.js', /played < 8;/, 'played < (opt(side).cards || 8);');
  patch('game/ai.js', /aiMarch\(state, side, plan\);/g, 'if (!opt(side).noMarch) aiMarch(state, side, plan);');
  patch('game/ai.js', /aiForce\(state, side, plan\);/, 'if (!opt(side).noMarch) $&');
  patch('game/ai.js', /aiDrop\(state\); aiCounter\(state\);/, 'if (!opt(side).noGamble) aiDrop(state); if (!opt(side).noMarch) aiCounter(state);');
  patch('game/ai.js', /aiGamble\(state, side\);/, 'if (!opt(side).noGamble) $&');
  patch('game/ai.js', /aiSap\(state\);/, 'if (!opt(side).noDig) $&');
  patch('game/ai.js', /aiDig\(state\);/, 'if (!opt(side).noDig) $&');
  patch('game/adapt.js', /import \{ lean, USUAL \}/, 'import { lean, USUAL, habit }');
  patch('game/adapt.js', /let out = score \* lean\(state\.approach, id\);/, '$& const only = globalThis.PLAY?.[side]?.only; if (only) out *= habit(id) === only ? 2.5 : 0.6;');
  patch('game/turn.js', /const broken = (.*);/, 'const broken = globalThis.WIN ? globalThis.WIN(taken) : ($1);');
  return dir;
}

async function work({ dir }) {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  globalThis.fetch = async () => ({ ok: false });
  globalThis.document = { getElementById: () => ({}) };
  const load = file => import(pathToFileURL(join(dir, file)).href);
  const [{ RULES }, { newState }, { openGame, endTurn }, { playAI }, { resetLog, entries }] = await Promise.all(
    ['data/strongpoints.js', 'game/state.js', 'game/turn.js', 'game/ai.js', 'game/logger.js'].map(load));
  const usual = { ...RULES };
  parentPort.on('message', async job => {
    Object.assign(RULES, usual, job.variant.rules);
    const test = job.variant.win && new Function('claud', 'n', `return ${job.variant.win};`);
    globalThis.WIN = test ? taken => test(taken.some(p => p.id === 'claudine'), taken.length) : null;
    globalThis.PLAY = job.variant.play || null;
    const [F, V] = job.pair;
    const sum = { games: 0, french: 0, turns: 0, early: 0, claudine: 0, lost: 0, sets: [], used: {} };
    for (let i = job.from; i < job.to; i++) {
      let seed = i * 2654435761 + F * 97 + V * 7919;
      Math.random = () => {
        let t = (seed = (seed + 0x6D2B79F5) | 0);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      resetLog();
      const s = newState('F', { F, V }, !!job.variant.yomi);
      openGame(s);
      for (let k = 0; !s.over && k < 40; k++) { playAI(s, 'F'); await endTurn(s); }
      const taken = s.points.filter(p => p.owner === 'V').map(p => p.id);
      const french = s.over === 'French', turns = Math.min(RULES.turns, s.turn);
      for (const e of entries) {
        const d = e.data || {};
        const key = d.card ? `card ${d.card}` : d.gamble ? `gamble ${d.gamble}` : d.move ? `march ${d.move}` : null;
        if (key) sum.used[key] = (sum.used[key] || 0) + 1;
        if (d.orders) for (const k of [`order V ${d.orders.v}`, `order F ${d.orders.f}`, `read ${d.orders.win || 'even'}`]) sum.used[k] = (sum.used[k] || 0) + 1;
      }
      sum.games++; sum.turns += turns; sum.french += french; sum.lost += taken.length;
      sum.claudine += taken.includes('claudine');
      if (!french) { sum.sets.push(taken.sort().join('+')); if (turns <= 7) sum.early++; }
    }
    parentPort.postMessage({ job, sum });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const all = name => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
  const games = +all('games')[0] || 600;
  const pairs = (all('pairs')[0] || '0-0,1-0,2-0,3-0,0-1,0-2,0-3').split(',').map(p => p.split('-').map(Number));
  const styles = args.includes('--styles');
  const variants = styles ? Object.entries(STYLES).flatMap(([style, play]) => ['F', 'V'].map(side => (
    { name: `${side} ${style}`, style, side, rules: {}, play: { [side]: play } })))
    : [{ name: 'current', rules: {} }, ...all('variant').map(text => {
    const [name, body = ''] = text.split(/:(.*)/s);
    const variant = { name, rules: {} };
    for (const part of body.split(',').filter(Boolean)) {
      const [key, value] = part.split(/=(.*)/s);
      if (key === 'win') variant.win = value;
      else if (key === 'yomi') variant.yomi = +value;
      else variant.rules[key] = +value;
    }
    return variant;
  })];


  const started = Date.now(), dir = fastCopy(), CHUNK = 50;
  const jobs = variants.flatMap(variant => pairs.flatMap(pair => Array.from({ length: Math.ceil(games / CHUNK) },
    (_, k) => ({ variant, pair, from: k * CHUNK, to: Math.min(games, (k + 1) * CHUNK) }))));
  const done = [];
  try {
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { dir } });
      const give = () => (next < jobs.length ? worker.postMessage(jobs[next++]) : worker.terminate().then(resolve));
      worker.on('message', reply => { done.push(reply); give(); });
      worker.on('error', reject);
      give();
    })));
  } finally { rmSync(dir, { recursive: true, force: true }); }

  const total = list => list.reduce((a, { sum }) => {
    for (const k of Object.keys(sum)) {
      if (k === 'used') for (const [n, c] of Object.entries(sum.used)) (a.used ||= {})[n] = (a.used?.[n] || 0) + c;
      else a[k] = k === 'sets' ? (a.sets || []).concat(sum.sets) : (a[k] || 0) + sum[k];
    }
    return a;
  }, {});
  const pc = (n, d) => (d ? (100 * n / d).toFixed(1) : '-');
  if (styles) {
    const rate = (style, side) => {
      const t = total(done.filter(d => d.job.variant.name === `${side} ${style}`));
      return +pc(side === 'F' ? t.french : t.games - t.french, t.games);
    };
    console.log(`Win % of the side playing that way, against the standard computer (${games} games a matchup)`);
    console.table(Object.fromEntries(Object.keys(STYLES).map(k => [k, { 'as French': rate(k, 'F'), 'as Viet Minh': rate(k, 'V') }])));
    const usual = total(done.filter(d => d.job.variant.name === 'F standard'));
    const cards = Object.entries((await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'cards.js')).href)).CARDS);
    const per = id => (usual.used[`card ${id}`] || 0) / usual.games;
    console.log('Cards the standard computer plays less than once in 20 games:',
      cards.filter(([id]) => per(id) < 0.05).map(([id, c]) => `${c.name} (${per(id).toFixed(3)})`).join(', ') || 'none');
    console.log('Gambles and marches a game:', Object.fromEntries(Object.entries(usual.used).filter(([k]) => !k.startsWith('card '))
      .map(([k, n]) => [k, +(n / usual.games).toFixed(2)])));
    console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return;
  }
  console.log(`French win % (${games} games a matchup)`);
  console.table(Object.fromEntries(variants.map(v => [v.name, Object.fromEntries(pairs.map(p => {
    const t = total(done.filter(d => d.job.variant.name === v.name && String(d.job.pair) === String(p)));
    return [label(p), +pc(t.french, t.games)];
  }))])));
  console.log('All matchups together');
  console.table(Object.fromEntries(variants.map(v => {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    const wins = t.sets.length, count = {};
    t.sets.forEach(s => { count[s] = (count[s] || 0) + 1; });
    const top = Object.values(count).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0);
    return [v.name, { 'French %': +pc(t.french, t.games), 'turns': +(t.turns / t.games).toFixed(2), 'lost': +(t.lost / t.games).toFixed(2),
      'Claudine falls %': +pc(t.claudine, t.games), 'VM wins by T7 %': +pc(t.early, wins), 'no-Claudine wins %': +pc(t.sets.filter(s => !s.includes('claudine')).length, wins), 'winning mixes': Object.keys(count).length, 'top 5 mixes %': +pc(top, wins) }];
  })));
  for (const v of variants.filter(v => v.yomi)) {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    console.log(`${v.name}, orders a game:`, Object.fromEntries(Object.entries(t.used).filter(([k]) => /^(order|read) /.test(k)).map(([k, n]) => [k, +(n / t.games).toFixed(2)])));
  }
  console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}

if (isMainThread) await main();
else await work(workerData);
