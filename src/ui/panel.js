import { CARDS } from '../data/cards.js';
import { doctrine } from '../data/doctrines.js';
import { conditions } from '../game/matchup.js';
import { BEATS } from '../data/doctrines.js';
import { POINTS, RULES } from '../data/strongpoints.js';
import { frenchUnits, vietSupply, vietDraw } from '../game/state.js';
import { entries } from '../game/logger.js';
import { ammoForecast } from '../game/preview.js';
import { hideTip, showTip, emphasize } from './tooltip.js';
import { weatherBlock } from '../game/effects.js';
import { renderBoard } from './board.js';
import { badged, ICON } from './art.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });

// Stock now, and what it should be next turn once losses, rations and the air drop are counted.
function ammoItem(s) {
  const box = el('span', 'ammo');
  box.append(el('span', '', `Ammo ${s.ammo}/${RULES.ammoCap}${s.short ? ' · SHORT: -1 attack' : ''}`));
  if (s.over || s.turn >= RULES.turns) return box;
  const f = ammoForecast(s);
  const next = el('b', f.short ? 'warning' : 'next', `Next turn: ${f.total}${f.monsoon !== f.total ? ` (${f.monsoon} if monsoon)` : ''}${f.short ? ' ⚠ short' : ''}`);
  const detail = el('small', '', `${f.now} stock + ${f.drop} drop − ${f.rations} rations (${frenchUnits(s)} units, ${RULES.freeUnits} free)`);
  box.title = 'Expected after this turn’s fighting, if the enemy adds nothing. Cards you play change it.';
  box.append(next, detail);
  return box;
}

const turns = () => [...new Set(entries.map(e => e.turn))];
const firstOf = turn => entries.findIndex(e => e.turn === turn);
const lastOf = turn => entries.findLastIndex(e => e.turn === turn);

// Watch any turn again, from its first step to its last.
function replayMenu(app) {
  const menu = el('select', 'replay-menu');
  menu.setAttribute('aria-label', 'Replay a turn');
  menu.append(new Option('⟲ Replay a turn…', ''), ...turns().reverse().map(t => new Option(`Turn ${t}`, t)));
  menu.value = app.replay === null ? '' : entries[app.replay].turn;
  menu.onchange = () => (menu.value ? app.playTurn(firstOf(Number(menu.value)), lastOf(Number(menu.value))) : app.showEntry(null));
  return menu;
}

function renderHud(app) {
  const s = app.state, me = s.me, next = s.turn + 1;
  const item = text => el('span', '', text);
  const taken = s.points.filter(p => p.owner === 'V').length;
  document.getElementById('hud').replaceChildren(
    el('h2', '', me === 'F' ? 'French' : 'Viet Minh'),
    item(`Turn ${Math.min(s.turn, RULES.turns)}/${RULES.turns}`),
    me === 'F' ? ammoItem(s) : item(`Supply ${s.supply} (refills to ${vietSupply(next)} next turn)`),
    item(`Weather: ${s.weather}`),
    item(`Viet Minh hold ${taken} (need Claudine + ${RULES.othersWithClaudine})`),
    item(`Next draw: French 1, Viet Minh ${vietDraw(next)}`),
    item(`Enemy plan: ${s.aiPlan || 'unknown'}`),
    ...s.points.filter(p => p.claim).map(p => el('b', 'warning',
      `⚠ ${POINTS.find(i => i.id === p.id).name} ${p.claim.side === 'V' ? 'falls' : 'is retaken'} next turn`)),
    button(app.replay === null ? 'End turn' : 'Back to live game', () => (app.replay === null ? app.endTurn() : app.showEntry(null))),
    replayMenu(app),
    button('New game: French', () => app.newGame('F')),
    button('New game: Viet Minh', () => app.newGame('V')),
  );
  const card = app.selected === null ? null : CARDS[s.hands[me][app.selected]];
  document.getElementById('message').textContent = s.over ? `${s.over} win.`
    : card ? `${card.name}: ${card.text || 'click a lit strongpoint to deploy.'}`
      : 'Counters: Assault ▸ Deception ▸ Artillery ▸ Fortify ▸ Assault. Play a card that beats the enemy front unit, once a turn.';
}

// The hand is docked to the bottom of the window so it is in reach from anywhere on the map.
function dockToggle(app) {
  const button = document.getElementById('hand-toggle');
  const s = app.state;
  button.textContent = `${document.body.classList.contains('hand-hidden') ? '▲ Show' : '▼ Hide'} hand (${s.hands[s.me].length})`;
  button.onclick = () => { document.body.classList.toggle('hand-hidden'); dockToggle(app); };
}

function renderHand(app) {
  dockToggle(app);
  const s = app.state;
  const funds = s.me === 'F' ? s.ammo : s.supply;
  document.getElementById('hand').replaceChildren(...s.hands[s.me].map((id, i) => {
    const c = CARDS[id];
    const grounded = weatherBlock(s, id);
    const card = el('button', `c ${c.type} ${app.selected === i ? 'sel' : ''} ${funds < c.cost || grounded ? 'no' : ''} ${grounded ? 'wx' : ''}`);
    card.classList.add(s.me);
    const tag = s.names[s.me][i];
    const mods = conditions(s, id);
    card.innerHTML = `<em class="pip" title="Cost">${c.cost}</em>${badged(id, s.me, c.type === 'unit' ? c : null)}`
      + (grounded ? `<span class="grounded">🌧 ✖ Monsoon</span>` : '')
      + `<b class="cname">${c.name}</b><span class="unitno">${tag.title}</span>`
      + `<span class="badge">${c.type === 'unit' ? (c.hidden ? 'Face-down unit' : 'Unit') : (c.trap ? 'Face-down trap' : 'Action')} · ${doctrine(id)}</span>`
      + (c.text ? `<span class="rule">${emphasize(c.text)}</span>` : '')
      + (mods.length ? `<span class="mods">${mods.map(m => `⚠ ${m}`).join('<br>')}</span>` : '')
      + `<span class="notes">${doctrine(id)} beats ${BEATS[doctrine(id)]}</span><i class="quote">${tag.quote}</i>`;
    if (grounded) {
      card.setAttribute('aria-disabled', 'true');
      card.title = grounded;
      card.onclick = () => { document.getElementById('message').textContent = grounded; };
      card.onmouseenter = e => showTip(`<div class="stop">🌧 ${grounded}</div>`, e);
      card.onmouseleave = hideTip;
    } else {
      card.onclick = () => app.select(i);
      card.onmouseenter = hideTip;
    }
    return card;
  }));
}

// The parts of one full turn, in the order this player sees them.
function stages(me) {
  const names = { yours: 'Your cards', ffire: 'French fire', enemy: `${me === 'F' ? 'Viet Minh' : 'French'} cards`,
    assault: 'Viet Minh assault', saps: 'Saps & advance', start: 'New turn & supply', setup: 'Setup' };
  const order = me === 'F' ? ['start', 'yours', 'ffire', 'enemy', 'assault', 'saps'] : ['start', 'enemy', 'ffire', 'yours', 'assault', 'saps'];
  return { names, order };
}

const PHASE_ICON = [[/captured|recaptured/, 'fall'], [/destroyed/, 'dead'], [/face-down/i, 'hid'], [/damage|block/, 'hurt'],
  [/sap|trench/i, 'dig'], [/attack|shell|fire/i, 'fight'], [/play/i, 'card']];

function turnButton(app, turn, by, label) {
  const to = turns()[turns().indexOf(turn) + by];
  const b = button(label, () => app.playTurn(firstOf(to), lastOf(to)));
  b.disabled = to === undefined;
  return b;
}

// Pop-up for watching a turn or stepping back through old actions.
function renderBanner(app) {
  const banner = document.getElementById('banner');
  banner.hidden = app.replay === null;
  if (banner.hidden) return;
  const e = entries[app.replay];
  const colour = /Viet|AI/i.test(e.phase) ? 'var(--v)' : 'var(--f)';
  const icon = el('div', 'icon');
  const kind = PHASE_ICON.find(([test]) => test.test(e.text))?.[1] || 'info';
  icon.innerHTML = `<svg viewBox="0 0 24 24" width="56" height="56" fill="${colour}"><path d="${ICON[kind]}"/></svg>`;
  const body = el('div', 'body');
  const { names, order } = stages(app.state.me);
  const now = order.indexOf(e.stage);
  const tracker = el('ol', 'stages');
  tracker.append(...order.map((id, i) => {
    const step = el('li', i === now ? 'on' : i < now ? 'done' : '', `${i < now ? '✓' : i + 1} ${names[id]}`);
    if (i === now) step.setAttribute('aria-current', 'step');
    return step;
  }));
  const strip = el('div', 'strip');
  strip.append(...POINTS.map(p => el('span', app.focus() === p.id ? 'on' : '', p.name)));
  body.append(tracker, el('small', '', `Turn ${e.turn} · ${e.phase} · step ${e.n + 1}/${entries.length}`), el('div', 'now', e.text), strip,
    button('◀ Back', () => app.step(-1)),
    button(app.timer ? 'Pause' : 'Play', () => (app.timer ? (app.pause(), app.refresh()) : app.play(app.replay))),
    button('Next ▶', () => app.step(1)),
    turnButton(app, e.turn, -1, '⏮ Previous turn'),
    turnButton(app, e.turn, 1, 'Next turn ⏭'),
    button('Close', () => app.showEntry(null)));
  banner.style.borderColor = colour;
  banner.replaceChildren(icon, body);
}

// Newest at the top, at every level: turns, the stages within a turn, and the steps within a stage.
let logged = 0;
function renderLog(app) {
  const { names } = stages(app.state.me);
  const rows = [];
  let turn = 0, stage = '';
  for (const e of [...entries].reverse()) {
    if (e.turn !== turn) {
      const head = el('h2', '', `Turn ${(turn = e.turn)}`), t = turn;
      head.append(button('▶ Replay', () => app.playTurn(firstOf(t), lastOf(t))));
      rows.push(head);
      stage = '';
    }
    if (e.stage !== stage) rows.push(el('div', 'phase', names[(stage = e.stage)] || e.phase));
    const row = el('div', 'row', `${app.replay === e.n ? '▶ ' : ''}#${e.n + 1} ${e.text}`);
    row.dataset.n = e.n;
    row.onclick = () => app.showEntry(e.n);
    rows.push(row);
  }
  const box = document.getElementById('log');
  box.replaceChildren(...rows);
  // Jump back to the top whenever something new has happened.
  if (entries.length !== logged) box.scrollTop = 0;
  logged = entries.length;
}

export function renderPanels(app) {
  renderHud(app);
  renderBoard(app);
  renderHand(app);
  renderLog(app);
  renderBanner(app);
}
