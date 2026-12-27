import { CARDS, DETACHMENTS, STRATEGIES, strategyOf } from '../data/cards.js';
import { score } from '../game/score.js';
import { doctrine } from '../data/doctrines.js';
import { conditions } from '../game/matchup.js';
import { POINTS, RULES, GAMBLE, isHQ } from '../data/strongpoints.js';
import { vietSupply, vietDraw, holds } from '../game/state.js';
import { entries } from '../game/logger.js';
import { ammoForecast } from '../game/preview.js';
import { canDrop, ODDS } from '../game/gamble.js';
import { hideTip, showTip, emphasize } from './tooltip.js';
import { weatherBlock, flakLevel, airCut, dropCut } from '../game/effects.js';
import { renderBoard } from './board.js';
import { badged, ICON } from './art.js';
import { renderReport } from './report.js';
import { ordersButton } from './orders.js';
import { showRecord } from './record.js';

import { SECONDS } from '../data/seconds.js';
import { LEVELS } from '../game/level.js';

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
    const drop = button('', () => app.gamble('drop'));
    drop.innerHTML = `<b>🎲 Night drop</b><small>${GAMBLE.drop.cost} Ammo · gamble</small>`;
    drop.className = 'gamble';
    drop.title = `Gamble, one a turn. ${ODDS.drop()}`;
    nodes.push(drop);
  }
  return block('ammo', 'Ammo', ...nodes);
}

const turns = () => [...new Set(entries.map(e => e.turn))];
const firstOf = turn => entries.findIndex(e => e.turn === turn);
const lastOf = turn => entries.findLastIndex(e => e.turn === turn);

// One button in the header; the turns and the playback settings pop out under it.
function replayPop(app) {
  const wrap = el('div', 'replay-pop');
  const toggle = button('⟲ Replay ▾', () => { app.replayOpen = !app.replayOpen; app.choosing = false; app.refresh(); });
  toggle.setAttribute('aria-expanded', String(!!app.replayOpen));
  wrap.append(toggle);
  if (!app.replayOpen) return wrap;
  const close = () => { app.replayOpen = false; app.refresh(); };
  const menu = el('div', 'pop'), head = el('div', 'head'), list = el('div', 'turns');
  const shut = button('×', close);
  shut.setAttribute('aria-label', 'Close');
  head.append(el('b', '', 'Replay a turn'), shut);
  const watching = app.replay === null ? null : entries[app.replay].turn;
  list.append(...turns().reverse().map(t => {
    const b = button(`Turn ${t}`, () => { app.replayOpen = false; app.playTurn(firstOf(t), lastOf(t)); });
    if (t === watching) b.className = 'on';
    return b;
  }));
  if (!list.children.length) list.append(el('small', '', 'Nothing to replay yet.'));
  menu.append(head, list, speedMenu(app, 'speed'), autoSkipBox(app, 'auto-skip'));
  if (watching !== null) menu.append(button('Back to live', () => { app.replayOpen = false; app.showEntry(null); }));
  wrap.append(menu);
  return wrap;
}
// A click anywhere else, or Esc, puts the pop-out away.
let appForPop;
const shutPop = () => { if (appForPop?.replayOpen) { appForPop.replayOpen = false; appForPop.refresh(); } };
document.addEventListener('click', e => { if (!e.target.closest?.('.replay-pop')) shutPop(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') shutPop(); });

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
  const hq = s.points.filter(p => isHQ(p.id)), lost = hq.filter(p => p.owner === 'V').length;
  const vp = score(s);

  const supply = me === 'F' ? ammoBlock(s, app)
    : block('ammo', 'Supply', num(`${s.supply}`), el('div', 'next', `Refills to ${vietSupply(next)} next turn (unspent supply is lost)`));
  const goal = block('goal', 'Victory',
    el('div', `goal-line ${lost ? 'done' : ''}`, `${lost === hq.length ? '✔' : '✖'} Claudine lost ${lost}/${hq.length}`),
    el('div', 'goal-line', `Points: French ${vp.F} · Viet Minh ${vp.V}`),
    el('div', 'goal-line alt', `All of Claudine wins at once; otherwise points at turn ${RULES.turns}, ties to the French`));
  goal.title = [...vp.lines.F.map(([t, n]) => `French +${n}: ${t}`), ...vp.lines.V.map(([t, n]) => `Viet Minh +${n}: ${t}`)].join('\n');
  const level = flakLevel(s), cut = airCut(s);
  const sky = block('sky-stat', 'Weather', el('div', 'mid-text', SKY_NOTE[s.weather]),
    el("small", cut ? "flak-warn" : "", `Flak ${level}/${RULES.flakMax}${cut ? `: air strikes −${cut}${dropCut(s) ? ', drops −1' : ''}` : ''}`),
    el('small', (s.guns || 0) >= 3 ? 'flak-warn' : '', `Viet Minh guns ${s.guns || 0}/${RULES.gunsMax}`),
    ...(s.offensive >= s.turn ? [el('small', 'flak-warn', s.offensive === s.turn ? `General offensive: every assault +${RULES.offensiveBonus} this turn` : 'General offensive announced for next turn')] : []),
    el('small', '', `Enemy plan: ${s.aiPlan || 'unknown'}`),
    el('small', '', `Next draw: French see ${RULES.offer + (holds(s, 'annemarie') ? 1 : 0)}, keep ${RULES.keep}; Viet Minh ${vietDraw(next)}`));

  appForPop = app;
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
    const level = el('label', 'detach'), sharp = Object.assign(el('select', ''), { id: 'level' }), told = el('small', '', LEVELS[app.level].note);
    sharp.append(...Object.entries(LEVELS).map(([key, l]) => new Option(l.name, key)));
    sharp.value = app.level;
    sharp.onchange = () => app.setLevel(sharp.value);
    const rank = el('span', '', 'Computer');
    rank.append(sharp, told);
    level.append(rank);
    menu.append(level, yomi, el('small', '', 'Detachments (one a side, or none)'), ...forces, el('small', '', 'Start a new game as'), button('French', () => app.newGame('F')), button('Viet Minh', () => app.newGame('V')),
      button('Cancel', () => app.chooseSide(false)));
    newGame.append(menu);
  }
  // Grouped by what they are for: this turn, playback, then the game and its books.
  const group = (...nodes) => { const g = el('div', 'group'); g.append(...nodes); return g; };
  turnBar(end, undo);
  const effort = ordersButton(app);
  actions.append(...(effort ? [group(effort)] : []), group(replayPop(app)),
    group(newGame, button('📒 Record', showRecord), button('📜 Log', () => openBox('logbox')), button('❓ Rules', () => openBox('rulesbox'))));

  const claims = s.points.filter(p => p.claim).map(p => el('b', 'warning',
    `⚠ ${POINTS.find(i => i.id === p.id).name} ${p.claim.side === 'V' ? 'falls' : 'is retaken'} next turn`));
  const alerts = el('div', 'alerts');
  alerts.append(...claims);

  document.getElementById('hud').replaceChildren(
    block('who', 'Turn', num(`${Math.min(s.turn, RULES.turns)}`, `/${RULES.turns}`), el('small', '', me === 'F' ? 'French' : 'Viet Minh')),
    supply, goal, sky, actions, ...(claims.length ? [alerts] : []), sizeToggle(),
  );
  const id = app.selected === null ? null : s.hands[me][app.selected];
  const card = id && CARDS[id];
  const notice = app.notice;
  app.notice = '';
  const second = id && SECONDS[id];
  // Says which of the card's effects a click on a strongpoint will use. The choice is made in the list (actions.js).
  const will = app.mode === 'second' && second ? `${second.name.replace(/!$/, '')}: ${second.text}`
    : app.mode === 'works' ? 'burn it for earthworks.'
      : card && (weatherBlock(s, id) || `${card.type === 'unit' ? 'deploy it. ' : 'play it. '}${card.text || ''}`);
  document.getElementById('message').textContent = s.over ? `${s.over} win.`
    : notice || (card ? `${card.name}, will ${app.mode === 'play' ? '' : 'instead '}${will} Click a lit strongpoint.`
      : '');
}

// End turn and Undo sit by themselves in the bottom right corner.
function turnBar(...buttons) {
  let bar = document.getElementById('turnbar');
  if (!bar) {
    bar = Object.assign(el('div', 'actions-turn'), { id: 'turnbar' });
    document.body.append(bar);
  }
  bar.replaceChildren(...buttons);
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
      + (strategyOf(id) && s.me === 'F' ? `<span class="strat ${strategyOf(id)}" title="Play a second ${STRATEGIES[strategyOf(id)].name} card this turn: ${STRATEGIES[strategyOf(id)].bonus}.">${STRATEGIES[strategyOf(id)].icon} ${STRATEGIES[strategyOf(id)].name}${s.tagTurn === s.turn && s.tags?.[strategyOf(id)] ? ' · bonus ready' : ''}</span>` : '')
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

// How fast the end of turn plays out.
function speedMenu(app, id) {
  const label = el('label', 'hold speed');
  label.title = 'How fast the step by step playback and its animations run';
  const menu = Object.assign(el('select', ''), { id });
  menu.append(...[0.5, 1, 1.5, 2, 3, 4].map(n => new Option(`${n}×`, n)));
  menu.value = app.speed;
  menu.onchange = () => app.setSpeed(Number(menu.value));
  label.append(el('span', '', 'Speed'), menu);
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
    speedMenu(app, 'speed-banner'), hold, show, autoSkipBox(app, 'auto-skip-banner'));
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
