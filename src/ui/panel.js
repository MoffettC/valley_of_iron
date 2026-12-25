import { CARDS } from '../data/cards.js';
import { doctrine } from '../data/doctrines.js';
import { conditions } from '../game/matchup.js';
import { BEATS } from '../data/doctrines.js';
import { POINTS, RULES } from '../data/strongpoints.js';
import { airdropSize, upkeep, frenchUnits, vietSupply, vietDraw } from '../game/state.js';
import { entries } from '../game/logger.js';
import { hideTip } from './tooltip.js';
import { renderBoard } from './board.js';
import { badged, ICON } from './art.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });

function renderHud(app) {
  const s = app.state, me = s.me, next = s.turn + 1;
  const item = text => el('span', '', text);
  const taken = s.points.filter(p => p.owner === 'V').length;
  document.getElementById('hud').replaceChildren(
    el('h2', '', me === 'F' ? 'French' : 'Viet Minh'),
    item(`Turn ${Math.min(s.turn, RULES.turns)}/${RULES.turns}`),
    item(me === 'F' ? `Ammo ${s.ammo}/${RULES.ammoCap} · next drop about +${airdropSize(s, next).total} · rations ${upkeep(s) ? `-${upkeep(s)}` : 'free'} (${frenchUnits(s)} units, ${RULES.freeUnits} free)${s.short ? ' · SHORT: -1 attack' : ''}` : `Supply ${s.supply} (refills to ${vietSupply(next)} next turn)`),
    item(`Weather: ${s.weather}`),
    item(`Viet Minh hold ${taken} (need Claudine + ${RULES.othersWithClaudine})`),
    item(`Next draw: French 1, Viet Minh ${vietDraw(next)}`),
    item(`Enemy plan: ${s.aiPlan || 'unknown'}`),
    ...s.points.filter(p => p.claim).map(p => el('b', 'warning',
      `⚠ ${POINTS.find(i => i.id === p.id).name} ${p.claim.side === 'V' ? 'falls' : 'is retaken'} next turn`)),
    button(app.replay === null ? 'End turn' : 'Back to live game', () => (app.replay === null ? app.endTurn() : app.showEntry(null))),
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
    const card = el('button', `c ${c.type} ${app.selected === i ? 'sel' : ''} ${funds < c.cost ? 'no' : ''}`);
    card.classList.add(s.me);
    const tag = s.names[s.me][i];
    const notes = [`${doctrine(id)} beats ${BEATS[doctrine(id)]}`, ...conditions(s, id)];
    card.innerHTML = `<em class="pip" title="Cost">${c.cost}</em>${badged(id, s.me, c.type === 'unit' ? c : null)}<b>${c.name}</b><span class="unitno">${tag.title}</span>`
      + `<span class="badge">${c.type === 'unit' ? (c.hidden ? 'Face-down unit' : 'Unit') : (c.trap ? 'Face-down trap' : 'Action')} · ${doctrine(id)}</span>`
      + `<span>${c.text || ''}</span><span class="notes">${notes.join('<br>')}</span><i class="quote">${tag.quote}</i>`;
    card.onclick = () => app.select(i);
    card.onmouseenter = hideTip;
    return card;
  }));
}

const PHASE_ICON = [[/captured|recaptured/, 'fall'], [/destroyed/, 'dead'], [/face-down/i, 'hid'], [/damage|block/, 'hurt'],
  [/sap|trench/i, 'dig'], [/attack|shell|fire/i, 'fight'], [/play/i, 'card']];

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
  const strip = el('div', 'strip');
  strip.append(...POINTS.map(p => el('span', app.focus() === p.id ? 'on' : '', p.name)));
  body.append(el('small', '', `Turn ${e.turn} · ${e.phase} · step ${e.n + 1}/${entries.length}`), el('div', '', e.text), strip,
    button('◀ Back', () => app.step(-1)),
    button(app.timer ? 'Pause' : 'Play', () => (app.timer ? (app.pause(), app.refresh()) : app.play(app.replay))),
    button('Next ▶', () => app.step(1)),
    button('Skip', () => app.showEntry(null)));
  banner.style.borderColor = colour;
  banner.replaceChildren(icon, body);
}

// Newest first. Each turn and phase gets a heading.
function renderLog(app) {
  const rows = [];
  let turn = 0, phase = '';
  for (const e of [...entries].reverse()) {
    if (e.turn !== turn) { rows.push(el('h2', '', `Turn ${(turn = e.turn)}`)); phase = ''; }
    if (e.phase !== phase) rows.push(el('div', 'phase', (phase = e.phase)));
    const row = el('div', 'row', `${app.replay === e.n ? '▶ ' : ''}${e.text}`);
    row.onclick = () => app.showEntry(e.n);
    rows.push(row);
  }
  document.getElementById('log').replaceChildren(...rows);
}

export function renderPanels(app) {
  renderHud(app);
  renderBoard(app);
  renderHand(app);
  renderLog(app);
  renderBanner(app);
}
