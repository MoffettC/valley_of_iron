// The map: one column per strongpoint. Viet Minh on top, the position in the middle, French below.
import { CARDS } from '../data/cards.js';
import { POINTS, RULES, PERKS, STORIES } from '../data/strongpoints.js';
import { doctrine } from '../data/doctrines.js';
import { FLAVOUR } from '../data/flavour.js';
import { blocked, countering } from '../game/effects.js';
import { forecast } from '../game/preview.js';
import { entries } from '../game/logger.js';
import { pic } from './art.js';
import { unitText, showTip, hideTip } from './tooltip.js';

const segments = (n, on, side) => Array.from({ length: n }, (_, i) => `<i class="${i < on ? `on ${side}` : ''}"></i>`).join('');

function unit(app, u, index, acting) {
  const c = CARDS[u.id], me = app.state.me, unknown = u.hidden && c.side !== me;
  const live = app.replay === null && !app.state.over;
  const moving = acting && !unknown && acting.includes(c.name);
  return `<div class="u ${c.side} ${moving ? 'acting' : ''}" data-unit="${c.side}" data-index="${index}">${pic(unknown ? null : u.id, c.side)}`
    + (unknown ? '<b>Masked Intel (?)</b>'
      : `<b>${c.name}</b><br><small class="unitno">${u.title || ''}</small><br><small>${doctrine(u.id)}</small><br>ATK ${u.atk} · HP ${u.hp}/${u.maxHp}${u.hidden ? ' · face-down' : ''}${u.stun === app.state.turn ? ' · pinned' : ''}`
      + (c.text ? `<small class="ability">${c.text}</small>` : '') + (FLAVOUR[u.id] ? `<i class="quote">${FLAVOUR[u.id]}</i>` : ''))
    + (index === 0 ? ' <b>▸ FRONT</b>' : c.side === me && live ? ' <button data-front>To front</button>' : '')
    + '</div>';
}

function trapCard(app, id) {
  const side = CARDS[id].side, mine = side === app.state.me;
  return `<div class="u ${side}">${pic(mine ? id : null, side)}<b>${mine ? `${CARDS[id].name} (face-down)` : 'Face-down card'}</b></div>`;
}

const isClosed = (info, points) => info.after.length > 0 && !info.after.some(id => points.find(p => p.id === id).owner === 'V');

// Which line a strongpoint is on, and whether it can be attacked yet.
function role(info, points, p) {
  const held = p.owner === 'F';
  const title = `${!info.after.length ? 'Outer line' : info.id === 'claudine' ? 'Command post' : 'Inner line'} · ${info.km}`;
  if (p.claim) return `${title} · <b class="tag claim">⏳ ${p.claim.side === 'V' ? 'Viet Minh take' : 'French retake'} it next turn</b>`;
  if (!held) return `${title} · <b class="tag taken">⚑ Viet Minh</b>`;
  if (!isClosed(info, points)) return `${title} · <b class="tag open">⚔ Open to assault</b>`;
  const needs = info.id === 'claudine' ? 'an inner point falls'
    : `${info.after.map(id => POINTS.find(i => i.id === id).name).join(' or ')} falls`;
  return `${title} · <b class="tag shut">🔒 Closed until ${needs}</b>`;
}

function lane(app, p, points) {
  const info = POINTS.find(i => i.id === p.id);
  const held = p.owner === 'F';
  const me = app.state.me;
  const card = app.replay === null && app.selected !== null ? app.state.hands[me][app.selected] : null;
  const playable = card && !blocked(app.state, card, p);
  const focused = app.focus() === p.id;
  const acting = focused ? entries[app.replay].text : '';
  const units = side => p[side].map((u, i) => unit(app, u, i, acting));
  const traps = side => p.traps.filter(t => CARDS[t].side === side).map(t => trapCard(app, t)).join('');
  const outlook = app.replay === null && !app.state.over ? forecast(app.state, p.id) : '';
  const node = document.createElement('div');
  node.dataset.point = p.id;
  node.className = `lane ${held ? (isClosed(info, points) ? 'closed' : 'threat') : 'fall'} ${playable ? 'ok' : ''} ${focused ? 'hit' : ''}`;
  node.innerHTML = `
    <div class="top">${playable && countering(app.state, card, p) ? '<b class="counter">⚔ Counter!</b>' : ''}<div class="slots">${units('V').reverse().join('')}${traps('V')}</div></div>
    <div class="mid">
      <small class="bar-label">Viet Minh saps ${p.sap}/${p.maxSap}</small>
      <div class="tr">${segments(p.maxSap, p.sap, 'V')}</div>
      <h2>${EMBLEM[p.id]}${info.name}</h2>
      <div class="role">${role(info, points, p)}</div>
      <p class="story">${STORIES[p.id]}</p>
      <small class="bar-label">French trenches ${p.hp}/${p.maxHp} · 🛡 Defences ${p.def}/${RULES.maxDef}</small>
      <div class="tr">${segments(p.maxHp, p.hp, 'F')}</div>
      ${PERKS[p.id] ? `<div class="perk ${held ? '' : 'off'}">${held ? '' : 'Lost while the Viet Minh hold it: '}${PERKS[p.id]}</div>` : ''}
      ${outlook ? `<div class="outlook">Next fight: ${outlook}</div>` : ''}
    </div>
    <div class="bot"><div class="slots">${units('F').join('')}${traps('F')}</div></div>`;

  node.onclick = e => {
    const front = e.target.closest('[data-front]');
    if (front) return app.front(p.id, Number(front.closest('[data-unit]').dataset.index));
    app.clickPoint(p.id);
  };
  node.onmouseover = e => {
    const tile = e.target.closest('[data-unit]');
    if (!tile) return app.hoverPoint(p.id, e);
    const u = p[tile.dataset.unit][Number(tile.dataset.index)];
    showTip(u.hidden && CARDS[u.id].side !== me ? 'Unknown enemy card: decoy or real force.' : unitText(u.id, u, p, app.state), e);
  };
  node.onmouseleave = hideTip;
  return node;
}

// Rough geography of the valley, north at the top: the Nam Youm river and the airstrip.
// A small drawing for each strongpoint.
const emblem = d => `<svg class="emblem" viewBox="0 0 32 24" aria-hidden="true"><path d="${d}"/></svg>`;
const HILL = 'M1 22L11 6l6 9 4-6 10 13z';
const GUN = 'M3 9l20-6 2 4-15 8zM13 13a6 6 0 1 0 .1 0zM15 17h14v3H15z';
const EMBLEM = Object.fromEntries(Object.entries({
  gabrielle: 'M3 22V9h4V5h4v4h3V5h4v4h3V5h4v4h4v13h-10v-6h-6v6z',
  annemarie: 'M2 11L16 2l14 9h-4v5H6v-5zM8 16h3v7H8zM21 16h3v7h-3z',
  beatrice: HILL,
  huguette: 'M15 1h3l1 8 12 5v3l-12-3-1 6 4 3v1l-6-2-6 2v-1l4-3-1-6-12 3v-3l12-5z',
  dominique: HILL,
  claudine: 'M6 1h3v22H6zM9 2h19l-5 6 5 6H9z',
  eliane: 'M1 22l9-12 4 4 2-9 3 9 4-4 8 12z',
  isabelle: GUN,
}).map(([id, d]) => [id, emblem(d)]));

const SKY = {
  Clear: ['☀', 'Clear', 'no weather effect'],
  Monsoon: ['🌧', 'Monsoon', 'Airlift 1 less Ammo, no Napalm'],
  Fog: ['🌫', 'Fog', 'Night Sapper Dig goes 1 step further'],
};

const TERRAIN = `<svg class="terrain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path class="river" d="M55 0C50 12 58 22 52 34S49 52 55 62S50 80 58 100"/>
  <path class="strip-line" d="M36 27L46 66"/></svg>
  <span class="place north">▲ North</span><span class="place airfield">Airstrip</span><span class="place stream">Nam Youm</span>`;

export function renderBoard(app) {
  const points = app.view();
  const [icon, label, effect] = SKY[app.state.weather];
  const map = Object.assign(document.createElement('div'), { className: `map ${app.state.weather.toLowerCase()}`,
    innerHTML: `${TERRAIN}<div class="sky" aria-hidden="true"></div><div class="forecast"><span>${icon}</span><div><b>${label}</b><br>${effect}</div></div>` });
  map.append(...POINTS.map(i => lane(app, points.find(p => p.id === i.id), points)));
  document.getElementById('board').replaceChildren(map);
}
