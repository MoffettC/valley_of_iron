import { CARDS } from '../data/cards.js';
import { RULES, isHQ, DROP_ZONES, behind, groupOf } from '../data/strongpoints.js';
import { serve, makeUnit, draw, pointInfo, airdropSize, addAmmo, vietSupply, vietDraw, other, rollWeather, take, shortLines, airstripLost, grade, offerCards, keepOffer, holds } from './state.js';
import { score, bank, claudineFallen } from './score.js';
import { airDrop, raiseGuns } from './effects.js';
import { frenchAssault, vietAssault, advanceSaps, mortar } from './combat.js';
import { blocked, costOf, resolveCard, firstContact } from './effects.js';
import { playAI } from './ai.js';
import { log, save, setStage } from './logger.js';
import { declareEffort, nameEffort, closeOrders } from './yomi.js';

const LABEL = { F: 'French', V: 'Viet Minh' };

// The player's own card.
export function playCard(state, index, point) {
  const side = state.me;
  const id = state.hands[side][index];
  if (state.over) return 'The game is over.';
  const reason = blocked(state, id, point);
  if (reason) return reason;
  const cost = costOf(id, point);
  setStage('yours');
  const tag = take(state, side, index);
  const title = tag.title;
  state[side === 'F' ? 'ammo' : 'supply'] -= cost;
  state.played.push({ turn: state.turn, side, id });
  log(state, `${LABEL[side]} cards`, `${LABEL[side]} play ${CARDS[id].name}${title ? ` (${title})` : ''} at ${pointInfo(point.id).name} (cost ${cost}).`, { card: id, point: point.id, fx: 'card' });
  resolveCard(state, id, point, tag);
  return '';
}

export function moveToFront(state, point, index) {
  setStage('yours');
  const [unit] = point[state.me].splice(index, 1);
  point[state.me].unshift(unit);
  log(state, `${LABEL[state.me]} orders`, `${unit.hidden ? 'A face-down card' : CARDS[unit.id].name} moves to the front at ${pointInfo(point.id).name}.`, { point: point.id, fx: 'march' });
}

// The Viet Minh win the moment every Claudine position is theirs. Otherwise the score decides when time runs out.
function checkWinner(state) {
  if (state.over) return;
  if (claudineFallen(state)) state.over = 'Viet Minh';
  else if (state.turn > RULES.turns) {
    const s = score(state);
    state.final = { F: s.F, V: s.V };
    state.over = s.V > s.F ? 'Viet Minh' : 'French';
  }
  if (state.over) log(state, 'Result', `${state.over} win${state.final ? ` on points, ${state.final.F} to ${state.final.V}` : ': Claudine has fallen'}. ${grade(state)} victory.`, { final: state.final || null });
}

// Why the computer played as it did, written once the turn has played out.
function explain(state) {
  const r = state.aiReport;
  if (!r) return;
  const played = r.plays.length ? `It played ${r.plays.join('; ')}.` : 'It played no cards: nothing was affordable or worth it.';
  const held = state.points.filter(p => p.owner === 'V').map(p => pointInfo(p.id).name).join(', ') || 'none';
  log(state, 'Enemy reasoning', `${r.side} plan was ${r.plan} because ${r.why}. ${played} Cards kept back: ${r.held}. Strongpoints held by the Viet Minh after the turn: ${held}.`, r);
  state.aiReport = null;
}

// The air drop arrives.
function supplyFrench(state) {
  const drop = airdropSize(state, state.turn, state.weather);
  airDrop(state, drop.total);
  const night = Math.max(0, RULES.minAmmo - state.ammo);
  addAmmo(state, night);
  log(state, 'Supply', `Air drop: +${drop.total} Ammo (${drop.parts.map(([l, n]) => `${l} ${n > 0 ? '+' : ''}${n}`).join(', ')}).`
    + (night ? ` A night drop gets through: +${night}.` : '')
    + ` Stock ${state.ammo}/${RULES.ammoCap}.`, { fx: 'drop' });
}

// The French act first each turn, the Viet Minh second.
function frenchPhase(state) {
  setStage('ffire');
  firstContact(state);
  state.points.forEach(p => frenchAssault(state, p));
}

function vietPhase(state) {
  setStage('assault');
  firstContact(state);
  state.points.forEach(p => vietAssault(state, p, true));
  closeOrders(state);
  setStage('saps');
  state.points.forEach(p => advanceSaps(state, p));
  firstContact(state);
  explain(state);
  checkWinner(state);
  if (state.over) return;
  const banked = bank(state);
  if (banked) log(state, 'Supply', `The French hold ${banked} drop zone${banked > 1 ? 's' : ''}: +${banked} victory point${banked > 1 ? 's' : ''} (${state.vpBank} banked).`, { fx: 'drop' });
  state.turn += 1;
  if (state.turn > RULES.turns) return checkWinner(state);
  setStage('start');
  state.supply = vietSupply(state.turn);
  state.weather = rollWeather();
  supplyFrench(state);
  // Viet Minh guns come forward through the battle; from level 4 they give a free Artillery Barrage each turn.
  if (state.turn >= RULES.gunsFrom && (state.turn - RULES.gunsFrom) % RULES.gunsEvery === 0) raiseGuns(state, 'More guns dragged into the hills');
  if ((state.guns || 0) >= 4 && state.hands.V.length < 10) {
    state.hands.V.push('barrage');
    state.names.V.push({ title: 'Massed guns', quote: '' });
  }
  // Trench network: a full sap track runs on toward the next position of the same strongpoint.
  state.points.forEach(p => {
    if (p.owner !== 'F' || p.sap < p.maxSap) return;
    state.points.filter(x => x.owner === 'F' && !x.sap && behind(p.id, x.id) && groupOf(x.id) === groupOf(p.id)).forEach(x => {
      x.sap = 1;
      log(state, 'Sapping', `The trench net runs on from ${pointInfo(p.id).name}: saps at ${pointInfo(x.id).name} start at 1.`, { point: x.id, fx: 'dig' });
    });
  });
  // Draw and choose: the French player picks on screen; the computer picks as it plays.
  offerCards(state);
  const extra = RULES.frenchHand + (shortLines(state) ? RULES.shortHand : 0) - (!RULES.burnRefill && state.burned?.F === state.turn - 1 ? 1 : 0) - state.hands.F.length - RULES.keep;
  if (extra > 0) {
    draw(state, 'F', extra);
    log(state, 'Supply', `Reinforcement drop: the French are running low, and draw ${extra} more card${extra > 1 ? 's' : ''}.`, { fx: 'drop' });
  }
  const fell = state.points.filter(p => p.owner === 'V' && p.since === state.turn - 1).length;
  if (fell && RULES.lossDraw) {
    draw(state, 'F', fell * RULES.lossDraw);
    log(state, 'Supply', `A strongpoint has fallen: the French draw ${fell * RULES.lossDraw} more card${fell * RULES.lossDraw > 1 ? 's' : ''}.`, { fx: 'drop' });
  }
  draw(state, 'V', vietDraw(state.turn));
  state.points.forEach(p => {
    if (p.owner !== 'F' || p.def >= RULES.maxDef || !p.F.some(u => u.id === 'engineer')) return;
    p.def += 1;
    log(state, 'New turn', `Combat Engineers repair 1 Defence at ${pointInfo(p.id).name} (${p.def} now).`, { point: p.id, fx: 'heal' });
  });
  state.points.forEach(p => {
    if (airstripLost(state) || state.weather === 'Monsoon') return;
    if (p.owner !== 'F' || p.hp < 4 || !p.F.some(u => u.hp < u.maxHp)) return;
    p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 1); });
    log(state, 'New turn', `Dugouts at ${pointInfo(p.id).name}: French units recover 1 HP.`, { point: p.id, fx: 'heal' });
  });
  // Rest: French units at a position with no enemy on it heal; the Claudine hospital heals more.
  // At the drop zones supplies land on the garrison itself, so it heals even under attack.
  state.points.forEach(p => {
    // Harassing fire: with Viet Minh infantry dug in close, nobody rests.
    const zone = DROP_ZONES.includes(p.id) && RULES.zoneHeal && !p.sap;
    if (p.owner !== 'F' || (p.V.length && !zone) || !p.F.some(u => u.hp < u.maxHp && !u.hidden)) return;
    const n = (p.V.length ? RULES.zoneHeal : RULES.restHeal) + (isHQ(p.id) && holds(state, 'claudine') ? RULES.hospital : 0);
    p.F.forEach(u => { if (!u.hidden) u.hp = Math.min(u.maxHp, u.hp + n); });
    log(state, 'New turn', `${isHQ(p.id) ? 'The hospital at' : p.V.length ? 'Supplies dropped on' : 'Resting at'} ${pointInfo(p.id).name}: French units recover ${n} HP.`, { point: p.id, fx: 'heal' });
  });
  log(state, 'New turn', `Turn ${state.turn}. Weather: ${state.weather}. French hand ${state.hands.F.length}. Viet Minh supply ${state.supply} and draw ${vietDraw(state.turn)}.`);
  if (state.me === 'F') declareEffort(state);
}

function enemyOpening(state) {
  setStage('enemy');
  playAI(state, other(state.me));
  frenchPhase(state);
}

// 13 March: the battle opens with the guns on Béatrice and the assault troops already in their saps.
// This gives the first turn a real fight to read, instead of two empty lines facing each other.
function opening(state) {
  if (!RULES.opening) return;
  const p = state.points.find(x => x.id === 'beatrice');
  const place = (side, id, title) => {
    const unit = makeUnit(id, { title });
    unit.entered = 0;
    serve(state, p, unit);
    p[side].push(unit);
  };
  place('F', 'legion', 'III/13 DBLE');
  place('V', 'regional', '141st Regiment');
  place('V', 'bodoi', '209th Regiment');
  p.sap = Math.max(p.sap, 1);
  p.def = Math.max(0, p.def - 1);
  log(state, 'Opening barrage', '13 March, 17:00. The first shells fall on Béatrice and wreck 1 Defence. The 312th Division is already in its saps, and the III/13 DBLE is waiting.', { point: p.id, fx: 'shell' });
}

// Run once when a game starts: the French AI deploys before a Viet Minh player moves.
export function openGame(state) {
  opening(state);
  if (state.me === 'V') {
    enemyOpening(state);
    if (state.yomi && RULES.opening) nameEffort(state, 'beatrice');
  } else declareEffort(state);
}

// What each side left unspent and where the men stood, for the historian at the end.
function record(state) {
  state.points.forEach(p => [...p.F, ...p.V].forEach(u => serve(state, p, u)));
  (state.ledger ||= []).push({ turn: state.turn, ammo: state.ammo, supply: state.supply, weather: state.weather,
    points: state.points.map(p => ({ id: p.id, owner: p.owner, F: p.F.length, V: p.V.length, def: p.def, hp: p.hp })) });
}

export async function endTurn(state) {
  if (state.over) return;
  // Cards offered and not yet chosen: the first ones are kept.
  if (state.me === 'F' && state.offer?.length) keepOffer(state, [0, 1, 2].slice(0, RULES.keep));
  record(state);
  if (state.me === 'F') {
    frenchPhase(state);
    setStage('enemy');
    playAI(state, 'V');
    vietPhase(state);
  } else {
    vietPhase(state);
    if (!state.over) enemyOpening(state);
  }
  await save(state);
}
