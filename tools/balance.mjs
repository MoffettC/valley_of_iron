// Computer-against-computer balance runs, using every core. Run from the project folder:
//   node tools/balance.mjs                                   current rules, 7 matchups, 600 games each
//   node tools/balance.mjs --games 200                       a quick look (noise about 4 points)
//   node tools/balance.mjs --variant two:othersWithClaudine=2 --variant "any6:win=claud||n>=6"
// A variant changes numbers in RULES, or the Viet Minh win test (claud: Claudine held, n: strongpoints held).
//   node tools/balance.mjs --variant open:yomi=0             Orders (yomi) are on, as in the game; this turns them off
//   node tools/balance.mjs --variant dear:card.wire.cost=2   a number on a card
//   node tools/balance.mjs --profiles                        each way of playing against the standard computer
//   node tools/balance.mjs --profiles like-you,cautious --variant fire:coverFloor=1    does a change help every kind of player?
//   node tools/balance.mjs --profiles --profile "mine:cards=2,marchRate=0,gambleRate=0.3"   add a player of your own
//   node tools/balance.mjs --profiles skill-50,skill-60,skill-70      players who are right only part of the time
//   node tools/balance.mjs --profiles --level veteran        --profiles and --cross face the Regular computer unless told
//   node tools/balance.mjs --profiles skill-60 --variant try:cpuV=0.8,cpuF=0.4       try other computer strengths
//   node tools/balance.mjs --cross --games 100               every French profile against every Viet Minh profile
//   node tools/balance.mjs --check                           the harness tests itself
//   node tools/balance.mjs --seconds --games 3000             each card, printed text against second ability
//     --side V   one side only
//   node tools/balance.mjs --viable --variant orders:yomi=1  what gets used, and what each card or move is worth
//     --only wire,salvage,barrage   measure just those
//     A card or move is worth: win % of its side with it, minus win % when that side is denied it.
// The enemy studies each French profile first (--no-study turns that off), as it studies a returning player.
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
//   cards: card plays a turn (2.5 = two or three)   marchRate, secondRate, burnRate, digRate, gambleRate: share of the
//   chances taken (0 never, 1 as the computer would)   only: leans on one kind of card   noise: misjudges cards
//   skill: share of card plays and orders that are the computer's best choice; the rest are another sensible one.
//   It also sets marchRate, secondRate, burnRate, digRate and gambleRate unless the profile gives them.
//   hold: favours cards played on these strongpoints   sides: who the profile makes sense for (both if left out)
const PROFILES = {
  standard: {},
  // Imperfect players. "Best" means the computer's own first choice, which is not perfect play.
  'skill-90': { skill: 0.9 },
  'skill-70': { skill: 0.7 },
  'skill-60': { skill: 0.6 },
  'skill-50': { skill: 0.5 },
  // Set from the saved games of 25 and 26 December: about 2 cards a turn, no marches, few gambles, no second abilities.
  'like-you': { sides: 'F', cards: 2, marchRate: 0, secondRate: 0, gambleRate: 0.25, burnRate: 0.3 },
  'beginner': { cards: 2, noise: 8, marchRate: 0, secondRate: 0, gambleRate: 0 },
  'sloppy': { noise: 10 },
  'random-cards': { random: true },
  'infantry': { only: 'assault' },
  'guns': { only: 'guns' },
  'works': { only: 'works' },
  'tricks': { only: 'tricks' },
  'cautious': { gambleRate: 0 },
  'never-marches': { marchRate: 0 },
  'printed-only': { secondRate: 0 },
  'never-burns': { burnRate: 0 },
  'few-cards': { cards: 2 },
  'holds-the-centre': { sides: 'F', hold: ['claudine', 'claudine5', 'eliane', 'eliane1', 'eliane4', 'dominique', 'dominique1', 'dominique3', 'huguette', 'huguette1'] },
  'fights-forward': { sides: 'F', hold: ['gabrielle', 'beatrice', 'annemarie', 'isabelle', 'isabelle5'] },
  // The four French strategies (src/game/aiFrench.js), by a player who makes the best choice 60% of the time.
  'outer-60': { sides: 'F', skill: 0.6, strategy: 'outer' },
  'inner-60': { sides: 'F', skill: 0.6, strategy: 'inner' },
  'depth-60': { sides: 'F', skill: 0.6, strategy: 'depth' },
  'points-60': { sides: 'F', skill: 0.6, strategy: 'points' },
  // The Viet Minh approaches and scopes (src/game/aiViet.js), at 60%.
  'rush-60': { sides: 'V', skill: 0.6, strategy: 'rush' },
  'buildup-60': { sides: 'V', skill: 0.6, strategy: 'buildup' },
  'artillery-60': { sides: 'V', skill: 0.6, strategy: 'artillery' },
  'wide-60': { sides: 'V', skill: 0.6, strategy: 'wide' },
  'deep-60': { sides: 'V', skill: 0.6, strategy: 'deep' },
  'grind-60': { sides: 'V', skill: 0.6, strategy: 'grind' },
};
const STUDIED = 8; // games the enemy studies, as profile.js does
// The game's skill and habit settings for one test player (see src/game/level.js).
const HABITS = ['march', 'second', 'burn', 'dig', 'gamble'];
const settings = (profile = {}) => ({
  skill: profile.skill ?? 1,
  rates: Object.fromEntries(HABITS.filter(h => profile[`${h}Rate`] !== undefined).map(h => [h, profile[`${h}Rate`]])),
});
const fits = (name, side) => !PROFILES[name].sides || PROFILES[name].sides === side;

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
  // Study games keep only the number of units on each strongpoint, which is all the war record reads.
  patch('game/logger.js', /board: structuredClone\(state\.points\),/, 'board: globalThis.BOARD ? state.points.map(p => ({ F: { length: p.F.length }, V: { length: p.V.length } })) : undefined,');
  patch('game/logger.js', /hands: structuredClone\(state\.hands\),/, '');
  patch('game/logger.js', /export async function save\(state\) \{/, '$& return;');
  // Test players use the game's own skill setting (level.js). Only what the game has no knob for is patched in.
  patch('game/ai.js', /const SIDES = \{/, "const opt = side => globalThis.PLAY?.[side] || {};\n$&");
  // Burning a card does not use up one of the turn's card plays.
  patch('game/ai.js', /if \(aiBurn\(state, side, ai, plan\)\) continue;/, 'if (aiBurn(state, side, ai, plan)) { played--; continue; }');
  patch('game/ai.js', /let played = 0; played < 8;/, 'let played = 0, cap = opt(side).cards ? Math.floor(opt(side).cards + Math.random()) : 8; played < cap;');
  patch('game/ai.js', /const total = score \+ .*;/, 'const o = opt(side); const total = o.random ? 3 + Math.random() * 10 : score + massing + Math.random() + (o.noise ? (Math.random() - 0.5) * o.noise : 0) + (o.hold?.includes(point.id) && score > 0 ? 4 : 0);');
  patch('game/ai.js', /const other = seconds \? secondScore\(state, id, point\) : 0;/, 'let other = !seconds || opt(side).noSecondOf === id ? 0 : secondScore(state, id, point); if (other && opt(side).prefer === id) other += 100;');
  // Head-to-head runs: a preferred card waits for its second ability wherever that would do something.
  patch('game/ai.js', /if \(blocked\(state, id, point\) \|\| /, 'if ((opt(side).prefer === id && state.points.some(x => secondScore(state, id, x))) || blocked(state, id, point) || ');
  patch('game/ai.js', /aiWorks\(state, side, ai, plan\);\n/, 'if (!opt(side).noWorks) $&');
  patch('game/adapt.js', /import \{ lean, USUAL \}/, 'import { lean, USUAL, habit }');
  patch('game/adapt.js', /let out = score \* lean\(state\.approach, id\);/, '$& const only = globalThis.PLAY?.[side]?.only; if (only) out *= habit(id) === only ? 2.5 : 0.6;');
  patch('game/state.js', /const id = state\.decks\[side\]\.pop\(\);/, 'let id = state.decks[side].pop(); while (id && globalThis.PLAY?.[side]?.ban === id) id = state.decks[side].pop(); if (!id) return null;');
  return dir;
}

async function work({ dir }) {
  let record = '[]'; // the past games the computer can see
  globalThis.localStorage = { getItem: () => record, setItem() {} };
  globalThis.fetch = async () => ({ ok: false });
  globalThis.document = { getElementById: () => ({}) };
  const load = file => import(pathToFileURL(join(dir, file)).href);
  const [{ RULES }, { newState }, { openGame, endTurn }, { playAI }, { resetLog, entries }, { tally }, war] = await Promise.all(
    ['data/strongpoints.js', 'game/state.js', 'game/turn.js', 'game/ai.js', 'game/logger.js', 'game/usage.js', 'game/profile.js'].map(load));
  const { LEVELS } = await load('game/level.js');
  const studied = new Map();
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
    const deal = base => {
      let seed = base;
      Math.random = () => {
        let t = (seed = (seed + 0x6D2B79F5) | 0);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const yomi = job.variant.yomi !== 0;
    const game = async lesson => {
      resetLog();
      const s = newState('F', { F, V }, yomi);
      // A French test player can be held to one strategy (aiFrench.js): outer, inner, depth or points.
      if (globalThis.PLAY?.F?.strategy) s.style.F = globalThis.PLAY.F.strategy;
      // A Viet Minh test player can be held to one approach (rush, buildup, artillery) or one scope (wide, deep, grind).
      const vs = globalThis.PLAY?.V?.strategy;
      if (vs) s.style.V = ['rush', 'buildup', 'artillery'].includes(vs) ? { ...s.style.V, how: vs } : { ...s.style.V, where: vs };
      // A side with no test player is the computer, at full strength unless a level is being tried.
      s.skill = {}; s.rates = {};
      for (const side of ['F', 'V']) {
        const test = globalThis.PLAY?.[side];
        const set = settings(test);
        s.skill[side] = test ? set.skill : job.variant.cpu?.[side] ?? LEVELS[job.variant.level || 'veteran'][side];
        s.rates[side] = set.rates;
      }
      // What the computer learnt from the study games: an approach to take, and the player's habits.
      record = lesson ? lesson.record : '[]';
      war.history();
      if (lesson) { s.approach = war.chooseApproach('V'); s.read = war.tendencies('F'); }
      openGame(s);
      for (let k = 0; !s.over && k < 40; k++) { playAI(s, 'F'); await endTurn(s); }
      return s;
    };
    let lesson = null;
    if (job.variant.study) {
      const key = `${job.variant.name} ${job.pair}`;
      if (!studied.has(key)) {
        const list = [];
        globalThis.BOARD = true;
        for (let i = 0; i < STUDIED; i++) {
          deal(i * 40503 + 977);
          await game(null);
          list.push(war.summarise(`study-${String(i).padStart(2, '0')}`, entries));
        }
        globalThis.BOARD = false;
        studied.set(key, { record: JSON.stringify(list.filter(Boolean)) });
      }
      lesson = studied.get(key);
    }
    for (let i = job.from; i < job.to; i++) {
      deal(i * 2654435761 + F * 97 + V * 7919);
      const s = await game(lesson);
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
      // The new French tools, and how the battle was decided.
      const real = l => !CARDS[l.id]?.hidden;
      sum.vpF = (sum.vpF || 0) + (s.final?.F || 0); sum.vpV = (sum.vpV || 0) + (s.final?.V || 0); sum.onPoints = (sum.onPoints || 0) + (s.final ? 1 : 0);
      sum.deadF = (sum.deadF || 0) + (s.losses || []).filter(l => l.side === 'F' && real(l)).length;
      sum.deadV = (sum.deadV || 0) + (s.losses || []).filter(l => l.side === 'V' && real(l)).length;
      for (const e of entries) {
        if (e.data?.act === 'fire') count('F fire order');
        if (e.data?.act === 'feign') count('F feign');
        if (e.data?.act === 'decoy') count('F decoy');
        if (e.data?.strategy) count('F strategy bonus');
        if (/^Relief attack/.test(e.text)) count('F relief');
        if (/^Counter-attack on/.test(e.text)) count('F counter');
        if (e.data?.move === 'F' && /falls back/.test(e.text)) count('F retreat');
        if (e.data?.fx === 'capture' && e.data?.side === 'F') count('F retaken');
      }
      sum.claudine += taken.includes('claudine');
      if (!french) { sum.sets.push(taken.sort().join('+')); if (turns <= 8) sum.early++; }
    }
    parentPort.postMessage({ job, sum });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const all = name => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
  const games = +all('games')[0] || 600;
  const pairs = (all('pairs')[0] || '0-0,1-0,2-0,3-0,0-1,0-2,0-3').split(',').map(p => p.split('-').map(Number));
  const cross = args.includes('--cross'), profiles = args.includes('--profiles') || args.includes('--styles');
  const viable = args.includes('--viable'), seconds = args.includes('--seconds'), study = !args.includes('--no-study');
  if (args.includes('--check')) return check();
  // --profile "name:key=value,..." adds a profile, or changes one of the built-in ones.
  for (const text of all('profile')) {
    const [name, body = ''] = text.split(/:(.*)/s);
    const made = { ...PROFILES[name] };
    for (const part of body.split(',').filter(Boolean)) {
      const [key, value] = part.split(/=(.*)/s);
      made[key] = ['only', 'sides', 'strategy'].includes(key) ? value : key === 'hold' ? value.split('+') : +value;
    }
    PROFILES[name] = made;
  }
  const variants = [{ name: 'current', rules: {} }, ...all('variant').map(text => {
    const [name, body = ''] = text.split(/:(.*)/s);
    const variant = { name, rules: {} };
    for (const part of body.split(',').filter(Boolean)) {
      const [key, value] = part.split(/=(.*)/s);
      if (key === 'win') variant.win = value;
      else if (key === 'level') variant.level = value;
      else if (key === 'cpuF' || key === 'cpuV') (variant.cpu ||= {})[key.at(-1)] = +value;
      else if (key === 'yomi') variant.yomi = +value;
      // card.wire.cost=1 changes a number on one card.
      else if (key.startsWith('card.')) (variant.cards ||= []).push([...key.split('.').slice(1), +value]);
      else variant.rules[key] = +value;
    }
    return variant;
  })];
  // Kinds of player are judged against the computer the game starts with (Regular); rule comparisons at full strength.
  const level = all('level')[0] || (profiles || cross ? 'regular' : 'veteran');
  for (const v of variants) { v.study = study; v.level ||= level; }
  if (viable) {
    const { allOptions } = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'game', 'usage.js')).href);
    const chosen = variants.at(-1), { rules, cards, yomi } = chosen;
    const DENY = { burn: { burnRate: 0 }, second: { secondRate: 0 }, works: { noWorks: true }, march: { marchRate: 0 }, dig: { digRate: 0 }, sap: { digRate: 0 }, 'gamble:drop': { gambleRate: 0 }, 'gamble:hold': { gambleRate: 0 } };
    variants.length = 0;
    variants.push({ name: 'base', rules, cards, yomi, study });
    for (const side of ['F', 'V']) {
      for (const key of allOptions(side)) {
        if (all('only')[0] && !all('only')[0].split(',').includes(key.replace('card:', ''))) continue;
        const play = key.startsWith('card:') ? { ban: key.slice(5) } : DENY[key];
        // The two gamble-only keys and the two digging orders share a switch, so each is run once.
        const label = play?.gambleRate === 0 ? 'all gambles' : key;
        if (play && !variants.some(v => v.name === `${side} ${label}`)) variants.push({ name: `${side} ${label}`, side, key: label, rules, cards, yomi, study, play: { [side]: play } });
      }
    }
    pairs.length = 1;
  }

  const here = dirname(fileURLToPath(import.meta.url));
  let cardsOf = null;
  if (seconds) {
    ({ CARDS: cardsOf } = await import(pathToFileURL(join(here, '..', 'src', 'data', 'cards.js')).href));
    const base = variants.at(-1);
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
      if (!based.has(base)) variants.push({ name: base, pair, rules, cards, yomi, study });
      based.add(base);
      variants.push({ name: `${id} printed`, id, pair, rules, cards, yomi, study, play: { [c.side]: { noSecondOf: id } } });
      variants.push({ name: `${id} second`, id, pair, rules, cards, yomi, study, play: { [c.side]: { prefer: id } } });
    }
  }

  const chosen = [...variants];
  const wanted = (() => {
    const next = args[args.indexOf('--profiles') + 1];
    const list = args.includes('--profiles') && next && !next.startsWith('--') ? next.split(',') : Object.keys(PROFILES);
    for (const name of list) if (!PROFILES[name]) throw new Error(`no profile called ${name}: ${Object.keys(PROFILES).join(', ')}`);
    return list.includes('standard') ? list : ['standard', ...list];
  })();
  if (profiles && !cross) {
    variants.length = 0;
    for (const v of chosen) for (const profile of wanted) for (const side of ['F', 'V']) {
      if (fits(profile, side)) variants.push({ ...v, name: `${v.name}|${side}|${profile}`, base: v.name, side, profile, play: { [side]: PROFILES[profile] } });
    }
  }
  if (cross) {
    variants.length = 0;
    const v = chosen.at(-1);
    for (const f of wanted.filter(n => fits(n, 'F'))) for (const e of wanted.filter(n => fits(n, 'V'))) {
      variants.push({ ...v, name: `${f}|${e}`, f, e, play: { F: PROFILES[f], V: PROFILES[e] } });
    }
    if (!all('pairs')[0]) pairs.length = 1;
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
  const of = name => total(done.filter(d => d.job.variant.name === name));
  if (profiles && !cross) {
    const times = (t, key) => (t.used?.[key] || 0) / t.games;
    const plays = (t, side) => Object.entries(t.used).filter(([k]) => k.startsWith(`${side} card:`)).reduce((n, [, c]) => n + c, 0) / t.turns;
    for (const side of ['F', 'V']) {
      const win = t => 100 * (side === 'F' ? t.french : t.games - t.french) / t.games;
      console.log(`\n${side === 'F' ? 'Profiles playing the French' : 'Profiles playing the Viet Minh'}, against the standard computer (${games} games x ${pairs.length} matchups)`);
      for (const v of chosen) {
        const rows = {};
        for (const profile of wanted.filter(n => fits(n, side))) {
          const t = of(`${v.name}|${side}|${profile}`), was = of(`${chosen[0].name}|${side}|${profile}`);
          rows[profile] = { 'win %': +win(t).toFixed(1), ...(v === chosen[0] ? {} : { change: +(win(t) - win(was)).toFixed(1) }),
            turns: +(t.turns / t.games).toFixed(1), ...(side === 'F' ? { 'losses by turn 8 %': +pc(t.early, t.games - t.french) || 0 } : {}),
            'cards/turn': +plays(t, side).toFixed(1), marches: +times(t, `${side} march`).toFixed(1),
            gambles: +Object.keys(t.used).filter(k => k.startsWith(`${side} gamble:`)).reduce((n, k) => n + times(t, k), 0).toFixed(1),
            seconds: +times(t, `${side} second`).toFixed(1), burns: +times(t, `${side} burn`).toFixed(1),
            ...(side === 'F' ? { 'on points %': +pc(t.onPoints, t.games), VP: `${(t.vpF / Math.max(1, t.onPoints)).toFixed(1)}-${(t.vpV / Math.max(1, t.onPoints)).toFixed(1)}`,
              lost: +(t.lost / t.games).toFixed(1), 'units F/V': `${(t.deadF / t.games).toFixed(1)}/${(t.deadV / t.games).toFixed(1)}`,
              retreats: +times(t, 'F retreat').toFixed(1), reliefs: +times(t, 'F relief').toFixed(1), counters: +times(t, 'F counter').toFixed(1),
              retaken: +times(t, 'F retaken').toFixed(1), fire: +times(t, 'F fire order').toFixed(1), feints: +(times(t, 'F feign') + times(t, 'F decoy')).toFixed(1), bonus: +times(t, 'F strategy bonus').toFixed(1) } : {}) };
        }
        console.log(`${v.name}:`);
        console.table(rows);
      }
    }
    if (side_record()) console.log('Your saved games (rules changed between them):', side_record());
    console.log(`Noise: about ${(98 / Math.sqrt(games * pairs.length)).toFixed(1)} points either way on a single win %.`);
    console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
    return;
  }
  if (cross) {
    console.log(`French win % by profile: French down the side, Viet Minh across (${games} games a cell, "${chosen.at(-1).name}" rules)`);
    console.table(Object.fromEntries(wanted.filter(n => fits(n, 'F')).map(f => [f, Object.fromEntries(wanted.filter(n => fits(n, 'V'))
      .map(e => { const t = of(`${f}|${e}`); return [e, +pc(t.french, t.games)]; }))])));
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
      'Claudine falls %': +pc(t.claudine, t.games), 'VM wins by T8 %': +pc(t.early, wins), 'no-Claudine wins %': +pc(t.sets.filter(s => !s.includes('claudine')).length, wins), 'winning mixes': Object.keys(count).length, 'top 5 mixes %': +pc(top, wins) }];
  })));
  for (const v of variants) {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    console.log(`${v.name}, second abilities and works a game:`, JSON.stringify(Object.fromEntries(Object.entries(t.used).filter(([k]) => /^x second| works$/.test(k)).map(([k, n]) => [k.replace('x ', ''), +(n / t.games).toFixed(2)]))));
    if (process.env.SECONDS && v.name === 'now') console.log('uses of each second ability a game', JSON.stringify(Object.entries(t.used).filter(([k]) => k[0] === 'w' && k[1] === ' ').map(([k, n]) => [k.slice(2), +(n / t.games).toFixed(2)]).sort((a, b) => b[1] - a[1])));
  }
  for (const v of variants.filter(v => v.yomi !== 0)) {
    const t = total(done.filter(d => d.job.variant.name === v.name));
    console.log(`${v.name}, orders a game:`, Object.fromEntries(Object.entries(t.used).filter(([k]) => / order:|^read /.test(k)).map(([k, n]) => [k, +(n / t.games).toFixed(2)])));
  }
  console.log(`${done.reduce((n, d) => n + d.sum.games, 0)} games in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}

// The same figures from the games actually played, out of the war record the game keeps.
function side_record(side = 'F') {
  let games;
  try { games = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'logs', 'history.json'), 'utf8')); } catch { return null; }
  const list = games.filter(g => g.me === side);
  if (!list.length) return null;
  const turns = list.reduce((n, g) => n + g.turns, 0);
  const mean = f => +(list.reduce((n, g) => n + f(g), 0) / list.length).toFixed(1);
  return { games: list.length, won: list.filter(g => g.won === side).length, 'cards/turn': +(list.reduce((n, g) => n + g.sides[side].plays, 0) / turns).toFixed(1),
    marches: mean(g => g.sides[side].marches), gambles: mean(g => g.sides[side].gambles), seconds: mean(g => g.used?.[side]?.second || 0), burns: mean(g => g.used?.[side]?.burn || 0) };
}

// Does the harness do what it says? Runs itself on small samples and checks the answers.
async function check() {
  const { execFileSync } = await import('node:child_process');
  const run = (...args) => execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { encoding: 'utf8' });
  // The tables as rows of cells, without the timing line.
  const rows = text => Object.fromEntries(text.split('\n').filter(l => l.startsWith('│')).map(l => l.split('│').slice(1, -1).map(c => c.trim()))
    .filter(c => c[0] !== '(index)').map(c => [c[0].replace(/'/g, ''), c.slice(1)]));
  const heads = text => text.split('\n').find(l => l.includes('(index)')).split('│').slice(2, -1).map(c => c.trim().replace(/'/g, ''));
  let failed = 0;
  const expect = (what, ok) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); failed += !ok; };
  const args = ['--profiles', 'standard,like-you,never-marches,printed-only,cautious,few-cards,skill-70,skill-50', '--games', '100', '--pairs', '0-0'];
  const first = run(...args), second = run(...args);
  const strip = t => t.replace(/games in \d+ s/, '');
  expect('the same command gives the same result', strip(first) === strip(second));
  const french = first.split('Profiles playing the Viet Minh')[0];
  const table = rows(french), cols = heads(french), at = (p, col) => +table[p][cols.indexOf(col)];
  expect('never-marches does not march', at('never-marches', 'marches') === 0 && at('standard', 'marches') > 0);
  expect('the computer French fall back out of lost fights (over 1 retreat a game), and never-marches does not', at('standard', 'retreats') > 1 && at('never-marches', 'retreats') === 0);
  expect('printed-only uses no second abilities', at('printed-only', 'seconds') === 0 && at('standard', 'seconds') > 0);
  expect('cautious takes no gambles', at('cautious', 'gambles') === 0 && at('standard', 'gambles') > 0);
  expect('few-cards plays 2 cards a turn or fewer', at('few-cards', 'cards/turn') <= 2 && at('standard', 'cards/turn') > at('few-cards', 'cards/turn'));
  expect('like-you plays like the saved games (1.5-2.5 cards a turn, no marches, under 4 gambles)',
    at('like-you', 'cards/turn') >= 1.5 && at('like-you', 'cards/turn') <= 2.5 && at('like-you', 'marches') === 0 && at('like-you', 'gambles') < 4);
  // Standard and 70% are only a few points apart, closer than 100 games can tell, so each is compared with 50%.
  expect('less skill means fewer French wins (standard and 70% beat 50%)', at('standard', 'win %') > at('skill-50', 'win %') + 5 && at('skill-70', 'win %') > at('skill-50', 'win %') + 5);
  const studied = run('--games', '200', '--pairs', '0-0'), unstudied = run('--games', '200', '--pairs', '0-0', '--no-study');
  expect('studying the player changes how the enemy plays', strip(studied) !== strip(unstudied));
  const changed = run('--games', '100', '--pairs', '0-0', '--variant', 'dear:card.wire.cost=9');
  expect('a changed card changes the result, and the baseline stays put', JSON.stringify(rows(changed).current) !== JSON.stringify(rows(changed).dear));
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  process.exitCode = failed ? 1 : 0;
}

if (isMainThread) await main();
else await work(workerData);
