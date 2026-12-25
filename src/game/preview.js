// Plays things out on a copy of the game to show what would happen.
import { CARDS } from '../data/cards.js';
import { dryRun } from './logger.js';
import { blocked, costOf, resolveCard } from './effects.js';
import { mortar, frenchAssault, vietAssault, advanceSaps, chooseAim } from './combat.js';
import { pointInfo, other } from './state.js';

const summary = p => `${p.owner === 'F' ? 'French' : 'Viet Minh'} control, trenches ${p.hp}, Defences ${p.def}, saps ${p.sap}, units: ${p.F.length} French, ${p.V.length} Viet Minh`;
const list = lines => (lines.length ? lines.map(t => `• ${t}`).join('\n') : '• Nothing happens');

// A copy with the enemy's face-down cards removed, so a preview cannot reveal them.
function visibleCopy(state, pointId) {
  const copy = structuredClone(state);
  const p = copy.points.find(x => x.id === pointId);
  const foe = other(state.me);
  const unknown = p[foe].some(u => u.hidden) || p.traps.some(t => CARDS[t].side === foe);
  p[foe] = p[foe].filter(u => !u.hidden);
  p.traps = p.traps.filter(t => CARDS[t].side !== foe);
  return { copy, p, unknown };
}

function resolve(state, p) {
  if (state.me === 'F') { mortar(state, p); frenchAssault(state, p); }
  vietAssault(state, p);
  advanceSaps(state, p);
}

export function lanePreview(state, pointId, cardIndex = null) {
  const { copy, p, unknown } = visibleCopy(state, pointId);
  const out = [pointInfo(pointId).name.toUpperCase(), `Now: ${summary(p)}`];

  if (cardIndex !== null) {
    const id = copy.hands[state.me][cardIndex];
    const reason = blocked(copy, id, p);
    if (reason) return [...out, `Cannot play ${CARDS[id].name} here: ${reason}`].join('\n');
    const lines = dryRun(() => {
      copy.hands[state.me].splice(cardIndex, 1);
      copy[state.me === 'F' ? 'ammo' : 'supply'] -= costOf(id, p);
      resolveCard(copy, id, p);
    });
    out.push(`\nIF YOU PLAY ${CARDS[id].name}`, CARDS[id].trap ? `• Waits face-down. ${CARDS[id].text}` : list(lines));
  }

  const lines = dryRun(() => resolve(copy, p));
  out.push('\nEND OF TURN, if the enemy adds nothing', list(lines), `Result: ${summary(p)}`);
  if (unknown) out.push('A face-down enemy card here could change this.');
  return out.join('\n');
}

// One line for the map: what the coming fight costs each side.
export function forecast(state, pointId) {
  const { copy, p } = visibleCopy(state, pointId);
  if (!p.V.length) return '';
  const total = units => units.reduce((n, u) => n + u.hp, 0);
  const aim = state.me === 'V' ? p.aim : chooseAim(copy, p);
  const before = { f: total(p.F), v: total(p.V), t: p.hp, d: p.def, owner: p.owner };
  dryRun(() => resolve(copy, p));
  if (p.owner !== before.owner) return p.owner === 'V' ? 'Will fall' : 'Will be retaken';
  if (p.claim?.turn === copy.turn) return p.claim.side === 'V' ? 'Left undefended' : 'Left without Viet Minh';
  const parts = [['Defences', before.d - p.def], ['trench', before.t - p.hp], ['French HP', before.f - total(p.F)], ['Viet HP', before.v - total(p.V)]]
    .filter(([, n]) => n > 0).map(([label, n]) => `−${n} ${label}`);
  const plan = p.owner === 'F' ? `${aim === 'trenches' ? 'trenches' : 'units'} attacked: ` : '';
  return plan + (parts.join(', ') || 'no losses');
}
