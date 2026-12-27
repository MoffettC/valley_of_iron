// Runs whichever side the player is not. Each card and strongpoint pair is scored, best first.
import { CARDS } from '../data/cards.js';
import { RULES, isHQ } from '../data/strongpoints.js';
import { pointInfo, take, keepOffer } from './state.js';
import { blocked, costOf, resolveCard } from './effects.js';
import { log } from './logger.js';
import { canBurn, burnCard, canWorks, burnWorks } from './burn.js';
import { use, secondScore } from './second.js';
import { SECONDS } from '../data/seconds.js';
import { aiMarch, aiDig, aiSap, aiCounter, aiForce, aiFeign, aiDecoy } from './retreat.js';
import { aiFire } from './guns.js';
import { aiAnnounce } from './offensive.js';
import { aiDrop, aiGamble } from './aiGamble.js';
import { vietPlan, vietScore } from './aiViet.js';
import { frenchPlan, frenchScore } from './aiFrench.js';
import { adapt } from './adapt.js';
import { takes } from './level.js';
import { aiOrder } from './yomi.js';

const SIDES = {
  F: { label: 'French', pool: 'ammo', plan: frenchPlan, score: frenchScore },
  V: { label: 'Viet Minh', pool: 'supply', plan: vietPlan, score: vietScore },
};

// The least useful card in hand is burnt if it has no use now, or if its price would buy a better one.
function aiBurn(state, side, ai, plan) {
  if (!canBurn(state, side) || !takes(state, side, 'burn')) return false;
  const have = state[ai.pool];
  state[ai.pool] = 99;
  const rated = state.hands[side].map((id, index) => {
    let score = 0, cost = CARDS[id].cost;
    state.points.forEach(p => {
      if (blocked(state, id, p)) return;
      const s = ai.score(state, id, p, plan)[0];
      if (s > score) { score = s; cost = costOf(id, p); }
    });
    return { index, score, cost };
  }).sort((a, b) => a.score - b.score);
  state[ai.pool] = have;
  const worst = rated[0];
  const buys = rated.slice(1).some(c => c.score > 4 && c.cost > have && c.cost <= have + (side === 'F' ? RULES.burnF : RULES.burnV));
  if (!worst || !(worst.score <= 2 || (buys && worst.score < 5))) return false;
  return !burnCard(state, side, worst.index);
}

// What each card in hand is worth played as printed.
function printed(state, side, ai, plan) {
  const have = state[ai.pool];
  state[ai.pool] = 99;
  const out = state.hands[side].map(id => Math.max(0, ...state.points.map(p => (blocked(state, id, p) ? 0 : ai.score(state, id, p, plan)[0]))));
  state[ai.pool] = have;
  return out;
}

// A spare card goes into earthworks where the fighting is.
function aiWorks(state, side, ai, plan) {
  if (!state.hands[side].length || !state.points.some(p => canWorks(state, side, p) && p.V.length)) return;
  const rated = printed(state, side, ai, plan);
  const worst = rated.indexOf(Math.min(...rated));
  if (rated[worst] > 4) return;
  const rank = p => (isHQ(p.id) ? 10 : 0) + p.V.length;
  const spot = state.points.filter(p => canWorks(state, side, p) && p.V.length).sort((a, b) => rank(b) - rank(a))[0];
  burnWorks(state, side, worst, spot);
}

// Draw and choose: the computer keeps the cards it rates highest now.
function aiKeep(state, ai, plan) {
  const have = state.ammo;
  state.ammo = 99;
  const rated = state.offer.map((card, i) => [Math.max(0, ...state.points.map(p => (blocked(state, card.id, p) ? 0 : ai.score(state, card.id, p, plan)[0]))) + Math.random(), i]);
  state.ammo = have;
  keepOffer(state, rated.sort((a, b) => b[0] - a[0]).map(r => r[1]));
}

export function playAI(state, side) {
  const ai = SIDES[side];
  // Below full strength, the computer lets some chances go by. Each habit is decided once a turn.
  const [marches, seconds, gambles, digs] = ['march', 'second', 'gamble', 'dig'].map(h => takes(state, side, h));
  const plan = ai.plan(state);
  state.aiPlan = plan.name;
  if (side === 'F' && state.offer?.length) aiKeep(state, ai, plan);
  log(state, `${ai.label} plan`, `AI plan: ${plan.name}, because ${plan.why}.`, plan);
  const report = state.aiReport = { side: ai.label, plan: plan.name, why: plan.why, plays: [], held: 0 };
  // With orders in play the French keep 1 Ammo back to stand to with. (The computer only gives both sides orders in test runs.)
  const reserve = state.yomi && side === 'F' ? 1 : 0;
  if (side === 'F' && state.me === 'F') aiOrder(state, 'F');
  // The Viet Minh march first, so the outer line is clear for new arrivals.
  if (side === 'V' && marches) aiMarch(state, side, plan);
  // The French strike back first, while the Ammo is there.
  if (side === 'F') {
    if (gambles) aiDrop(state);
    if (marches) aiCounter(state);
    aiFire(state);
  }
  for (let played = 0; played < 8; played++) {
    let best = null;
    const sensible = []; // everything worth doing, for when it misses the best
    // Playing a card's second ability gives up what it prints, so that is counted against it.
    const keep = printed(state, side, ai, plan);
    state.hands[side].forEach((id, index) => state.points.forEach(point => {
      const other = seconds ? secondScore(state, id, point) : 0;
      if (other) {
        // Printed cards are scored higher at the strongpoints the plan is after, so second abilities are too.
        const aim = plan.targets?.includes(point.id) ? 2 : 0;
        const value = other + aim - 0.3 * keep[index] + Math.random();
        if (value > 2) sensible.push({ total: value, id, index, point, second: true });
        if (value > 2 && (!best || value > best.total)) best = sensible.at(-1);
      }
      if (blocked(state, id, point) || (reserve && state.me !== 'F' && costOf(id, point) > state.ammo - reserve)) return;
      const [raw, why] = ai.score(state, id, point, plan);
      const score = adapt(state, side, id, point, raw);
      const massing = side === 'V' && state.effort?.point === point.id && CARDS[id].type === 'unit' ? 3 : 0;
      const total = score + massing + Math.random();
      if (total > 2) sensible.push({ total, id, index, point, why });
      if (total > 2 && (!best || total > best.total)) best = sensible.at(-1);
    }));
    if (best && sensible.length > 1 && !takes(state, side)) {
      const rest = sensible.filter(c => c.id !== best.id || c.point !== best.point || c.second !== best.second);
      if (rest.length) best = rest[Math.floor(Math.random() * rest.length)];
    }
    if (!best) {
      if (aiBurn(state, side, ai, plan)) continue;
      break;
    }
    const { id, index, point } = best;
    if (best.second) {
      use(state, side, index, point);
      report.plays.push(`${CARDS[id].name} to ${SECONDS[id].name.toLowerCase().replace(/!$/, '')} at ${pointInfo(point.id).name}`);
      continue;
    }
    const card = CARDS[id];
    const tag = take(state, side, index);
    const title = tag.title;
    state[ai.pool] -= costOf(id, point);
    state.played.push({ turn: state.turn, side, id });
    const secret = card.hidden || card.trap;
    log(state, `${ai.label} cards`,
      `${ai.label} play ${secret ? 'a face-down card' : card.name}${!secret && title ? ` (${title})` : ''} at ${pointInfo(point.id).name}${secret ? '' : ` (${best.why})`}.`,
      { card: id, plan: plan.name, score: Number(best.total.toFixed(1)), why: best.why, point: point.id, fx: 'card' });
    report.plays.push(`${secret ? 'a face-down card' : card.name} at ${pointInfo(point.id).name}${secret ? '' : ` (${best.why})`}`);
    resolveCard(state, id, point, tag);
  }
  // Whatever supply the cards leave over goes into digging.
  if (side === 'V' && digs) aiSap(state);
  if (side === 'V') aiAnnounce(state);
  if (side === 'F') {
    if (marches) aiMarch(state, side, plan);
    if (digs) aiDig(state);
    if (gambles) { aiFeign(state); aiDecoy(state); }
    aiFire(state);
  }
  // A march that matters first, otherwise a gamble at the front.
  if (marches && gambles) aiForce(state, side, plan);
  if (gambles) aiGamble(state, side);
  aiWorks(state, side, ai, plan);
  // Units freed to march by a second ability take their chance.
  if (side === 'V' && marches) aiMarch(state, side, plan);
  report.held = state.hands[side].length;
}
