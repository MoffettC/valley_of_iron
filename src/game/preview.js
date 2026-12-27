// Plays things out on a copy of the game to show what would happen.
import { CARDS } from '../data/cards.js';
import { dryRun } from './logger.js';
import { blocked, costOf, resolveCard } from './effects.js';
import { mortar, frenchAssault, vietAssault, advanceSaps, chooseAim } from './combat.js';
import { pointInfo, other, airdropSize } from './state.js';
import { use, secondBlocked } from './second.js';
import { burnWorks, canWorks } from './burn.js';
import { SECONDS } from '../data/seconds.js';
import { RULES, TRENCH_BUFFS, STORIES, groupOf } from '../data/strongpoints.js';

const WHO = { F: 'French', V: 'Viet Minh' };
const items = (lines, cls) => `<ul class="${cls}">${lines.map(t => `<li>${t}</li>`).join('')}</ul>`;

// A copy with the enemy's face-down cards removed, so a preview cannot reveal them.
function visibleCopy(state, pointId) {
  const copy = structuredClone(state);
  const p = copy.points.find(x => x.id === pointId);
  const foe = other(state.me);
  const unknown = p[foe].some(u => u.hidden) || p.traps.some(t => CARDS[t].side === foe);
  p[foe] = p[foe].filter(u => !u.hidden);
  p.traps = p.traps.filter(t => CARDS[t].side !== foe);
  // Dice are not rolled in a preview, and the enemy's orders stay secret.
  copy.points.forEach(x => { x.night = undefined; if (foe === 'F' && x.held === copy.turn) x.held = undefined; });
  // Orders are secret until the assault goes in, so no preview counts them.
  copy.effort = null;
  return { copy, p, unknown };
}

function resolve(state, p) {
  if (state.me === 'F') { mortar(state, p); frenchAssault(state, p); }
  vietAssault(state, p);
  advanceSaps(state, p);
}

// Everything a preview compares, with a key on each unit so it can be followed.
let key = 0;
function snap(state, p) {
  [...p.F, ...p.V].forEach(u => { u.key ??= ++key; });
  return { ...structuredClone(p), ammo: state.ammo, supply: state.supply, hand: { F: state.hands.F.length, V: state.hands.V.length } };
}

function changes(a, b, me) {
  const out = [];
  const num = (label, x, y, note = '') => { if (x !== y) out.push(`${label} <b>${x} → ${y}</b>${note}`); };
  if (a.owner !== b.owner) out.push(`<b class="big">${WHO[b.owner]} take the strongpoint</b>`);
  if (b.claim && b.claim.side !== a.claim?.side) out.push(`<b class="big">${b.claim.side === 'V' ? 'No defenders left: falls next turn' : 'French retake it next turn'}</b>`);
  if (a.claim && !b.claim && a.owner === b.owner) out.push('The pending capture is <b>cancelled</b>');
  for (const side of ['F', 'V']) {
    for (const u of b[side]) {
      const old = a[side].find(x => x.key === u.key);
      if (!old) out.push(`<b>+ ${CARDS[u.id].name}</b> joins (⚔${u.atk} ♥${u.hp})`);
      else if (old.hp !== u.hp || old.maxHp !== u.maxHp) out.push(`${CARDS[u.id].name} ♥ <b>${old.hp} → ${u.hp}</b>`);
      else if (old.stun !== u.stun) out.push(`${CARDS[u.id].name} is <b>pinned</b>`);
    }
    a[side].filter(u => !b[side].some(x => x.key === u.key))
      .forEach(u => out.push(`<b class="bad">✖ ${CARDS[u.id].name}</b> (${WHO[side]}) is removed`));
  }
  num('🛡 Defences', a.def, b.def);
  const moved = TRENCH_BUFFS.filter(t => (a.hp >= t.need) !== (b.hp >= t.need))
    .map(t => `${t.name} ${b.hp >= t.need ? 'on' : 'lost'}`);
  num('French trenches', a.hp, b.hp, moved.length ? ` <b class="bad">(${moved.join(', ')})</b>` : '');
  num('Viet Minh saps', a.sap, b.sap, a.sap < RULES.sapClose && b.sap >= RULES.sapClose ? ' <b class="bad">(assault bonus starts)</b>' : '');
  if (me === 'F') num('Your Ammo', a.ammo, b.ammo); else num('Your supply', a.supply, b.supply);
  num('French cards in hand', a.hand.F, b.hand.F);
  num('Viet Minh cards in hand', a.hand.V, b.hand.V);
  return out;
}

// Effects that keep working, or wait, after the turn the card is played.
const LATER = {
  mortar: 'Fire order (1 Ammo): 1 damage to each Viet Minh unit here or next door.',
  engineer: 'Every new turn: +1 Defences here.',
  sapper: 'Every turn: saps here advance 2 steps.',
  howitzer: 'Every assault: shells the point first.',
  bty105: 'Fire order (1 Ammo): 2 damage to one Viet Minh unit here or next door.',
  quad50: 'Every assault by 2 or more infantry: 3 damage to them first.',
  spotter: 'Waits: the next enemy shelling here misses.',
  gun75: 'Every assault: 2 damage to the front French unit.',
  sniper: 'Every assault: 1 damage to the weakest French unit.',
  aa: 'While it stands: Airlift and Napalm are weaker.',
  trap: 'Waits: hits the next Viet Minh unit played here.',
  feign: 'Waits: springs on the next assault here.',
  feint: 'Waits: springs when the French next play a card here.',
  hollow: 'Waits: wastes the next assault here.',
  dummy: 'Waits: wastes the next shelling or assault here.',
  phantom: 'Waits: the strongest attacker hesitates at the next assault.',
  wave: 'The units here also assault as usual at the end of the turn.',
};

function ongoing(p, id, state) {
  const out = [];
  if (id && LATER[id]) out.push(LATER[id]);
  if (p.owner === 'F' && p.F.some(u => u.id === 'engineer') && id !== 'engineer' && p.def < RULES.maxDef) out.push('Next turn: Engineers add 1 Defence.');
  if (p.owner === 'F' && state.weather !== 'Monsoon' && state.points.find(x => x.id === 'huguette').owner === 'F' && p.hp >= 4 && p.F.some(u => u.hp < u.maxHp)) out.push('Next turn: Dugouts heal French units 1 HP.');
  if (p.claim) out.push(`Turn ${state.turn + 1}: changes hands unless an enemy unit returns.`);
  return out;
}

function section(title, list, log) {
  return `<h5>${title}</h5>` + (list.length ? items(list, 'diff') : '<div class="none">No change</div>')
    + (log.length ? `<div class="how">How:${items(log, 'how')}</div>` : '');
}

export function lanePreview(state, pointId, cardIndex = null, mode = 'play') {
  const { copy, p, unknown } = visibleCopy(state, pointId);
  const out = [`<h4>${pointInfo(pointId).name}</h4><div class="meta">${WHO[p.owner]} hold · trenches ${p.hp}/${p.maxHp} · Defences ${p.def} · saps ${p.sap}/${p.maxSap}</div>`];
  let id = null;
  // The strongpoint's history is shown here only, and not while a card is being aimed.
  if (cardIndex === null) out.push(`<div class="story">${STORIES[groupOf(pointId)]}</div>`);

  if (cardIndex !== null) {
    id = copy.hands[state.me][cardIndex];
    const reason = mode === 'second' ? secondBlocked(copy, id, p)
      : mode === 'works' ? (canWorks(copy, state.me, p) ? '' : 'No earthworks can be dug there now.') : blocked(copy, id, p);
    if (reason) return `${out[0]}<div class="stop">✖ Cannot play ${CARDS[id].name} here<br>${reason}</div>`;
    const before = snap(copy, p);
    const how = dryRun(() => {
      if (mode === 'second') return use(copy, state.me, cardIndex, p);
      if (mode === 'works') return burnWorks(copy, state.me, cardIndex, p);
      copy.hands[state.me].splice(cardIndex, 1);
      copy[state.me === 'F' ? 'ammo' : 'supply'] -= costOf(id, p);
      return resolveCard(copy, id, p);
    }).filter(t => !t.includes('→'));
    const after = snap(copy, p);
    const what = mode === 'second' ? `use ${CARDS[id].name} to ${SECONDS[id].name.toLowerCase().replace(/!$/, '')}`
      : mode === 'works' ? `burn ${CARDS[id].name} for earthworks` : `play ${CARDS[id].name}`;
    out.push(section(`① The moment you ${what}`, changes(before, after, state.me), CARDS[id].trap && mode === 'play' ? [] : how));
    // What the printed card would go on to do does not apply to the other uses.
    
  }

  const before = snap(copy, p);
  const how = dryRun(() => resolve(copy, p));
  const after = snap(copy, p);
  out.push(section(`${id ? '②' : '①'} End of this turn`, changes(before, after, state.me), how));
  const later = ongoing(p, mode === 'play' ? id : null, copy);
  if (later.length) out.push(`<h5>${id ? '③' : '②'} Later</h5>${items(later, 'diff')}`);
  const real = state.points.find(x => x.id === pointId);
  if (state.me === 'V' && real.night === state.turn) out.push('<div class="foot"><b>Night assault ordered: the figures above do not include its dice.</b></div>');
  out.push(`<div class="foot">Assumes the enemy adds nothing.${unknown ? ' <b>A face-down enemy card here could change this.</b>' : ''}</div>`);
  return out.join('');
}

// The French stock expected at the start of next turn, if the enemy adds nothing.
// Next turn's weather is not known yet, so the monsoon figure is given too.
export function ammoForecast(state) {
  const copy = structuredClone(state);
  copy.points.forEach(p => {
    p.V = p.V.filter(u => !u.hidden);
    p.night = undefined;
    // Whether a held volley comes off is not known until it is fired.
    p.held = undefined;
    p.traps = p.traps.filter(t => CARDS[t].side === 'F');
  });
  dryRun(() => {
    copy.points.forEach(p => mortar(copy, p));
    copy.points.forEach(p => frenchAssault(copy, p));
    copy.points.forEach(p => vietAssault(copy, p));
    copy.points.forEach(p => advanceSaps(copy, p));
  });
  const clamp = n => Math.max(0, Math.min(RULES.ammoCap, n));
  const after = weather => clamp(copy.ammo + airdropSize(copy, state.turn + 1, weather).total);
  const total = weather => Math.max(RULES.minAmmo, after(weather));
  const { total: drop, parts } = airdropSize(copy, state.turn + 1);
  return { now: copy.ammo, drop, parts, total: total('Clear'), monsoon: total('Monsoon'),
    night: total('Clear') - after('Clear') };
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
  if (p.claim?.turn === copy.turn) return p.claim.side === 'V' ? (before.f ? 'Garrison wiped out' : 'Left undefended') : 'Left without Viet Minh';
  const parts = [['Defences', before.d - p.def], ['trench', before.t - p.hp], ['French HP', before.f - total(p.F)], ['Viet HP', before.v - total(p.V)]]
    .filter(([, n]) => n > 0).map(([label, n]) => `−${n} ${label}`);
  const plan = p.owner === 'F' ? `${aim === 'trenches' ? 'trenches' : 'units'} attacked: ` : '';
  return plan + (parts.join(', ') || 'no losses');
}
