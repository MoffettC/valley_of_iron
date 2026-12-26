// The war record: who won, how each side played, and what the computer has learnt about the player.
import { APPROACHES, HABITS, habit, classify } from './style.js';
import { RULES } from '../data/strongpoints.js';
import { tally } from './usage.js';

const KEY = 'voi-history';
const KEEP = 100; // games kept
const RECENT = 8; // games the computer studies
const SIDE = { French: 'F', 'Viet Minh': 'V' };
const flip = side => (side === 'F' ? 'V' : 'F');

// One finished game, boiled down from its log. Returns null for an unfinished one.
export function summarise(id, entries) {
  const result = entries.find(e => e.phase === 'Result');
  // Older logs do not name the player's side: it is the one the computer did not plan for.
  const setup = entries.find(e => e.data.me), plan = entries.find(e => / plan$/.test(e.phase));
  if (!result || !(setup || plan)) return null;
  const me = setup ? setup.data.me : flip(SIDE[plan.phase.replace(/ plan$/, '')]);
  const sides = {};
  for (const [label, side] of Object.entries(SIDE)) {
    const plays = entries.filter(e => e.phase === `${label} cards` && e.data.card && e.data.point);
    const n = plays.length || 1;
    const shares = Object.fromEntries(HABITS.map(h => [h, plays.filter(e => habit(e.data.card) === h).length / n]));
    const targets = {};
    plays.forEach(e => { targets[e.data.point] = (targets[e.data.point] || 0) + 1 / n; });
    // The most men the side ever had on one strongpoint, averaged over the turns.
    const byTurn = {};
    entries.forEach(e => e.board?.forEach(p => { byTurn[e.turn] = Math.max(byTurn[e.turn] || 0, p[side].length); }));
    const stacks = Object.values(byTurn);
    sides[side] = {
      plays: plays.length, shares, targets, style: classify(side, shares),
      stack: stacks.reduce((a, b) => a + b, 0) / (stacks.length || 1),
      gambles: entries.filter(e => e.data.gamble && e.data.side === side).length,
      marches: entries.filter(e => e.data.move === side).length,
    };
  }
  return {
    id, me, won: SIDE[result.text.split(' win')[0]], turns: Math.min(RULES.turns, entries.at(-1).turn),
    approach: entries.find(e => e.data.approach)?.data.approach || 'balanced', level: entries.find(e => e.data.level)?.data.level || 'veteran', sides, used: tally(entries),
  };
}

let memory = [];
export function history() {
  try { memory = JSON.parse(localStorage.getItem(KEY)) || memory; } catch { /* not kept */ }
  return memory;
}
function keep(list) {
  const byId = new Map(list.map(g => [g.id, g]));
  memory = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)).slice(-KEEP);
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* not kept */ }
}
export function forget() {
  memory = [];
  try { localStorage.removeItem(KEY); } catch { /* not kept */ }
}
// server.py keeps a copy in src/logs, so clearing the browser does not lose the record.
export async function loadRecord() {
  try {
    const reply = await fetch('src/logs/history.json');
    if (reply.ok) keep([...await reply.json(), ...history()]);
  } catch { /* no server */ }
}
export function remember(id, entries) {
  const game = summarise(id, entries);
  if (!game) return null;
  keep([...history(), game]);
  fetch('/history', { method: 'POST', body: JSON.stringify(game) }).catch(() => {});
  return game;
}

// What the player tends to do with one side, over their latest games with it.
export function tendencies(side, games = history()) {
  const list = games.filter(g => g.me === side).slice(-RECENT);
  if (!list.length) return null;
  const mean = f => list.reduce((n, g) => n + f(g.sides[side]), 0) / list.length;
  const shares = Object.fromEntries(HABITS.map(h => [h, mean(s => s.shares[h])]));
  const targets = {};
  list.forEach(g => Object.entries(g.sides[side].targets).forEach(([p, v]) => { targets[p] = (targets[p] || 0) + v / list.length; }));
  return { games: list.length, shares, targets, style: classify(side, shares), stack: mean(s => s.stack) };
}

// How often the computer has won with each approach against this player.
export function approachRecord(aiSide, games = history()) {
  return Object.fromEntries(APPROACHES.map(a => {
    const played = games.filter(g => g.me !== aiSide && g.approach === a);
    return [a, { games: played.length, wins: played.filter(g => g.won === aiSide).length }];
  }));
}

// The approach that answers each habit of the player, tried a little more often.
const ANSWER = { assault: 'works', works: 'guns', guns: 'tricks', tricks: 'assault' };

// A mixed strategy: what has won is chosen more often, but nothing is ever certain.
export function chooseApproach(aiSide, roll = Math.random()) {
  const games = history();
  const record = approachRecord(aiSide, games);
  const read = tendencies(flip(aiSide), games);
  const weights = APPROACHES.map(a => {
    const rate = (record[a].wins + 1) / (record[a].games + 2);
    return rate ** 2 * (read && ANSWER[read.style] === a ? 1.8 : 1);
  });
  let left = roll * weights.reduce((x, y) => x + y, 0);
  return APPROACHES[weights.findIndex(w => (left -= w) < 0)] || 'balanced';
}
