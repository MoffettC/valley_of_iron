// Computer-against-computer balance runs, using every core. Run from the project folder:
//   node tools/balance.mjs                                   current rules, 7 matchups, 600 games each
//   node tools/balance.mjs --games 200                       a quick look (noise about 4 points)
//   node tools/balance.mjs --variant two:othersWithClaudine=2 --variant "any6:win=claud||n>=6"
// A variant changes numbers in RULES, or the Viet Minh win test (claud: Claudine held, n: strongpoints held).
//   node tools/balance.mjs --variant orders:yomi=1           with the Orders (yomi) switch on
//   node tools/balance.mjs --variant dear:card.wire.cost=2   a number on a card
//   node tools/balance.mjs --seconds --games 3000             each card, printed text against second ability
//     --side V   one side only
//   node tools/balance.mjs --styles                          how good and bad ways of playing fare, and card coverage
//   node tools/balance.mjs --viable --variant orders:yomi=1  what gets used, and what each card or move is worth
//     --only wire,salvage,barrage   measure just those
//     A card or move is worth: win % of its side with it, minus win % when that side is denied it.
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
  'never digs': { noDig: true }, 'plays 2 cards a turn': { cards: 2 },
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
  patch('game/ai.js', /const total = score \+ .*;/, 'const o = opt(side); const total = o.random ? 3 + Math.random() * 10 : score + massing + Math.random() + (o.noise ? (Math.random() - 0.5) * o.noise : 0);');
  patch('game/ai.js', /played < 8;/, 'played < (opt(side).cards || 8);');
  patch('game/ai.js', /aiMarch\(state, side, plan\);/g, 'if (!opt(side).noMarch) aiMarch(state, side, plan);');
  patch('game/ai.js', /aiForce\(state, side, plan\);/, 'if (!opt(side).noMarch) $&');
  patch('game/ai.js', /if \(!canBurn\(state, side\)\) return false;/, 'if (opt(side).noBurn) return false; $&');
  patch('game/ai.js', /const other = secondScore\(state, id, point\);/, 'const o2 = opt(side); let other = o2.noSecond || o2.noSecondOf === id ? 0 : secondScore(state, id, point); if (other && o2.prefer === id) other += 100;');
  // Head-to-head runs: a preferred card waits for its second ability wherever that would do something.
  patch('game/ai.js', /if \(blocked\(state, id, point\) \|\| /, 'if ((opt(side).prefer === id && state.points.some(x => secondScore(state, id, x))) || blocked(state, id, point) || ');
  patch('game/ai.js', /aiWorks\(state, side, ai, plan\);\n/, 'if (!opt(side).noWorks) $&');
  patch('game/ai.js', /aiDrop\(state\); aiCounter\(state\);/, 'if (!opt(side).noGamble) aiDrop(state); if (!opt(side).noMarch && !opt(side).noCounter) aiCounter(state);');
  patch('game/ai.js', /aiGamble\(state, side\);/, 'if (!opt(side).noGamble) $&');
  patch('game/ai.js', /aiSap\(state\);/, 'if (!opt(side).noDig) $&');
  patch('game/ai.js', /aiDig\(state\);/, 'if (!opt(side).noDig) $&');
  patch('game/adapt.js', /import \{ lean, USUAL \}/, 'import { lean, USUAL, habit }');
  patch('game/adapt.js', /let out = score \* lean\(state\.approach, id\);/, '$& const only = globalThis.PLAY?.[side]?.only; if (only) out *= habit(id) === only ? 2.5 : 0.6;');
  patch('game/state.js', /const id = state\.decks\[side\]\.pop\(\);/, 'let id = state.decks[side].pop(); while (id && globalThis.PLAY?.[side]?.ban === id) id = state.decks[side].pop(); if (!id) continue;');
  patch('game/turn.js', /const broken = (.*);/, 'const broken = globalThis.WIN ? globalThis.WIN(taken) : ($1);');
  return dir;
}

async function work({ dir }) {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  globalThis.fetch = async () => ({ ok: false });
  globalThis.document = { getElementById: () => ({}) };
  const load = file => import(pathToFileURL(join(dir, file)).href);
  const [{ RULES }, { newState }, { openGame, endTurn }, { playAI }, { resetLog, entries }, { tally }] = await Promise.all(
    ['data/strongpoints.js', 'game/state.js', 'game/turn.js', 'game/ai.js', 'game/logger.js', 'game/usage.js'].map(load));
  const usual = { ...RULES };
  const { CARDS } = await load('data/cards.js');
  const printed = structuredClone(CARDS);
  parentPort.on('message', async job => {
    Object.assign(RULES, usual, job.variant.rules);
    for (const id of Object.keys(CARDS)) Object.assign(CARDS[id], printed[id]);
    for (const [id, field, value] of job.variant.cards || []) CARDS[id][field] = value;
    const test = job.variant.win && new Function('claud', 'n', `return ${job.variant.win};`);
    globalThis.WIN = test ? taken => test(taken.some(p => p.id === 'claudine'), taken.length) : null;
    globalThis.PLAY = job.variant.play || null;
    const [F, V] = job.pair;
    const sum = { games: 0, french: 0, turns: 0, early: 0, claudine: 0, lost: 0, late: 0, idle: 0, sets: [], used: {} };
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
      const count = (key, n = 1) => { sum.used[key] = (sum.used[key] || 0) + n; };
      for (const [side, list] of Object.entries(tally(entries))) for (const [k, n] of Object.entries(list)) count(`${side} ${k}`, n);
      for (const [id, n] of Object.entries(s.drawn)) count(`drawn ${id}`, n);
      for (const e of entries) if (e.data?.second) { count(`x second ${e.data.side}`); count(`w ${e.data.second}`); }
      for (const e of entries) if (e.data?.orders) count(`read ${e.data.orders.win || 'even'}`);
      // Dead turns: from turn 6, the French neither played a card nor gambled or marched.
      for (let t = 6; t <= turns; t++) {
        sum.late++;
        sum.idle += !entries.some(e => e.turn === t && (/^French cards$/.test(e.phase) || e.data?.move === 'F' || (e.data?.gamble && e.data.side === 'F')));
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
  const styles = args.includes('--styles'), viable = args.includes('--viable'), seconds = args.includes('--seconds');
  const variants = styles ? Object.entries(STYLES).flatMap(([style, play]) => ['F', 'V'].map(side => (
    { name: `${side} ${style}`, style, side, rules: {}, play: { [side]: play } })))
    : [{ name: 'current', rules: {} }, ...all('variant').map(text => {
    const [name, body = ''] = text.split(/:(.*)/s);
    const variant = { name, rules: {} };
    for (const part of body.split(',').filter(Boolean)) {
      const [key, value] = part.split(/=(.*)/s);
      if (key === 'win') variant.win = value;
      else if (key === 'yomi') variant.yomi = +value;
      // card.wire.cost=1 changes a number on one card.
      else if (key.startsWith('card.')) (variant.cards ||= []).push([...key.split('.').slice(1), +value]);
      else variant.rules[key] = +value;
    }
    return variant;
  })];
  if (viable) {
    const { allOptions } = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'game', 'usage.js')).href);
    const yomi = variants.some(v => v.yomi) ? 1 : 0;
    const rules = variants.find(v => v.yomi)?.rules || {}, cards = variants.find(v => v.yomi)?.cards;
    const DENY = { burn: { noBurn: true }, second: { noSecond: true }, works: { noWorks: true }, march: { noMarch: true }, dig: { noDig: true }, sap: { noDig: true }, counter: { noCounter: true }, 'gamble:drop': { noGamble: true }, 'gamble:hold': { noGamble: true } };
    variants.length = 0;
    variants.push({ name: 'base', rules, cards, yomi });
    for (const side of ['F', 'V']) {
      for (const key of allOptions(side)) {
        if (all('only')[0] && !all('only')[0].split(',').includes(key.replace('card:', ''))) continue;
        const play = key.startsWith('card:') ? { ban: key.slice(5) } : DENY[key];
        // The two gamble-only keys and the two digging orders share a switch, so each is run once.
        const label = play?.noGamble ? 'all gambles' : key;
        if (play && !variants.some(v => v.name === `${side} ${label}`)) variants.push({ name: `${side} ${label}`, side, key: label, rules, cards, yomi, play: { [side]: play } });
      }
    }
    pairs.length = 1;
  }

  const here = dirname(fileURLToPath(import.meta.url));
  let cardsOf = null;
  if (seconds) {
    ({ CARDS: cardsOf } = await import(pathToFileURL(join(here, '..', 'src', 'data', 'cards.js')).href));
    const base = variants.find(v => v.yomi) || variants[0];
    const { rules, cards, yomi } = base;
    variants.length = 0;
    // A card that only a detachment brings is tested in that detachment's deck.
    const { DECKS, DETACHMENTS } = await import(pathToFileURL(join(here, '..', 'src', 'data', 'cards.js')).href);
    const pairFor = id => {
      const side = cardsOf[id].side;
      if (DECKS[side][id]) return [0, 0];
      const n = DETACHMENTS[side].findIndex(d => d.add[id]) + 1;
      return side === 'F' ? [n, 0] : [0, n];
    };
    const based = new Set();
    for (const [id, c] of Object.entries(cardsOf)) {
      if (all('side')[0] && c.side !== all('side')[0]) continue;
      if (all('only')[0] && !all('only')[0].split(',').includes(id)) continue;
      const pair = pairFor(id), base = `base ${pair}`;
      if (!based.has(base)) variants.push({ name: base, pair, rules, cards, yomi });
      based.add(base);
      variants.push({ name: `${id} printed`, id, pair, rules, cards, yomi, play: { [c.side]: { noSecondOf: id } } });
      variants.push({ name: `${id} second`, id, pair, rules, cards, yomi, play: { [c.side]: { prefer: id } } });
    }
  }

  const started = Date.now(), dir = fastCopy(), CHUNK = 50;
  const jobs = variants.flatMap(variant => (variant.pair ? [variant.pair] : pairs).flatMap(pair => Array.from({ length: Math.ceil(games / CHUNK) },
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
  if (seconds) {
    const { SECONDS } = await import(pathToFileURL(join(here, '..', 'src', 'data', 'seconds.js')).href);
    const of = name => total(done.filter(d => d.job.variant.name === name));
    console.log(`Printed text against second ability (${games} games each). "second gains" is the win % of the card's side`);
    console.log(`when it always plays the second ability where it would do something, minus when it never does.`);
    for (const side of ['F', 'V']) {
      const win = t => 100 * (side === 'F' ? t.french : t.games - t.french) / t.games;
      const rows = [...new Set(variants.filter(v => v.id && cardsOf[v.id].side === side).map(v => v.id))].map(id => {
        const base = of(`base ${variants.find(v => v.id === id).pair}`);
        const second = (base.used[`w ${id}`] || 0) / base.games, printed = (base.used[`${side} card:${id}`] || 0) / base.games;
        return { card: cardsOf[id].name, second: SECONDS[id].name, 'computer picks second %': +pc(second, second + printed) || 0,
          'second gains': +(win(of(`${id} second`)) - win(of(`${id} printed`))).toFixed(1) };
      });
      if (!rows.length) continue;
      console.log(side === 'F' ? 'French' : 'Viet Minh');
      console.table(rows.sort((a, b) => b['second gains'] - a['second gains']));
    }
    console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return;
  }
  if (viable) {
    const { optionName } = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'game', 'usage.js')).href);
    const base = total(done.filter(d => d.job.variant.name === 'base'));
    const win = (t, side) => 100 * (side === 'F' ? t.french : t.games - t.french) / t.games;
    console.log(`What each option is worth (${games} games each; French win ${pc(base.french, base.games)}% with everything allowed)`);
    for (const side of ['F', 'V']) {
      const rows = variants.filter(v => v.side === side).map(v => {
        const id = v.key.startsWith('card:') ? v.key.slice(5) : null;
        const times = (base.used[`${side} ${v.key}`] || 0) / base.games, drawn = id ? (base.used[`drawn ${id}`] || 0) / base.games : 0;
        return { option: v.key === 'all gambles' ? v.key : optionName(side, v.key), 'uses a game': +times.toFixed(2), 'played when drawn %': id ? +pc(times, drawn) : '-',
          worth: +(win(base, side) - win(total(done.filter(d => d.job.variant.name === v.name)), side)).toFixed(1) };
      });
      console.log(side === 'F' ? 'French' : 'Viet Minh');
      console.table(rows.sort((a, b) => b.worth - a.worth));
    }
    console.log('Every option a game, as used:', Object.fromEntries(Object.entries(base.used).filter(([k]) => / (march|dig|sap|counter|gamble|order)/.test(k)).map(([k, n]) => [k, +(n / base.games).toFixed(2)])));
    console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return;
  }
  if (styles) {
    const rate = (style, side) => {
      const t = total(done.filter(d => d.job.variant.name === `${side} ${style}`));
      return +pc(side === 'F' ? t.french : t.games - t.french, t.games);
    };
    console.log(`Win % of the side playing that way, against the standard computer (${games} games a matchup)`);
    console.table(Object.fromEntries(Object.keys(STYLES).map(k => [k, { 'as French': rate(k, 'F'), 'as Viet Minh': rate(k, 'V') }])));
    const usual = total(done.filter(d => d.job.variant.name === 'F standard'));
    const cards = Object.entries((await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'cards.js')).href)).CARDS);
    const per = id => ((usual.used[`F card:${id}`] || 0) + (usual.used[`V card:${id}`] || 0)) / usual.games;
    console.log('Cards the standard computer plays less than once in 20 games:',
      cards.filter(([id]) => per(id) < 0.05).map(([id, c]) => `${c.name} (${per(id).toFixed(3)})`).join(', ') || 'none');
    console.log('Gambles and marches a game:', Object.fromEntries(Object.entries(usual.used).filter(([k]) => !/ card:|^drawn /.test(k))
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
    return [v.name, { 'French %': +pc(t.french, t.games), 'French dead late turns %': +pc(t.idle, t.late), 'turns': +(t.turns / t.games).toFixed(2), 'lost': +(t.lost / t.games).toFixed(2),
      'Claudine falls %': +pc(t.claudine, t.games), 'VM wins by T7 %': +pc(t.early, wins), 'no-Claudine wins %': +pc(t.sets.filter(s => !s.includes('claudine')).length, wins), 'winning mixes': Object.keys(count).length, 'top 5 mixes %': +pc(top, wins) }];
  })));
  for (const v of variants) {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    console.log(`${v.name}, second abilities and works a game:`, JSON.stringify(Object.fromEntries(Object.entries(t.used).filter(([k]) => /^x second| works$/.test(k)).map(([k, n]) => [k.replace('x ', ''), +(n / t.games).toFixed(2)]))));
    if (process.env.SECONDS && v.name === 'now') console.log('uses of each second ability a game', JSON.stringify(Object.entries(t.used).filter(([k]) => k[0] === 'w' && k[1] === ' ').map(([k, n]) => [k.slice(2), +(n / t.games).toFixed(2)]).sort((a, b) => b[1] - a[1])));
  }
  for (const v of variants.filter(v => v.yomi)) {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    console.log(`${v.name}, orders a game:`, Object.fromEntries(Object.entries(t.used).filter(([k]) => / order:|^read /.test(k)).map(([k, n]) => [k, +(n / t.games).toFixed(2)])));
  }
  console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}

if (isMainThread) await main();
else await work(workerData);
