// Runs whichever side the player is not. Each card and strongpoint pair is scored, best first.
import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { pointInfo, take } from './state.js';
import { blocked, costOf, resolveCard } from './effects.js';
import { log } from './logger.js';
import { canBurn, burnCard } from './burn.js';
import { aiMarch, aiDig, aiSap, aiCounter, aiForce } from './retreat.js';
import { aiDrop, aiGamble } from './aiGamble.js';
import { vietPlan, vietScore } from './aiViet.js';
import { frenchPlan, frenchScore } from './aiFrench.js';
import { adapt } from './adapt.js';
import { aiOrder } from './yomi.js';

const SIDES = {
  F: { label: 'French', pool: 'ammo', plan: frenchPlan, score: frenchScore },
  V: { label: 'Viet Minh', pool: 'supply', plan: vietPlan, score: vietScore },
};

// The least useful card in hand is burnt if it has no use now, or if its price would buy a better one.
function aiBurn(state, side, ai, plan) {
  if (!canBurn(state, side)) return false;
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

export function playAI(state, side) {
  const ai = SIDES[side];
  const plan = ai.plan(state);
  state.aiPlan = plan.name;
  log(state, `${ai.label} plan`, `AI plan: ${plan.name}, because ${plan.why}.`, plan);
  const report = state.aiReport = { side: ai.label, plan: plan.name, why: plan.why, plays: [], held: 0 };
  // With orders in play the French keep 1 Ammo back to stand to with. (The computer only gives both sides orders in test runs.)
  const reserve = state.yomi && side === 'F' ? 1 : 0;
  if (side === 'F' && state.me === 'F') aiOrder(state, 'F');
  // The Viet Minh march first, so the outer line is clear for new arrivals.
  if (side === 'V') aiMarch(state, side, plan);
  // The French strike back first, while the Ammo is there.
  if (side === 'F') { aiDrop(state); aiCounter(state); }
  for (let played = 0; played < 8; played++) {
    let best = null;
    state.hands[side].forEach((id, index) => state.points.forEach(point => {
      if (blocked(state, id, point) || (reserve && state.me !== 'F' && costOf(id, point) > state.ammo - reserve)) return;
      const [raw, why] = ai.score(state, id, point, plan);
      const score = adapt(state, side, id, point, raw);
      const massing = side === 'V' && state.effort?.point === point.id && CARDS[id].type === 'unit' ? 3 : 0;
      const total = score + massing + Math.random();
      if (total > 2 && (!best || total > best.total)) best = { total, id, index, point, why };
    }));
    if (!best) {
      if (aiBurn(state, side, ai, plan)) continue;
      break;
    }
    const { id, index, point } = best;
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
  if (side === 'V') aiSap(state);
  if (side === 'F') {
    aiMarch(state, side, plan);
    aiDig(state);
  }
  // A march that matters first, otherwise a gamble at the front.
  aiForce(state, side, plan);
  aiGamble(state, side);
  report.held = state.hands[side].length;
}
