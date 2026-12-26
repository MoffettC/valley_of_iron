import { CARDS, DETACHMENTS } from '../data/cards.js';
import { doctrine } from '../data/doctrines.js';
import { conditions } from '../game/matchup.js';
import { POINTS, RULES, GAMBLE } from '../data/strongpoints.js';
import { vietSupply, vietDraw, holds, shortLines } from '../game/state.js';
import { entries } from '../game/logger.js';
import { ammoForecast } from '../game/preview.js';
import { canDrop, ODDS } from '../game/gamble.js';
import { hideTip, showTip, emphasize } from './tooltip.js';
import { weatherBlock } from '../game/effects.js';
import { renderBoard } from './board.js';
import { badged, ICON } from './art.js';
import { renderReport } from './report.js';
import { ordersBar } from './orders.js';
import { showRecord } from './record.js';

import { canBurn, canWorks } from '../game/burn.js';
import { hasSecond } from '../game/second.js';
import { SECONDS } from '../data/seconds.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });

const signed = n => (n > 0 ? `+${n}` : `−${-n}`);
const block = (cls, label, ...nodes) => {
  const box = el('div', `stat ${cls}`);
  box.append(el('small', 'label', label), ...nodes);
  return box;
};
const chip = (text, tone = '') => el('span', `chip ${tone}`, text);

// Stock now, what it should be next turn, and every reason for the difference.
function ammoBlock(s, app) {
  const now = el('div', 'big-num', `${s.ammo}`);
  now.append(el('small', '', `/${RULES.ammoCap}`));
  const nodes = [now];
  if (!s.over && s.turn < RULES.turns) {
    const f = ammoForecast(s);
    const next = el('div', 'next', 'Next turn ');
    next.append(el('b', '', `${f.total}`), f.monsoon !== f.total ? el('small', '', ` (${f.monsoon} if monsoon)`) : '');
    const why = el('div', 'chips');
    why.title = 'Expected after this turn’s fighting, if the enemy adds nothing. Cards you play change it.';
    f.parts.forEach(([label, n]) => why.append(chip(`${signed(n)} ${label === 'drop' ? 'air drop' : label}`, n > 0 ? 'good' : 'bad')));
    if (f.night) why.append(chip(`+${f.night} night drop`, 'good'));
    if (f.monsoon !== f.total) why.append(chip('−1 if monsoon', 'maybe'));
    if (s.points.some(p => p.V.some(u => u.id === 'aa' && !u.hidden))) why.append(chip('37mm Flak: Airlift −1', 'bad'));
    if (!holds(s, 'huguette')) why.append(chip('airstrip lost: Airlift −1', 'bad'));
    nodes.push(next, why);
  }
  if (app.replay === null && app.selected === null && canDrop(s)) {
    const drop = button(`🎲 Night drop (${GAMBLE.drop.cost} Ammo)`, () => app.gamble('drop'));
    drop.className = 'gamble';
    drop.title = `Gamble, one a turn. ${ODDS.drop()}`;
    nodes.push(drop);
  }
  return block('ammo', 'Ammo', ...nodes);
}

const turns = () => [...new Set(entries.map(e => e.turn))];
const firstOf = turn => entries.findIndex(e => e.turn === turn);
const lastOf = turn => entries.findLastIndex(e => e.turn === turn);

// Watch any turn again, from its first step to its last.
function replayMenu(app) {
  const menu = el('select', 'replay-menu');
  menu.setAttribute('aria-label', 'Replay a turn');
  menu.append(new Option('⟲ Replay', ''), ...turns().reverse().map(t => new Option(`Turn ${t}`, t)));
  menu.value = app.replay === null ? '' : entries[app.replay].turn;
  menu.onchange = () => (menu.value ? app.playTurn(firstOf(Number(menu.value)), lastOf(Number(menu.value))) : app.showEntry(null));
  return menu;
}

// The header can be squeezed to one line, which gives the map more room. The choice is remembered.
const compactSaved = () => { try { return localStorage.getItem('hud-compact') === '1'; } catch { return false; } };
document.body.classList.toggle('compact-hud', compactSaved());
// The map window fills whatever the header leaves.
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--hud-h', `${Math.ceil(e.target.offsetHeight)}px`))
  .observe(document.getElementById('hud'));

function sizeToggle() {
  const label = on => (on ? '▾ Expand header' : '▴ Compact header');
  const toggle = button(label(document.body.classList.contains('compact-hud')), () => {
    const on = document.body.classList.toggle('compact-hud');
    toggle.textContent = label(on);
    try { localStorage.setItem('hud-compact', on ? '1' : '0'); } catch { /* private window */ }
  });
  toggle.className = 'hud-size';
  toggle.title = 'Make the header smaller or larger';
  return toggle;
}

const SKY_NOTE = { Clear: '☀ Clear', Monsoon: '🌧 Monsoon', Fog: '🌫 Fog' };

function renderHud(app) {
  const s = app.state, me = s.me, next = s.turn + 1;
  const num = (value, small) => { const n = el('div', 'big-num', value); if (small) n.append(el('small', '', small)); return n; };
  const taken = s.points.filter(p => p.owner === 'V').length;
  const claudine = s.points.find(p => p.id === 'claudine').owner === 'V';
  const others = taken - (claudine ? 1 : 0);

  const supply = me === 'F' ? ammoBlock(s, app)
    : block('ammo', 'Supply', num(`${s.supply}`), el('div', 'next', `Refills to ${vietSupply(next)} next turn`));
  const goal = block('goal', me === 'F' ? 'Viet Minh need' : 'You need',
    el('div', `goal-line ${claudine ? 'done' : ''}`, `${claudine ? '✔' : '✖'} Claudine`),
    el('div', 'goal-line', `+ others ${Math.min(others, RULES.othersWithClaudine)}/${RULES.othersWithClaudine}`),
    el('div', 'goal-line alt', `or any ${Math.min(taken, RULES.anyToWin)}/${RULES.anyToWin}`));
  const sky = block('sky-stat', 'Weather', el('div', 'mid-text', SKY_NOTE[s.weather]),
    el('small', '', `Enemy plan: ${s.aiPlan || 'unknown'}`),
    el('small', '', `Next draw: French 1, Viet Minh ${vietDraw(next)}`));

  const actions = el('div', 'actions');
  const end = app.replay !== null ? button('Back to live', () => app.showEntry(null))
    : s.over ? button('📜 Battle report', () => app.report(true)) : button('End turn ▶', () => app.endTurn());
  end.className = 'primary';
  const undo = button(`↶ Undo${app.history.length ? ` (${app.history.length})` : ''}`, () => app.undo());
  undo.disabled = !app.history.length || app.replay !== null || !!s.over;
  undo.title = 'Take back your last move this turn (Ctrl+Z). Moves that reveal hidden units or draw cards stand.';
  const newGame = el('div', 'new-game');
  const toggle = button('New game ▾', () => app.chooseSide(!app.choosing));
  toggle.setAttribute('aria-expanded', String(app.choosing));
  newGame.append(toggle);
  if (app.choosing) {
    const menu = el('div', 'side-menu');
    const forces = ['F', 'V'].map(side => {
      const label = el('label', 'detach'), pick = el('select', ''), note = el('small', '');
      pick.id = `detach-${side}`;
      pick.append(new Option('No detachment', ''), ...DETACHMENTS[side].map(d => new Option(d.name, d.id)));
      pick.value = app.detach[side];
      const describe = () => { note.textContent = DETACHMENTS[side].find(d => d.id === pick.value)?.note || 'The standard deck.'; };
      pick.onchange = () => { app.setDetach(side, pick.value); };
      describe();
      const text = el('span', '', side === 'F' ? 'French' : 'Viet Minh');
      text.append(pick, note);
      label.append(text);
      return label;
    });
    const yomi = el('label', 'detach'), tick = Object.assign(el('input', ''), { type: 'checkbox', id: 'yomi', checked: app.yomi });
    tick.onchange = () => app.setYomi(tick.checked);
    const words = el('span', '', 'Orders (yomi)');
    words.append(el('small', '', 'A secret order for each side at the main effort, once a turn.'));
    yomi.append(tick, words);
    menu.append(yomi, el('small', '', 'Detachments (one a side, or none)'), ...forces, el('small', '', 'Start a new game as'), button('French', () => app.newGame('F')), button('Viet Minh', () => app.newGame('V')),
      button('Cancel', () => app.chooseSide(false)));
    newGame.append(menu);
  }
  // Grouped by what they are for: this turn, playback, then the game and its books.
  const group = (...nodes) => { const g = el('div', 'group'); g.append(...nodes); return g; };
  actions.append(group(end, undo), group(replayMenu(app), autoSkipBox(app, 'auto-skip')),
    group(newGame, button('📒 Record', showRecord), button('📜 Log', () => openBox('logbox')), button('❓ Rules', () => openBox('rulesbox'))));

  const claims = s.points.filter(p => p.claim).map(p => el('b', 'warning',
    `⚠ ${POINTS.find(i => i.id === p.id).name} ${p.claim.side === 'V' ? 'falls' : 'is retaken'} next turn`));
  const alerts = el('div', 'alerts');
  alerts.append(...claims);

  const orders = ordersBar(app);
  document.getElementById('hud').replaceChildren(
    block('who', me === 'F' ? 'French' : 'Viet Minh', num(`${Math.min(s.turn, RULES.turns)}`, `/${RULES.turns}`), el('small', '', 'turn')),
    supply, goal, sky, actions, ...(orders ? [orders] : []), ...(claims.length ? [alerts] : []), sizeToggle(),
  );
  const id = app.selected === null ? null : s.hands[me][app.selected];
  const card = id && CARDS[id];
  const notice = app.notice;
  app.notice = '';
  const second = id && SECONDS[id];
  const hint = app.mode === 'second' && second ? `${second.name}: ${second.text} Click a lit strongpoint.`
    : app.mode === 'works' ? `Burn ${card?.name} for earthworks. Click a lit strongpoint.`
      : card && (weatherBlock(s, id) || card.text || 'click a lit strongpoint to deploy.');
  document.getElementById('message').textContent = s.over ? `${s.over} win.`
    : notice || (card ? `${card.name}: ${hint}` : 'Pick a card, then a lit strongpoint. Your hand is docked at the bottom.');
  if (!card || s.over || app.replay !== null) return;
  // The ways this card can be used.
  const way = (label, title, onclick, cls = '', off = false) => {
    const b = button(label, onclick);
    b.className = `use ${cls}`;
    b.title = title;
    b.disabled = off;
    document.getElementById('message').append(' ', b);
  };
  if (second) {
    const funds = me === 'F' ? s.ammo : s.supply;
    const off = hasSecond(s, me) || funds < RULES.secondCost || !!weatherBlock(s, id);
    way(`⇄ Or: ${second.name.replace(/!$/, '')} (${RULES.secondCost} ${me === 'F' ? 'Ammo' : 'supply'})`,
      hasSecond(s, me) ? 'Only one second ability a turn.' : second.text, () => app.use('second'), app.mode === 'second' ? 'on' : '', off);
  }
  if (s.points.some(p => canWorks(s, me, p))) {
    way('⛏ Burn for trenches', me === 'F' ? 'Once a turn: give up this card for +1 Defence, or repair 1 trench if Defences are full.'
      : 'Once a turn: give up this card for 1 sap step.', () => app.use('works'), app.mode === 'works' ? 'on' : '');
  }
  if (canBurn(s, me)) {
    way(`🔥 Burn for +${me === 'F' ? RULES.burnF + (shortLines(s) ? RULES.shortBurn : 0) : RULES.burnV} ${me === 'F' ? 'Ammo' : 'supply'}`,
      'Once a turn, give up a card for a little Ammo or supply.', () => app.burn(), 'burn');
  }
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
  document.getElementById('hand').style.setProperty('--n', Math.max(2, s.hands[s.me].length));
  document.getElementById('hand').replaceChildren(...s.hands[s.me].map((id, i) => {
    const c = CARDS[id];
    const grounded = weatherBlock(s, id);
    const card = el('button', `c ${c.type} ${app.selected === i ? 'sel' : ''} ${funds < c.cost || grounded ? 'no' : ''} ${grounded ? 'wx' : ''}`);
    card.classList.add(s.me);
    const tag = s.names[s.me][i];
    const mods = conditions(s, id);
    card.innerHTML = badged(id, s.me, c.type === 'unit' ? c : null, c.cost)
      + (grounded ? `<span class="grounded">🌧 ✖ Monsoon</span>` : '')
      + `<b class="cname">${c.name}</b><span class="unitno">${tag.title}</span>`
      + `<span class="badge">${c.type === 'unit' ? (c.hidden ? 'Face-down unit' : 'Unit') : (c.trap ? 'Face-down trap' : 'Action')} · ${doctrine(id)}</span>`
      + (c.text ? `<span class="rule">${emphasize(c.text)}</span>` : '')
      + (SECONDS[id] ? `<span class="or"><b>Or ${SECONDS[id].name.replace(/!$/, '')}:</b> ${SECONDS[id].text}</span>` : '')
      + (mods.length ? `<span class="mods">${mods.map(m => `⚠ ${m}`).join('<br>')}</span>` : '')
      + `<i class="quote">${tag.quote}</i>`;
    if (grounded) {
      card.setAttribute('aria-disabled', 'true');
      card.title = grounded;
      card.onclick = () => app.select(i);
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

// The log and the rules open over the map, so the page itself never scrolls.
function openBox(id) {
  const box = document.getElementById(id);
  box.showModal();
  box.scrollTop = 0;
}
document.querySelectorAll('.panelbox').forEach(box => {
  box.querySelector('[data-close]').onclick = () => box.close();
  box.onclick = e => { if (e.target === box) box.close(); };
});
const closeLog = () => document.getElementById('logbox').close();

function autoSkipBox(app, id) {
  const label = el('label', 'hold autoskip');
  label.title = 'Go straight to your next turn without the step by step playback';
  const tick = Object.assign(el('input', ''), { type: 'checkbox', id, checked: app.autoSkip });
  tick.onchange = () => app.prefer('autoSkip', 'auto-skip', tick.checked);
  label.append(tick, el('span', '', 'Auto-skip'));
  return label;
}

// Pop-up for watching a turn or stepping back through old actions.
function renderBanner(app) {
  const banner = document.getElementById('banner');
  banner.hidden = app.replay === null;
  // The hand steps aside so the map can be watched.
  document.body.classList.toggle('replaying', !banner.hidden);
  if (banner.hidden) return;
  const e = entries[app.replay];
  const colour = /Viet|AI/i.test(e.phase) ? 'var(--v)' : 'var(--f)';
  const icon = el('div', 'icon');
  const kind = PHASE_ICON.find(([test]) => test.test(e.text))?.[1] || 'info';
  icon.innerHTML = `<svg viewBox="0 0 24 24" width="56" height="56" fill="${colour}"><path d="${ICON[kind]}"/></svg>`;
  const body = el('div', 'body');
  const { names, order } = stages(app.state.me);
  const now = order.indexOf(e.stage);
  const french = !!e.data.french;
  const tracker = el('ol', 'stages');
  tracker.append(...order.map((id, i) => {
    const lit = i === now || (french && id === 'ffire');
    const step = el('li', lit ? 'on' : i < now ? 'done' : '', `${i < now && !lit ? '✓' : i + 1} ${names[id]}`);
    if (i === now) step.setAttribute('aria-current', 'step');
    return step;
  }));
  const hold = el('label', 'hold');
  const tick = Object.assign(el('input', ''), { type: 'checkbox', id: 'hold-fire', checked: app.holdFire });
  tick.onchange = () => app.prefer('holdFire', 'hold-fire', tick.checked);
  hold.append(tick, ' Pause at French fire');
  const show = el('label', 'hold');
  const cards = Object.assign(el('input', ''), { type: 'checkbox', id: 'show-cards', checked: app.spotlight });
  cards.onchange = () => app.showCards(cards.checked);
  show.append(cards, ' Card animations');
  const strip = el('div', 'strip');
  strip.append(...POINTS.map(p => el('span', app.focus() === p.id ? 'on' : '', p.name)));
  if (french) body.classList.add('french');
  body.append(tracker, el('small', '', `Turn ${e.turn} · ${e.phase} · step ${e.n + 1}/${entries.length}`), el('div', 'now', e.text), strip,
    button('◀ Back', () => app.step(-1)),
    button(app.timer ? 'Pause' : 'Play', () => (app.timer ? (app.pause(), app.refresh()) : app.waiting ? app.carryOn() : app.play(app.replay, app.end ?? null))),
    Object.assign(button(app.waiting ? 'Next ▶ (French fire)' : 'Next ▶', () => app.step(1)), { className: app.waiting ? 'waiting' : '' }),
    turnButton(app, e.turn, -1, '⏮ Previous turn'),
    turnButton(app, e.turn, 1, 'Next turn ⏭'),
    Object.assign(button('Skip ⏭⏭', () => app.skip()), { className: 'skip', title: 'Jump straight to the board as it is now' }),
    hold, show, autoSkipBox(app, 'auto-skip-banner'));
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
      head.append(button('▶ Replay', () => { closeLog(); app.playTurn(firstOf(t), lastOf(t)); }));
      rows.push(head);
      stage = '';
    }
    if (e.stage !== stage) rows.push(el('div', 'phase', names[(stage = e.stage)] || e.phase));
    const row = el('div', 'row', `${app.replay === e.n ? '▶ ' : ''}#${e.n + 1} ${e.text}`);
    row.dataset.n = e.n;
    row.onclick = () => { closeLog(); app.showEntry(e.n); };
    rows.push(row);
  }
  const box = document.getElementById('log');
  box.replaceChildren(...rows);
  // Jump back to the top whenever something new has happened.
  if (entries.length !== logged) box.scrollTop = 0;
  logged = entries.length;
}

export function renderPanels(app) {
  renderReport(app);
  renderHud(app);
  renderBoard(app);
  renderHand(app);
  renderLog(app);
  renderBanner(app);
}
