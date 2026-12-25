import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { draw, pointInfo, airdropSize, upkeep, addAmmo, vietSupply, vietDraw, other, rollWeather, isOpen, take } from './state.js';
import { frenchAssault, vietAssault, advanceSaps, mortar } from './combat.js';
import { blocked, costOf, resolveCard } from './effects.js';
import { playAI } from './ai.js';
import { log, save, setStage } from './logger.js';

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

function checkWinner(state) {
  if (state.over) return;
  const taken = state.points.filter(p => p.owner === 'V');
  const broken = taken.some(p => p.id === 'claudine') && taken.length > RULES.othersWithClaudine;
  if (broken) state.over = 'Viet Minh';
  else if (state.turn > RULES.turns) state.over = 'French';
  if (state.over) log(state, 'Result', `${state.over} win.`);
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

// The air drop arrives, then the men in the line are fed. Too many of them and the stocks run out.
function supplyFrench(state) {
  const drop = airdropSize(state, state.turn, state.weather);
  addAmmo(state, drop.total);
  const need = upkeep(state);
  state.short = need > state.ammo;
  addAmmo(state, -need);
  const night = Math.max(0, RULES.minAmmo - state.ammo);
  addAmmo(state, night);
  log(state, 'Supply', `Air drop: +${drop.total} Ammo (${drop.parts.map(([l, n]) => `${l} ${n > 0 ? '+' : ''}${n}`).join(', ')}).`
    + (need ? ` Rations for units beyond the first ${RULES.freeUnits}: -${need}.` : '')
    + (night ? ` A night drop gets through: +${night}.` : '')
    + (state.short ? ' Rations could not be met: French units fight with 1 less attack this turn.' : '')
    + ` Stock ${state.ammo}/${RULES.ammoCap}.`, { fx: 'drop' });
}

// The French act first each turn, the Viet Minh second.
function frenchPhase(state) {
  setStage('ffire');
  state.points.forEach(p => mortar(state, p));
  state.points.forEach(p => frenchAssault(state, p));
}

// Spare units on an undefended captured point move up to the next French one.
function regroup(state) {
  for (const p of state.points.filter(x => x.owner === 'V' && !x.F.length)) {
    while (p.V.length > 1) {
      const to = state.points.filter(x => x.owner === 'F' && isOpen(state, x.id) && x.V.length < 3).sort((a, b) => a.V.length - b.V.length)[0];
      if (!to) break;
      const unit = p.V.pop();
      to.V.push(unit);
      log(state, 'Viet Minh advance', `${unit.hidden ? 'A face-down unit' : CARDS[unit.id].name} moves from ${pointInfo(p.id).name} up to ${pointInfo(to.id).name}.`, { point: to.id, fx: 'march' });
    }
  }
}

function vietPhase(state) {
  setStage('assault');
  state.points.forEach(p => vietAssault(state, p));
  setStage('saps');
  state.points.forEach(p => advanceSaps(state, p));
  regroup(state);
  explain(state);
  checkWinner(state);
  if (state.over) return;
  state.turn += 1;
  if (state.turn > RULES.turns) return checkWinner(state);
  setStage('start');
  state.supply = vietSupply(state.turn);
  state.weather = rollWeather();
  supplyFrench(state);
  draw(state, 'F', 1);
  const extra = RULES.frenchHand - state.hands.F.length;
  if (extra > 0) {
    draw(state, 'F', extra);
    log(state, 'Supply', `Reinforcement drop: the French are running low, and draw ${extra} more card${extra > 1 ? 's' : ''}.`, { fx: 'drop' });
  }
  draw(state, 'V', vietDraw(state.turn));
  state.points.forEach(p => {
    if (p.owner !== 'F' || p.def >= RULES.maxDef || !p.F.some(u => u.id === 'engineer')) return;
    p.def += 1;
    log(state, 'New turn', `Combat Engineers repair 1 Defence at ${pointInfo(p.id).name} (${p.def} now).`, { point: p.id, fx: 'heal' });
  });
  state.points.forEach(p => {
    if (p.owner !== 'F' || p.hp < 4 || !p.F.some(u => u.hp < u.maxHp)) return;
    p.F.forEach(u => { u.hp = Math.min(u.maxHp, u.hp + 1); });
    log(state, 'New turn', `Dugouts at ${pointInfo(p.id).name}: French units recover 1 HP.`, { point: p.id, fx: 'heal' });
  });
  log(state, 'New turn', `Turn ${state.turn}. Weather: ${state.weather}. French hand ${state.hands.F.length}. Viet Minh supply ${state.supply} and draw ${vietDraw(state.turn)}.`);
}

function enemyOpening(state) {
  setStage('enemy');
  playAI(state, other(state.me));
  frenchPhase(state);
}

// Run once when a game starts: the French AI deploys before a Viet Minh player moves.
export function openGame(state) {
  if (state.me === 'V') enemyOpening(state);
}

// What each side left unspent and where the men stood, for the historian at the end.
function record(state) {
  (state.ledger ||= []).push({ turn: state.turn, ammo: state.ammo, supply: state.supply, weather: state.weather,
    points: state.points.map(p => ({ id: p.id, owner: p.owner, F: p.F.length, V: p.V.length, def: p.def, hp: p.hp })) });
}

export async function endTurn(state) {
  if (state.over) return;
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
