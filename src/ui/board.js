// The map: one card per position. Viet Minh units on top, the position in the middle, French units below.
import { POINTS, GROUP_NAMES, POSITIONS, STORIES, CUT_OFF, groupOf } from '../data/strongpoints.js';
import { camps } from './camps.js';
import { POINT_STORIES } from '../data/history.js';
import { UNITS, FRONTS, RULES, TURNS, SIEGE, ORDERS, FRONT_LINKS } from '../data/rules.js';
import { CARDS } from '../data/cards.js';
import * as E from '../game/engine.js';
import { entries } from '../game/logger.js';
import { links } from './links.js';
import { show } from './view.js';
import { actions } from './actions.js';
import { ordersWindow } from './orders.js';
import { hills } from './hills.js';
import { terrain } from './terrain.js';
import { effects } from './fx.js';
import { scars } from './scars.js';
import { setTrenches } from './follow.js';
import { spotlight, clearSpotlight } from './spotlight.js';
import { badged } from './art.js';
import { unitText, cardView, showTip, hideTip } from './tooltip.js';

// `fresh`: the segment just dug this turn, marked so the player sees the dig took (owner, 2026-12-29 23:15).
const segments = (n, on, side, fresh = -1) => Array.from({ length: n }, (_, i) => `<i class="${i < on ? `on ${side}` : ''}${i === fresh ? ' fresh' : ''}"></i>`).join('');
const info = id => POINTS.find(p => p.id === id);

function unit(app, u, side, index, p, live) {
  const t = UNITS[u.type], me = app.state.me;
  const cut = side === 'V' && live && E.stranded(app.state, p);
  const mine = live && side === me && u.moved !== app.state.turn && !cut;
  const moving = app.moving && app.moving.id === p.id && app.moving.index === index && app.moving.side === side;
  return `<div class="u ${side}${moving ? ' acting' : ''}" data-unit="${side}" data-index="${index}">${badged(t.art, side, { atk: t.str, hp: `${u.hp}/${t.hp}` }, undefined, ['♟', 'Unit'], t.name)}`
    + `<b>${t.name}</b>${u.moved === app.state.turn ? '<br><small>moved this turn</small>' : ''}`
    + (index === 0 && p.F.length + p.V.length > 0 ? ' <b>▸ FRONT</b>' : '')
    + (side === 'V' && p.owner === 'V' && live && p.id !== E.camp(app.state, p.front).id ? '<br><small>⛨ rear guard</small>' : '')
    + (cut ? `<br><small>⛓ cut off: −${RULES.strand} HP a turn</small>` : '')
    + (mine ? `<button data-move class="move">${moving ? '✕ Cancel' : '⇄ Move'}</button>` : '')
    + '</div>';
}

// A French dummy garrison as the Viet Minh see it: just another unit of Colonial infantry.
function dummyUnit() {
  const t = UNITS.colonial;
  return `<div class="u F">${badged(t.art, 'F', { atk: t.str, hp: `${t.hp}/${t.hp}` }, undefined, ['♟', 'Unit'], t.name)}<b>${t.name}</b></div>`;
}

// Which line a position is on, and whether it can be attacked yet.
function role(s, p) {
  const f = p.front, line = FRONTS[f].line;
  const kind = { outer: 'Outer line', inner: 'Inner line', hq: 'Command post', cut: 'Cut off' }[line];
  const title = `${kind} · ${info(p.id).km}`;
  if (p.owner === 'V') return `${title} · <b class="tag taken">⚑ Viet Minh</b>`;
  const t = E.target(s, f);
  // The Viet Minh player gets the reason in the "no new units" marker instead (noUnits).
  if (s.me === 'V' && noUnits(s, p)) return title;
  if (t !== p && E.reach(s, f).includes(p)) return `${title} · <b class="tag shut">⚠ Second road: the attack can swing here</b>`;
  if (t !== p) return `${title} · <b class="tag shut">⏳ Behind ${E.name(t.id)}: attacked once it falls</b>`;
  if (E.active(s, f)) return `${title} · <b class="tag open">⚔ Front line: open to assault</b>`;
  const needs = line === 'inner' ? 'a neighbouring outer strongpoint loses a position' : 'Huguette 1, Dominique 3 or Éliane 4 falls';
  return `${title} · <b class="tag shut">🔒 Closed until ${needs}</b>`;
}

// Viet Minh side: why new units (bought or from a card) cannot go to this position, '' if they can.
function noUnits(s, p) {
  const f = p.front, t = E.target(s, f);
  if (p.owner !== 'F' || !t) return '';
  if (!E.active(s, f)) {
    if (FRONTS[f].line === 'hq') return 'take Huguette 1, Dominique 3 or Éliane 4 first';
    const next = [...new Set(FRONT_LINKS[f].filter(n => n !== 'claudine').map(n => FRONTS[n].name))];
    return `take a position on ${next.length > 1 ? `${next.slice(0, -1).join(', ')} or ${next.at(-1)}` : next[0]} first`;
  }
  if (t !== p) return E.reach(s, f).includes(p) ? `the attack is on ${E.name(t.id)}. Click to switch it here` : `${E.name(t.id)} must fall first`;
  if (!E.canArrive(s, f)) return 'none come down from the hills here: march in from next door';
  return '';
}

// What is committed here this turn, as far as this player can see it.
function commitMarks(s, p, live) {
  if (!live) return '';
  const f = p.front, t = E.target(s, f);
  if (t !== p) return '';
  const c = s.commit, me = s.me, out = [];
  if (E.stranded(s, p)) return `<div class="commit-mark V dim">⛓ <b>Cut off:</b> these Viet Minh lose ${RULES.strand} health a turn and cannot move or attack</div>`;
  if (E.splitPos(s, f) === p) return `<div class="commit-mark V">⚔ <b>Second attack:</b> goes in with this front's ${me === 'V' ? 'real ' : ''}Assault card, but gets none of its value</div>`;
  if (c.effort === f) out.push(`<div class="effort-mark">⚑ Main assault${c.order[me] ? `: your order is ${ORDERS[me][c.order[me]].name}` : ': choose your order'}</div>`);
  if (me === 'V') {
    if (c.assault[f] !== undefined) out.push(c.assault[f] === 0 ? '<div class="commit-mark V feint">🎭 <b>FEINT</b> (card 0): no fight. Saps Works −1 unless a Reserve card catches it</div>' : `<div class="commit-mark V real">⚔ <b>REAL ASSAULT</b>: card ${c.assault[f]}</div>`);
    if (s.mods.dummy.includes(f)) out.push('<div class="commit-mark V dim">🎭 Dummy positions: the French see an Assault card here</div>');
  } else {
    if (E.marked(s).includes(f)) out.push('<div class="commit-mark V">🂠 Viet Minh Assault card, face down</div>');
    if (E.fakeOn(s, p.id)) out.push(E.fakeOn(s, p.id).mine ? `<div class="commit-mark F dim">💥 Minefield${E.fakeOn(s, p.id).from + (RULES.mineDelay ?? 0) > s.turn ? ' (armed next turn)' : ''}: the Viet Minh see one more unit here. <b>Your units cannot march in</b> until it goes off</div>` : `<div class="commit-mark F dim">🎭 Dummy garrison: the Viet Minh see one more unit here${E.fakeOn(s, p.id).until > s.turn ? ' next turn' : ''}</div>`);
    if (c.reserve[f] !== undefined) out.push(`<div class="commit-mark F">🛡 Your Reserve card: <b>${c.reserve[f] === 'mobile' ? `Mobile reserve (${E.mobileUnit(s) ? UNITS[E.mobileUnit(s).u.type].name : 'nobody left'})` : c.reserve[f]}</b></div>`);
  }
  // Mountain guns in place can hit any position a front is attacking (owner, 2027-01-01 16:04: say so on the map).
  if (E.gunsIn(s) && (me === 'V' ? E.underAttack(s, p.id) : E.marked(s).includes(f) || E.underAttack(s, p.id))) out.push(`<div class="commit-mark V dim">💥 Mountain guns ${E.gunsIn(s).fired === s.turn ? 'have fired this turn' : 'can hit here'}</div>`);
  const extra = [];
  if (s.mods.atk[f]) extra.push(`Attack +${s.mods.atk[f]}`);
  if (s.mods.def[f]) extra.push(`Defence +${s.mods.def[f]}`);
  if (s.mods.give?.[f] && me === 'F') extra.push('garrison will give ground');

  if (extra.length) out.push(`<div class="spotted">${extra.join(' · ')} this turn</div>`);
  return out.join('');
}

// Where the unit being marched can go, picked out on the map.
function reachable(app, p) {
  const s = app.state, m = app.moving;
  if (!m || app.replay !== null) return null;
  if (m.side === 'F') {
    if (E.canMoveF(s, m.id, m.index, p.id)) return null;
    const cost = E.marchCost(s, m.id, p.id);
    const price = cost ? `${cost} Ammo` : 'free';
    if (E.canMarch(s, m.id, m.index, p.id)) return `⚔ Attack the rear guard: ${price}, fought in the Combat step`;
    if (p.owner === 'V') return E.behindAttack(s, p.id) ? `⚑ Retake it and cut off the attack: ${price}` : `⚑ Retake it here: ${price}`;
    return E.fallBack(s, m.id, p.id) ? `↩ Fall back here: ${price}` : `⇄ March here: ${price}`;
  }
  const a = E.point(s, m.id), f = a.front;
  if (p.id === a.id || E.canMoveV(s, m.id, m.index, p.id)) return null;
  if (p.front === f && p.owner === 'F' && a.id === E.camp(s, f).id) return '⚔ Split the attack: send this unit here too, free';
  if (p.front === f) return a.id === E.camp(s, f).id ? '⛨ Stay here as a rear guard: free' : `↩ Rejoin the attack on ${E.name(p.id)}: free`;
  if (E.target(s, p.front)?.id !== p.id) return null;
  return `⇄ March to ${FRONTS[p.front].name}: ${RULES.marchV} supply`;
}

function lane(app, p, live) {
  const s = app.state, me = s.me, held = p.owner === 'F';
  const card = live && app.selected !== null ? s.hands[me][app.selected] : null;
  const c = card && CARDS[card];
  const playable = c && c.target && !E.canPlay(s, me, card, p.id) && (c.target !== 'front' || E.target(s, p.front) === p);
  const focused = app.focus() === p.id;
  const march = live ? reachable(app, p) : null;
  const t = live ? E.target(s, p.front) : null;
  const threatened = live && (t === p || E.splitPos(s, p.front) === p) && E.active(s, p.front);
  const node = { className: `lane ${held ? (threatened ? 'threat' : 'closed') : 'fall'} ${playable || march ? 'ok' : ''} ${focused ? 'hit' : ''} ${app.picked === p.id && live ? 'picked' : ''}` };
  const g = groupOf(p.id), split = POINTS.filter(x => x.group === g).length > 1;
  const dug = live && held && !!s.mods.dug?.[p.id];
  node.html = `
    <div class="top"><div class="slots">${p.V.map((u, i) => unit(app, u, 'V', i, p, live)).reverse().join('')}</div></div>
    <div class="mid">
      ${commitMarks(s, p, live)}
      <img class="pointart" src="src/art/point_${g}.webp" alt="" loading="eager">
      <h2>${EMBLEM[g]}${info(p.id).name} <small class="posn" title="Numbered positions">${split ? `part of ${GROUP_NAMES[g]}` : POSITIONS[g]}</small></h2>
      <div class="role">${live ? role(s, p) : ''}</div>
      <div class="trench${dug ? ' dug' : ''}" data-works>
        <small class="bar-label">Works ${p.works}/${RULES.worksMax}${dug ? ' · <b class="dug-tag">⛏ Dug in this turn</b>' : ''}${live && s.mods.pend?.[p.id] ? ' · <b class="dug-tag">⚠ Sap coming: −1</b>' : ''} · ⓘ</small>
        <div class="tr defences">${segments(RULES.worksMax, p.works, held ? 'D' : 'V', dug ? p.works - 1 : -1)}</div>
      </div>
      ${live && me === 'V' && noUnits(s, p) ? `<div class="nounits">⛔ No new units: ${noUnits(s, p)}</div>` : ''}
      ${march ? `<div class="march-here">${march}</div>` : ''}
      ${CUT_OFF.includes(p.id) ? `<div class="perk special">${held ? '⚠ Cut off: nobody marches in or out, no Reserve card reaches it, and once lost it can never be retaken.' : '✖ Lost for good: cut off, it cannot be retaken.'}</div>` : ''}
      ${p.id === 'claudine' ? '<div class="perk special">⚑ The command post: if both Claudine positions fall, the Viet Minh win at once.</div>' : ''}
    </div>
    <div class="bot"><div class="slots">${p.F.map((u, i) => unit(app, u, 'F', i, p, live)).join('')}${live && s.me === 'V' && E.fakeOn(s, p.id) ? dummyUnit() : ''}</div></div>`;
  node.onclick = e => {
    const move = e.target.closest('[data-move]');
    if (move) { const tile = move.closest('[data-unit]'); return app.pickUp(p.id, tile.dataset.unit, Number(tile.dataset.index)); }
    app.clickPoint(p.id);
  };
  node.onmouseover = e => {
    const tile = e.target.closest('[data-unit]');
    if (tile) return showTip(unitText(p[tile.dataset.unit][Number(tile.dataset.index)]), e);
    if (card) return showTip(cardView(card), e);
    if (e.target.closest('[data-works]')) return showTip(worksText(s, p), e);
    showTip(`<h4>${info(p.id).name}</h4>${live ? `<div class="meta">${pointNote(s, p)}</div>` : ''}<div class="story">${POINT_STORIES[p.id] || STORIES[g]}</div>`, e);
  };
  node.onmouseleave = hideTip;
  return node;
}

function pointNote(s, p) {
  const f = p.front, units = E.vUnits(s, f);
  if (p.owner === 'V') return 'Held by the Viet Minh.';
  const t = E.target(s, f);
  if (t !== p && !E.reach(s, f).includes(p)) return `Behind ${E.name(t.id)}: it can only be attacked once that falls.`;
  return `Defence before cards: units ${E.strength(p.F)} + Works ${p.works} = ${E.strength(p.F) + p.works}. Viet Minh Attack at this front: ${E.strength(units)} (${units.length} units).`;
}
function worksText(s, p) {
  return `<h4>Works ${p.works}/${RULES.worksMax} at ${info(p.id).name}</h4><ul>`
    + '<li>Trenches, wire and dugouts in one number. It is added to the French Defence in every fight here.</li>'
    + `<li><b>Up:</b> Dig in (+${RULES.digGain}; one unit there does not fire that turn; once a turn per position: ${RULES.digCost} Ammo facing an Assault card this turn, ${RULES.digCostQuiet ?? RULES.digCost} elsewhere), Barbed wire, Bearcat strafing.</li>`
    + `<li><b>Down:</b> each sap step −1 (taken at the fight; ${RULES.sapCost} supply, +${RULES.sapStep} for each further one that turn, or free each turn with a Sapper company there), Artillery barrage, Mountain guns, Zig-zag trenches, and a Bombard that beats Stand to.</li>`
    + '<li><b>At 0:</b> the French here get no defensive fire until they dig in again.</li></ul>';
}

let board, currentApp;
function paint(el, { className, html, onclick, onmouseover, onmouseleave }) {
  el.querySelectorAll(':scope > .fx').forEach(n => n.remove());
  if (el.drawn !== html) el.innerHTML = el.drawn = html;
  // Only what changed is written (2026-12-29 22:18): an unchanged class is left alone.
  if (el.className !== className) el.className = className;
  Object.assign(el, { onclick, onmouseover, onmouseleave });
}

const emblem = d => `<svg class="emblem" viewBox="0 0 32 24" aria-hidden="true"><path d="${d}"/></svg>`;
const HILL = 'M1 22L11 6l6 9 4-6 10 13z';
const EMBLEM = Object.fromEntries(Object.entries({
  gabrielle: 'M3 22V9h4V5h4v4h3V5h4v4h3V5h4v4h4v13h-10v-6h-6v6z',
  annemarie: 'M2 11L16 2l14 9h-4v5H6v-5zM8 16h3v7H8zM21 16h3v7h-3z',
  beatrice: HILL,
  huguette: 'M15 1h3l1 8 12 5v3l-12-3-1 6 4 3v1l-6-2-6 2v-1l4-3-1-6-12 3v-3l12-5z',
  dominique: HILL,
  claudine: 'M6 1h3v22H6zM9 2h19l-5 6 5 6H9z',
  eliane: 'M1 22l9-12 4 4 2-9 3 9 4-4 8 12z',
  isabelle: 'M3 9l20-6 2 4-15 8zM13 13a6 6 0 1 0 .1 0zM15 17h14v3H15z',
}).map(([id, d]) => [id, emblem(d)]));

function hurry(speed) {
  for (const a of document.getAnimations()) if (a.effect?.target?.closest?.('.fx, .fx-drop, .spotlight, .spot-link, .lane.hit')) a.playbackRate = speed;
}

// How far each Viet Minh approach trench has been dug (follow.js draws them; 2026-12-29 21:27). The outer siege lines are
// there from the start (decor.js). A trench reaches a position once it is the one under threat on its front: a little
// way while the front is open, about half way once Viet Minh units are at its wire, then further with every point of
// Works sapped or shelled away and as the weeks go by. A fallen position keeps its trench, dug all the way.
function trenchProgress(points, s) {
  const at = Object.fromEntries(points.map(p => [p.id, p]));
  const start = p => (FRONTS.claudine.pos.includes(p.id) ? RULES.worksClaudine
    : POINTS.find(q => q.id === p.id).line === 'outer' && p.id !== 'isabelle' && p.id !== 'isabelle5' && RULES.outpostWorks !== undefined ? RULES.outpostWorks : RULES.worksStart);
  const out = {}, fallen = points.filter(p => p.owner === 'V').map(p => p.id);
  for (const [f, front] of Object.entries(FRONTS)) {
    const list = front.pos.map(id => at[id]).filter(Boolean);
    const target = list.find(p => p.owner === 'F');
    const lostHere = list.some(p => p.owner === 'V');
    for (const p of list) {
      if (p.owner === 'V') { out[p.id] = 1; continue; }
      if (p !== target) { out[p.id] = 0; continue; }
      if (p.V?.length) out[p.id] = Math.min(1, 0.45 + 0.15 * Math.max(0, start(p) - p.works) + 0.04 * (s.turn || 0) + 0.03 * (s.siege || 0));
      else out[p.id] = lostHere || front.line === 'outer' || front.line === 'cut' ? 0.2 : 0;
    }
  }
  return { progress: out, fallen };
}

export function renderBoard(app) {
  const live = app.replay === null;
  const points = app.view();
  if (!board?.isConnected) {
    board = Object.assign(document.createElement('div'), { innerHTML: terrain() });
    board.append(...POINTS.map(i => { const el = document.createElement('div'); el.dataset.point = i.id; return el; }));
    // A click on open ground (not a position, not a button) puts down whatever is picked: card, marching unit, position.
    // A drag to pan the map is not a click (view.js swallows it).
    board.addEventListener('click', e => {
      if (e.target.closest('.lane, .camp, button, a, input, select, label') || board.closest('.editing')) return;
      currentApp?.deselect();
    });
  }
  currentApp = app;
  const map = board, s = app.state;
  // Its classes are only added to (2026-12-29 22:18): setting the whole class each refresh also dropped 'baked', so the
  // hidden SVG ground was drawn again under the ground picture after every click.
  map.classList.add('map', 'clear');
  map.querySelectorAll('.fx-drop').forEach(n => n.remove());
  POINTS.forEach(i => paint(map.querySelector(`:scope > [data-point="${i.id}"]`), lane(app, points.find(p => p.id === i.id), live)));
  setTrenches(trenchProgress(points, s));
  const sky = Object.assign(document.createElement('div'), { className: 'sky clear', ariaHidden: 'true' });
  const level = E.siegeNow(s);
  const siege = Object.assign(document.createElement('div'), {
    className: 'forecast',
    innerHTML: `<span>💣</span><div><b>Siege level ${s.siege}/5${level !== s.siege ? ` (counts ${level}: Counter-battery)` : ''}</b><br>`
      + `${[`at ${SIEGE.artillery}: Viet Minh artillery +1`, `at ${SIEGE.air}: French air −1`, `at ${SIEGE.drop}: air drop −1`].map((t, i) => (level >= [SIEGE.artillery, SIEGE.air, SIEGE.drop][i] ? `<b>${t}</b>` : t)).join(' · ')}`
      + `<br><small>Rises on turns 3, 5, 7, 9 and 11 of ${TURNS}.</small></div>`,
  });
  // The siege now lives in the header's Siege box (owner, 2026-12-29 14:38); the map panel is kept but not shown.
  siege.hidden = true;
  show(map, siege, sky);
  actions(app, map);
  ordersWindow(app);
  hills(map);
  links(map, points);
  camps(app, map);
  const upto = app.replay ?? entries.length - 1;
  scars(map, entries, upto, Math.min(1, ((entries[upto]?.turn || 1) - 1) / (TURNS - 1)));
  if (live) return clearSpotlight();
  queueMicrotask(() => {
    effects(map, entries[app.replay ?? 0]);
    spotlight(entries[app.replay ?? 0], map);
    requestAnimationFrame(() => hurry(app.speed));
  });
}
