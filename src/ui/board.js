// The map: one column per strongpoint. Viet Minh on top, the position in the middle, French below.
import { secondBlocked } from '../game/second.js';
import { canWorks } from '../game/burn.js';
import { CARDS, GUNS } from '../data/cards.js';
import { POINTS, RULES, GAMBLE, CUT_OFF, PERKS, POSITIONS, TRENCH_BUFFS, SAP_BUFFS, SMOKE, SMOKE_RUSH, PACKED } from '../data/strongpoints.js';
import { doctrine } from '../data/doctrines.js';
import { canTake, strike } from '../game/combat.js';
import { gate, isOpen } from '../game/state.js';
import { blocked } from '../game/effects.js';
import { moveOptions, forceOptions, moveCost, canDig, canSap, canCounter } from '../game/retreat.js';
import { canBarrage, canHold, canNight, canRush, hasGambled, ODDS } from '../game/gamble.js';
import { links } from './links.js';
import { show } from './view.js';
import { hills } from './hills.js';
import { terrain } from './terrain.js';
import { effects } from './fx.js';
import { scars } from './scars.js';
import { spotlight, clearSpotlight } from './spotlight.js';
import { forecast } from '../game/preview.js';
import { entries } from '../game/logger.js';
import { badged } from './art.js';
import { unitText, cardText, cardView, trenchText, sapText, emphasize, showTip, hideTip } from './tooltip.js';

const segments = (n, on, side) => Array.from({ length: n }, (_, i) => `<i class="${i < on ? `on ${side}` : ''}"></i>`).join('');

function unit(app, u, index, acting, movable = false) {
  const c = CARDS[u.id], me = app.state.me, unknown = u.hidden && c.side !== me;
  const live = app.replay === null && !app.state.over;
  const moving = acting && !unknown && acting.includes(c.name);
  return `<div class="u ${c.side} ${moving ? 'acting' : ''}" data-unit="${c.side}" data-index="${index}">${badged(unknown ? null : u.id, c.side, unknown ? null : { atk: c.side === 'V' && !GUNS.includes(u.id) ? strike(u) : u.atk, hp: `${u.hp}/${u.maxHp}` })}`
    + (unknown ? '<b>Masked Intel (?)</b>'
      : `<b>${c.name}</b><br><small class="unitno">${u.title || ''}</small><br><small>${doctrine(u.id)}</small>${u.hidden ? ' · face-down' : ''}${u.marched === app.state.turn ? ' · fell back' : u.stun === app.state.turn ? ' · pinned' : ''}`
      + (c.text ? `<small class="ability">${u.pending ? '⏳ ' : u.pending === false ? '✓ ' : ''}${emphasize(c.text)}</small>` : '') + (u.quote ? `<i class="quote">${u.quote}</i>` : ''))
    + (index === 0 ? ' <b>▸ FRONT</b>' : c.side === me && live ? ' <button data-front>To front</button>' : '')
    + (movable ? `<button data-move class="move">${app.moving?.id === movable && app.moving.index === index ? '✕ Cancel march' : '⇄ March'}</button>` : '')
    + '</div>';
}

function trapCard(app, id) {
  const side = CARDS[id].side, mine = side === app.state.me;
  return `<div class="u ${side}"${mine ? ` data-trap="${id}"` : ''}>${badged(mine ? id : null, side)}<b>${mine ? `${CARDS[id].name} (face-down)` : 'Face-down card'}</b></div>`;
}

// Which line a strongpoint is on, and whether it can be attacked yet.
function role(info, access, p) {
  const held = p.owner === 'F';
  const title = `${!info.after.length ? 'Outer line' : info.id === 'claudine' ? 'Command post' : 'Inner line'} · ${info.km}`;
  if (p.claim) return `${title} · <b class="tag claim">⏳ ${p.claim.side === 'V' ? 'Viet Minh take' : 'French retake'} it next turn</b>`;
  if (!held) return `${title} · <b class="tag taken">⚑ Viet Minh</b>`;
  if (access.open) return `${title} · <b class="tag open">⚔ Open to assault</b>`;
  if (access.from) return `${title} · <b class="tag shut">⏳ Viet Minh consolidating: opens turn ${access.from}</b>`;
  const needs = info.id === 'claudine' ? 'an inner point falls'
    : `${info.after.map(id => POINTS.find(i => i.id === id).name).join(' or ')} falls`;
  return `${title} · <b class="tag shut">🔒 Closed until ${needs}</b>`;
}

// What the trench level is doing here: each buff, on, lost or never possible.
function buffs(p) {
  if (p.owner !== 'F') return '<span class="buff off">Viet Minh hold it: no French trench buffs</span>';
  return TRENCH_BUFFS.filter(b => p.maxHp >= b.need).map(b => (p.hp >= b.need
    ? `<span class="buff on">✓ <b>${b.name}</b> · ${b.text}</span>`
    : `<span class="buff">✖ <b>${b.name}</b> lost (needs ${b.need})</span>`)).join('')
    + (p.hp === 0 ? '<span class="buff danger">⚠ <b>Overrun</b> · Viet Minh assault +1</span>' : '');
}

// What the saps are giving the Viet Minh assault here.
function sapBuffs(p) {
  if (p.owner !== 'F') return '';
  return SAP_BUFFS.map(b => (p.sap >= b.need(p)
    ? `<span class="buff sap on">✓ <b>${b.name}</b> · ${b.text}</span>`
    : `<span class="buff">○ <b>${b.name}</b> at ${b.need(p)}</span>`)).join('');
}

// Shown to a Viet Minh player: what this strongpoint's assault goes for.
function aimPicker(app, p) {
  if (app.state.me !== 'V' || app.replay !== null || app.state.over || p.owner !== 'F' || !p.V.some(canTake)) return '';
  const aim = p.aim === 'trenches' && p.hp ? 'trenches' : 'units';
  const option = (id, label, off) => `<button data-aim="${id}" class="${aim === id ? 'on' : ''}" ${off ? 'disabled' : ''}>${label}</button>`;
  return `<div class="aim">Assault: ${option('units', 'Defenders')}${option('trenches', 'Trenches', !p.hp)}</div>`
    + `<small class="aim-note">${aim === 'trenches' ? 'Break trenches. French fire back 1 less.' : 'Hit the units. Trench buffs stay.'}</small>`;
}

// The gambles open to the player at this strongpoint, and any already laid on it.
function gambles(app, p) {
  const s = app.state, me = s.me;
  const bet = (kind, label) => `<button class="dig gamble" data-gamble="${kind}" title="Gamble, one a turn. ${ODDS[kind](s)}">🎲 ${label}</button>`;
  return (canBarrage(s, p, me) ? bet('barrage', `Massed barrage (${GAMBLE.barrage.cost} ${me === 'F' ? 'Ammo' : 'supply'})`) : '')
    + (me === 'F' && canHold(s, p) ? bet('hold', 'Hold to the wire') : '')
    + (me === 'V' && canNight(s, p) ? bet('night', `Night assault (${GAMBLE.night.cost} supply)`) : '')
    + (me === 'V' && canRush(s, p) ? bet('rush', `Rush the saps (${GAMBLE.rush.cost} supply)`) : '');
}
// Shown on the card while the gamble is waiting to be settled.
function wagers(s, p) {
  return (p.held?.turn === s.turn && s.me === 'F' ? '<div class="spotted">🎲 Holding to the wire: double fire, or none at all</div>' : '')
    + (p.smoke === s.turn ? `<div class="spotted">🌫 Smoke: French fire −${SMOKE}, assault +${SMOKE_RUSH} this turn</div>` : '')
    + (p.smoke === s.turn - 1 && p.owner === 'F' ? '<div class="spotted">🌫 Smoke lingers: the French can slip out without loss this turn</div>' : '')
    + (p.wide ? `<div class="spotted">⛏ Assembly trenches: ${PACKED} Viet Minh units fit here, no bunching</div>` : '')
    + (p.night === s.turn ? '<div class="spotted">🎲 Night assault ordered</div>' : '');
}

function lane(app, p, points) {
  const info = POINTS.find(i => i.id === p.id);
  const held = p.owner === 'F';
  const me = app.state.me;
  const card = app.replay === null && app.selected !== null ? app.state.hands[me][app.selected] : null;
  const playable = card && (app.mode === 'second' ? !secondBlocked(app.state, card, p)
    : app.mode === 'works' ? canWorks(app.state, me, p) : !blocked(app.state, card, p));
  const focused = app.focus() === p.id;
  const acting = focused ? entries[app.replay].text : '';
  const live = app.replay === null && app.selected === null;
  const units = side => p[side].map((u, i) => unit(app, u, i, acting,
    live && side === me && (moveOptions(app.state, p, side, i).length || forceOptions(app.state, p, side, i).length) ? p.id : false));
  // With a unit ordered to march, the places it can reach are picked out.
  const marching = app.moving && app.replay === null ? app.point(app.moving.id) : null;
  const walker = marching && marching[me][app.moving.index];
  const normal = marching && moveOptions(app.state, marching, me, app.moving.index).some(x => x.id === p.id);
  const forced = marching && forceOptions(app.state, marching, me, app.moving.index).some(x => x.id === p.id);
  const reach = normal || forced;
  const traps = side => p.traps.filter(t => CARDS[t].side === side).map(t => trapCard(app, t)).join('');
  const outlook = app.replay === null && !app.state.over ? forecast(app.state, p.id) : '';
  const access = gate(points, p.id, app.replay === null ? app.state.turn : entries[app.replay].turn);
  const warning = !p.claim ? '' : p.claim.side === 'V'
    ? '⚠ No defenders: falls next turn unless the French return' : '⚠ No Viet Minh: retaken next turn unless they return';
  const node = { className: `lane ${p.claim ? 'warn' : ''} ${held ? (access.open ? 'threat' : 'closed') : 'fall'} ${playable || reach ? 'ok' : ''} ${focused ? 'hit' : ''}` };
  node.html = `
    <div class="top"><div class="slots">${units('V').reverse().join('')}${traps('V')}</div></div>
    <div class="mid">
      ${app.replay === null && app.state.effort?.point === p.id ? '<div class="effort-mark">⚑ Main effort: orders will be shown here</div>' : ''}
      ${me === 'V' && app.state.yomi && live && !app.state.over && held && isOpen(app.state, p.id) && app.state.effort?.point !== p.id
        ? '<button class="dig" data-effort>⚑ Make this the main effort</button>' : ''}
      ${warning ? `<div class="alert" role="status">${warning}</div>` : ''}
      <div class="trench" data-sap>
        <small class="bar-label">Viet Minh saps ${p.sap}/${p.maxSap} · ⓘ</small>
        <div class="tr">${segments(p.maxSap, p.sap, 'V')}</div>
        <div class="buffs">${sapBuffs(p)}</div>
      </div>
      <img class="pointart" src="src/art/point_${p.id}.jpg" alt="" loading="eager">
      <h2>${EMBLEM[p.id]}${info.name} <small class="posn" title="Numbered positions">${POSITIONS[p.id]}</small></h2>
      <div class="role">${role(info, access, p)}</div>
      ${app.replay === null ? wagers(app.state, p) : ''}
      ${p.spotter ? '<div class="spotted">✈ Spotter Planes: the next enemy shelling misses</div>' : ''}
      <div class="trench" data-trench>
        <div class="works">
          <div style="flex:${p.maxHp}"><small class="bar-label">Trenches ${p.hp}/${p.maxHp} · ⓘ</small>
            <div class="tr">${segments(p.maxHp, p.hp, 'F')}</div></div>
          <div style="flex:${RULES.maxDef}"><small class="bar-label">🛡 Defences ${p.def}/${RULES.maxDef}</small>
            <div class="tr defences">${segments(RULES.maxDef, p.def, 'D')}</div></div>
        </div>
        <div class="buffs">${buffs(p)}</div>
      </div>
      ${me === 'F' && app.replay === null && app.selected === null && canDig(app.state, p)
        ? `<button class="dig" data-dig title="Once a turn, at one strongpoint">⛏ Dig in: +1 Defences (${RULES.digCost} Ammo)</button>` : ''}
      ${me === 'F' && app.replay === null && app.selected === null && canCounter(app.state, p)
        ? `<button class="dig strike" data-counter title="Up to 3 infantry go in, neighbours first. Covering fire hits every Viet Minh unit, then your men charge. It succeeds if no more than one Viet Minh unit is left standing.">⚔ Counter-attack (${RULES.counterCost} Ammo)</button>` : ''}
      ${me === 'V' && app.replay === null && app.selected === null && canSap(app.state, p)
        ? `<button class="dig" data-extend title="Once a turn, at one strongpoint">⛏ Extend saps: +1 (${RULES.sapOrderCost} supply)</button>` : ''}
      ${normal ? `<div class="march-here">⇄ March here: ${moveCost(marching, me, walker, app.state.turn).cost} ${me === 'F' ? 'Ammo' : 'supply'}${moveCost(marching, me, walker, app.state.turn).engaged
        ? `, loses ${moveCost(marching, me, walker, app.state.turn).loss} HP getting clear${RULES.engagedStun ? ' and cannot fight this turn' : ''}` : ''}</div>` : ''}
      ${forced ? `<button class="dig gamble" data-force title="${ODDS.march()}">🎲 Forced march here (free)</button>` : ''}
      ${live ? gambles(app, p) : ''}
      ${aimPicker(app, p)}
      ${CUT_OFF.includes(p.id) ? `<div class="perk special">${held ? '⚠ Special condition: cut off. No units can march in or out, and if it is lost it can never be retaken.'
        : '✖ Lost for good: cut off, it cannot be retaken.'}</div>` : ''}
      ${PERKS[p.id] ? `<div class="perk ${held ? '' : 'off'}">${held ? '' : 'Lost while the Viet Minh hold it: '}${PERKS[p.id]}</div>` : ''}
      ${outlook ? `<div class="outlook">Next fight: ${outlook}</div>` : ''}
    </div>
    <div class="bot"><div class="slots">${units('F').join('')}${traps('F')}</div></div>`;

  node.onclick = e => {
    const aim = e.target.closest('[data-aim]');
    if (aim) return app.aim(p.id, aim.dataset.aim);
    if (e.target.closest('[data-effort]')) return app.effort(p.id);
    if (e.target.closest('[data-dig]')) return app.dig(p.id);
    if (e.target.closest('[data-counter]')) return app.counter(p.id);
    if (e.target.closest('[data-extend]')) return app.sapOrder(p.id);
    if (e.target.closest('[data-force]')) return app.forceMarch(p.id);
    const bet = e.target.closest('[data-gamble]');
    if (bet) return app.gamble(bet.dataset.gamble, p.id);
    const move = e.target.closest('[data-move]');
    if (move) return app.pickUp(p.id, Number(move.closest('[data-unit]').dataset.index));
    const front = e.target.closest('[data-front]');
    if (front) return app.front(p.id, Number(front.closest('[data-unit]').dataset.index));
    app.clickPoint(p.id);
  };
  node.onmouseover = e => {
    // With a card picked up, anywhere on the strongpoint shows what that card would do.
    if (card) return app.hoverPoint(p.id, e);
    if (e.target.closest('[data-sap]')) return showTip(sapText(p), e);
    if (e.target.closest('[data-trench]')) return showTip(trenchText(p), e);
    const trap = e.target.closest('[data-trap]');
    if (trap) return showTip(cardView(trap.dataset.trap, cardText(trap.dataset.trap, app.state)), e);
    const tile = e.target.closest('[data-unit]');
    if (!tile) return app.hoverPoint(p.id, e);
    const u = p[tile.dataset.unit][Number(tile.dataset.index)];
    showTip(u.hidden && CARDS[u.id].side !== me ? 'Unknown enemy card: decoy or real force.' : unitText(u.id, u, p, app.state), e);
  };
  node.onmouseleave = hideTip;
  return node;
}

let board;
// Puts a strongpoint's latest state on its card, touching the drawing only if it changed.
function paint(el, { className, html, onclick, onmouseover, onmouseleave }) {
  el.querySelectorAll(':scope > .fx').forEach(n => n.remove());
  if (el.drawn !== html) el.innerHTML = el.drawn = html;
  Object.assign(el, { className, onclick, onmouseover, onmouseleave });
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
  Monsoon: ['🌧', 'Monsoon', 'Trenches flood: air drop and Airlift −1, no Napalm, no healing in dugouts, saps stall'],
  Fog: ['🌫', 'Fog', 'Night assault: French defensive fire reply −1, Night Sapper Dig +1 step'],
};

export function renderBoard(app) {
  const points = app.view();
  const [icon, label, effect] = SKY[app.state.weather];
  // The ground is drawn once and kept; only the strongpoints are brought up to date.
  if (!board?.isConnected) {
    board = Object.assign(document.createElement('div'), { innerHTML: terrain() });
    board.append(...POINTS.map(i => { const el = document.createElement('div'); el.dataset.point = i.id; return el; }));
  }
  const map = board;
  map.className = `map ${app.state.weather.toLowerCase()}`;
  map.querySelectorAll('.fx-drop').forEach(n => n.remove());
  POINTS.forEach(i => paint(map.querySelector(`:scope > [data-point="${i.id}"]`), lane(app, points.find(p => p.id === i.id), points)));
  // The weather covers the whole window on the map, however far it is zoomed or dragged.
  const sky = Object.assign(document.createElement('div'), { className: `sky ${app.state.weather.toLowerCase()}`, ariaHidden: 'true' });
  const weather = Object.assign(document.createElement('div'), { className: 'forecast', innerHTML: `<span>${icon}</span><div><b>${label}</b><br>${effect}</div>` });
  show(map, weather, sky);
  hills(map);
  links(map, points);
  const upto = app.replay ?? entries.length - 1;
  scars(map, entries, upto, Math.min(1, ((entries[upto]?.turn || 1) - 1) / (RULES.turns - 1)));
  if (app.replay === null) return clearSpotlight();
  queueMicrotask(() => {
    const entry = entries[app.replay ?? 0];
    effects(map, entry);
    if (app.spotlight) spotlight(entry, app.state.me, map); else clearSpotlight();
  });
}
