// Runs whichever side the player is not. Each card and strongpoint pair is scored, best first.
import { CARDS } from '../data/cards.js';
import { pointInfo, take } from './state.js';
import { blocked, costOf, resolveCard, countering } from './effects.js';
import { log } from './logger.js';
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
      const total = score + massing + (countering(state, id, point) ? 3 : 0) + Math.random();
      if (total > 2 && (!best || total > best.total)) best = { total, id, index, point, why };
    }));
    if (!best) break;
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
