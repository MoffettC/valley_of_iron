// The header, the hand, the log and the playback banner.
import { CARDS, KINDS } from '../data/cards.js';
import { RULES, UNITS, TURNS, TRACK, SIEGE_TURNS, LEVELS, SIEGE, FRONTS } from '../data/rules.js';
import { FLAVOUR } from '../data/flavour.js';
import { CARD_LINES, formation } from '../data/history.js';
import * as E from '../game/engine.js';
import { entries } from '../game/logger.js';
import { hideTip, showTip, emphasize, cardView } from './tooltip.js';
import { renderBoard } from './board.js';
import { strikeOn, setStrikeOn } from './anim.js';
import { badged, ICON } from './art.js';
import { renderReport } from './report.js';
import { ordersButton } from './orders.js';
import { showTitle } from './title.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });
const block = (cls, label, ...nodes) => { const box = el('div', `stat ${cls}`); box.append(el('small', 'label', label), ...nodes); return box; };
const chip = (text, tone = '') => el('span', `chip ${tone}`, text);
const num = (value, small) => { const n = el('div', 'big-num', value); if (small) n.append(el('small', '', small)); return n; };

function supplyBlock(s) {
  if (s.me === 'V') {
    const next = E.supplyFor(s.turn + 1);
    const box = block('ammo', 'Supply', num(`${s.supply}`), el('div', 'next', `Refills to ${next}${s.mods.dumps ? ' (+ up to 4 kept by Supply dumps)' : ''} next turn. Unspent supply is lost.`));
    // Hover card: what supply is and what it pays for (owner, 2026-12-29 14:58).
    box.title = `Supply: ${s.supply} now. Each turn it refills to ${RULES.supplyBase} + the turn number (at most ${RULES.supplyCap}): ${next} next turn${s.mods.dumps ? ', plus up to 4 kept by Supply dumps' : ''}. What is not spent is lost.\n\nSpent on: Assault cards (0 to 3, their value; a 0 feint costs ${RULES.feintCost}), new units (Regional infantry ${RULES.recruit.regional}, Main-force ${RULES.recruit.main}, +${RULES.arriveDeep} at an inner front), marching to a neighbouring front (${RULES.marchV}), saps (${RULES.sapCost}, Works −1) and cards (their cost).\n\nAny card can instead be played for its Or line: +${RULES.orSupply} supply.`;
    return box;
  }
  const why = el('div', 'chips');
  const tag = (text, tone, tip) => { const c = chip(text, tone); c.title = tip; return c; };
  why.append(tag(`+${RULES.drop} air drop`, 'good', `Every turn the air drop brings ${RULES.drop} Ammo.`));
  if (E.fHolds(s, 'huguette')) why.append(tag(`+${RULES.airstrip} airstrip (Huguette)`, 'good', `While the French hold Huguette 6 at the end of the airstrip, the drop brings ${RULES.airstrip} more. Lose it and this goes.`));
  else why.append(tag('airstrip lost', 'bad', `Huguette 6 has fallen: the airstrip no longer adds ${RULES.airstrip} to the drop. Retake it to get it back.`));
  if (s.siege >= SIEGE.drop) why.append(tag('−1 Siege level 5', 'bad', `At Siege level ${SIEGE.drop} the flak is so thick that every drop brings 1 less.`));
  if (s.dropCut) why.append(tag(`−${s.dropCut} shot down`, 'bad', `The Viet Minh played Shoot down: the next drop brings ${s.dropCut} less.`));
  const next = el('div', 'next', 'Next air drop ');
  next.append(el('b', '', `${E.dropNext(s)}`));
  // Unit cards left (owner, 2026-12-30 12:20): with RULES.unitsOnceF a French unit card played is gone for good, so the
  // header counts those still to come, in hand or in the deck, out of all there are.
  const units = [];
  if (RULES.unitsOnceF) {
    const all = Object.values(CARDS).filter(c => c.side === 'F' && c.unit && c.count).reduce((n, c) => n + c.count, 0);
    const left = [...s.hands.F, ...s.decks.F].filter(id => CARDS[id]?.unit).length;
    const u = el('div', `next units${left <= 2 ? ' low' : ''}`, 'Unit cards left ');
    u.append(el('b', '', `${left}`), el('small', '', `/${all}`));
    u.title = `French unit cards still to come: ${left} of ${all} (${s.hands.F.filter(id => CARDS[id]?.unit).length} in your hand, the rest in the deck). A unit card played is gone for good: each reinforcement arrives once.`;
    units.push(u);
  }
  const box = block('ammo', 'Ammo', num(`${s.ammo}`, `/${RULES.ammoCap}`), next, ...units, why);
  // Hover card: where Ammo comes from, what limits it and what it pays for (owner, 2026-12-29 14:58).
  const parts = [`${RULES.drop} air drop`, E.fHolds(s, 'huguette') ? `+${RULES.airstrip} airstrip` : 'no airstrip (Huguette 6 lost)', s.siege >= SIEGE.drop ? '−1 Siege level 5' : '', s.dropCut ? `−${s.dropCut} shot down` : '', E.wideDrop(s) > 0 ? `+${E.wideDrop(s)} outer positions all held` : E.wideDrop(s) < 0 ? `−${-E.wideDrop(s)} outer line broken` : ''].filter(Boolean);
  box.title = `Ammo: ${s.ammo} of at most ${RULES.ammoCap}; whatever would take it past ${RULES.ammoCap} is lost.\n\nNext air drop: ${E.dropNext(s)} (${parts.join(', ')}).\n\nSpent on: Reserve cards (1 to 3, their value; the Mobile reserve ${RULES.mobileCost}), digging in (Works +1: ${RULES.digCost} where an Assault card is down this turn, ${RULES.digCostQuiet ?? RULES.digCost} elsewhere), retakes and counter-attacks (1, free inside the same strongpoint), other cards (their cost).\n\nAny card can instead be played for its Or line: +${RULES.orAmmo} Ammo.`;
  return box;
}

// With Claudine as the only Viet Minh way to win (2027-01-01 14:11) the box shows the time left and how close they are.
function claudineBlock(s) {
  const done = Math.min(s.turn, TURNS), left = TURNS - done, steps = E.claudineSteps(s);
  const held = FRONTS.claudine.pos.filter(id => s.points.find(p => p.id === id).owner === 'F').length;
  const bar = el('div', 'trackbar');
  bar.innerHTML = `<i class="side v" style="flex:0 0 ${(done / TURNS) * 100}%;border-radius:6px 0 0 6px"></i><i class="side f" style="flex:1;border-radius:0 6px 6px 0"></i><b class="mark" style="left:${(done / TURNS) * 100}%"></b>`;
  const near = !held ? 'Claudine has fallen' : E.active(s, 'claudine') ? `Claudine is under threat: ${held} of 2 positions held` : `Viet Minh are ${steps} position${steps === 1 ? '' : 's'} from Claudine`;
  const box = block('goal', 'Hold the command post', el('div', 'goal-line', left ? `${left} turn${left === 1 ? '' : 's'} after this one` : 'The last turn'), bar,
    el('div', 'goal-line alt', near));
  box.title = `The Viet Minh win only by taking both Claudine positions. If Claudine still holds at the end of turn ${TURNS}, the French win.`;
  return box;
}

// The tug-of-war track, drawn with the start in the middle (owner, 2026-12-29 15:50): the right end is the Viet Minh's
// outright win, the left end as far again on the French side. Blue and red meet at the line that decides the battle
// after the last turn; a faint tick marks where the marker started.
function trackBlock(s) {
  if (RULES.claudineOnly) return claudineBlock(s);
  const hi = TRACK.win, lo = TRACK.start - (TRACK.win - TRACK.start), at = Math.max(lo, Math.min(hi, s.track));
  const pct = v => ((v - lo) / (hi - lo)) * 100;
  const bar = el('div', 'trackbar');
  const line = TRACK.line || 0;
  bar.innerHTML = `<i class="side f" style="width:${pct(line)}%"></i><i class="side v"></i><i class="start" style="left:${pct(TRACK.start)}%"></i><b class="mark" style="left:${pct(at)}%"></b>`;
  const scoring = `Scoring. Towards the Viet Minh: an outer position taken ${TRACK.outer}, an inner position ${TRACK.inner}, an Isabelle position ${TRACK.cut}, Claudine 5 ${TRACK.claudine5}, each French unit destroyed ${TRACK.frenchUnit} (not reinforcements played from cards). Towards the French: ${TRACK.vietUnits === 1 ? 'each Viet Minh unit destroyed 1' : `every ${TRACK.vietUnits} Viet Minh units destroyed 1`}, and a position retaken takes its value back${TRACK.quiet ? `; a turn with no position lost ${TRACK.quiet}` : ''}.`;
  const rule = `The marker starts in the middle of the bar, ${(TRACK.line || 0) - TRACK.start} spaces short of the line where blue meets red. The Viet Minh win at once if it reaches the right end (${TRACK.win - TRACK.start} spaces from the start) or if both Claudine positions fall. After turn ${TURNS}, whoever's colour the marker is on wins (exactly on the line: French).`;
  const d = s.track - line;
  const lead = d < 0 ? `French ahead by ${-d}` : d > 0 ? `Viet Minh ahead by ${d}` : 'Level (French hold the line)';
  const box = block('goal', 'Victory track', el('div', 'goal-line', lead), bar,
    el('div', 'goal-line alt', `Red: the Viet Minh lead · right end: they win at once`));
  box.title = `${rule}\n\n${scoring}`;
  return box;
}

function siegeBlock(s) {
  const next = SIEGE_TURNS.find(t => t > s.turn);
  // What each level does, the ones in force lit (owner, 2026-12-29 14:38: the map's siege panel folded in here).
  const level = E.siegeNow(s), steps = el('div', 'siege-steps');
  for (const [at, text, tip] of [[SIEGE.artillery, 'artillery +1', 'Viet Minh artillery damage +1'], [SIEGE.air, 'air −1', 'French air cards do 1 less'], [SIEGE.drop, 'drop −1', 'the air drop brings 1 less Ammo']]) {
    const step = el('span', level >= at ? 'on' : '', `${at}: ${text}`);
    step.title = `At level ${at}: ${tip}${level >= at ? ' (in force now)' : ''}.`;
    steps.append(step);
  }
  const box = block('sky-stat', 'Siege', el('div', 'mid-text', `💣 Level ${s.siege}/5${level !== s.siege ? ` (counts ${level})` : ''}`), steps,
    el('small', level >= SIEGE.artillery ? 'flak-warn' : '', next ? `Rises on turn ${next}` : 'At its peak'),
    ...(s.batteries?.length ? [el('small', 'flak-warn', `💥 Mountain guns: ${E.gunsIn(s).fired === s.turn ? 'fired this turn' : 'ready to fire'}`)]
      : s.stats?.batteriesLost ? [el('small', '', '💥 Mountain guns destroyed')] : []));
  box.title = `Siege level ${s.siege}/5${level !== s.siege ? `, counting as ${level} after Counter-battery` : ''}. Rises on turns ${SIEGE_TURNS.join(', ')} of ${TURNS}.\n\nAt ${SIEGE.artillery}: Viet Minh artillery +1.\nAt ${SIEGE.air}: French air −1.\nAt ${SIEGE.drop}: air drop −1.${s.batteries?.length ? '\n\nMountain guns: once a turn, free, Works −1 at an attacked position and the next one of that strongpoint, and 1 French Ammo. They cannot be silenced for a turn, only destroyed: Napalm, B-26 or 105mm fire on their staging area, or Counter-battery (which fails against Hidden batteries).' : ''}\n\nNext draw: French see ${RULES.offer}, keep ${RULES.keep}; Viet Minh draw ${RULES.drawV}.`;
  return box;
}

// The replay pop-out in the header.
const turns = () => [...new Set(entries.map(e => e.turn))].filter(t => t > 0);
const firstOf = turn => entries.findIndex(e => e.turn === turn);
const lastOf = turn => entries.findLastIndex(e => e.turn === turn);
let appForPop;

const compactSaved = () => { try { return localStorage.getItem('hud-compact') === '1'; } catch { return false; } };
document.body.classList.toggle('compact-hud', compactSaved());
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--hud-h', `${Math.ceil(e.target.offsetHeight)}px`)).observe(document.getElementById('hud'));
function sizeToggle() {
  const label = on => (on ? '▾ Bigger header' : '▴ Smaller header');
  const toggle = button(label(document.body.classList.contains('compact-hud')), () => {
    const on = document.body.classList.toggle('compact-hud');
    toggle.textContent = label(on);
    try { localStorage.setItem('hud-compact', on ? '1' : '0'); } catch { /* private window */ }
  });
  return toggle;
}

// Game ▸ Replay: every replay and playback setting in one place (owner, 2026-12-30 08:41): play turns out or skip
// straight to the results, the speed, the playback controls while a turn plays, and the turns to watch again.
function replaySection(app) {
  const box = el('div', 'menu-replay');
  const on = Object.assign(el('label', 'menu-check'), { title: 'Each turn plays out on the map before its results. Off: straight to the results (Always skip).' });
  const tick = Object.assign(el('input', ''), { type: 'checkbox', id: 'menu-autoplay', checked: app.autoPlay });
  tick.onchange = () => app.setAutoPlay(tick.checked);
  on.append(tick, el('span', '', 'Play each turn out'));
  const strike = Object.assign(el('label', 'menu-check'), { title: 'Your card plays: the card lifts out of your hand, a panel at the top plays a 2-second scene, then the effect lands on the map. A click or Esc rushes it.' });
  strike.append(Object.assign(el('input', ''), { type: 'checkbox', id: 'menu-strike', checked: strikeOn(), onchange: e => setStrikeOn(e.target.checked) }), el('span', '', 'Animate my card plays'));
  const speed = speedRow(app);
  const list = el('div', 'turns');
  list.append(...turns().reverse().map(t => button(`Turn ${t}`, () => { app.gameOpen = false; app.playTurn(firstOf(t), lastOf(t)); })));
  if (!list.children.length) list.append(el('small', '', 'Nothing to replay yet.'));
  box.append(el('b', 'menu-sub', '⟲ Replay'), on, strike, speed);
  if (app.replay !== null && !app.barOpen) box.append(button('🎬 Show playback controls', () => { app.gameOpen = false; app.openBar(); }));
  box.append(el('small', 'menu-note', 'Watch a turn again'), list, el('small', 'menu-note', 'While a turn plays: Esc skips, Space pauses.'));
  return box;
}

// One Game menu for the things used now and then: new game, log, rules, header size (owner, 2026-12-29 14:28).
function gameMenu(app, newGame) {
  const wrap = el('div', 'replay-pop game-pop');
  const toggle = button('☰ Game ▾', () => { app.gameOpen = !app.gameOpen; app.replayOpen = false; app.refresh(); });
  toggle.setAttribute('aria-expanded', String(!!app.gameOpen));
  wrap.append(toggle);
  if (app.gameOpen) {
    const menu = el('div', 'pop'), head = el('div', 'head');
    head.append(el('b', '', 'Game'), button('×', () => { app.gameOpen = false; app.refresh(); }));
    const close = fn => () => { app.gameOpen = false; fn(); app.refresh(); };
    menu.append(head, button('New game…', close(() => showTitle(app))), replaySection(app), button('📜 Log', close(() => { openBox('logbox'); renderLog(app); })), button('❓ Rules', close(() => openBox('rulesbox'))), sizeToggle(),
      Object.assign(button(document.body.classList.contains('arranging') ? '✓ Done moving strongpoints' : '✥ Move strongpoints', close(() => document.dispatchEvent(new Event('arrange-toggle')))), { title: 'Drag the strongpoints and staging areas to new places on the map (a development tool). The positions are saved to src/data/layout.json.' }));
    wrap.append(menu);
  }
  wrap.append(newGame);
  return wrap;
}
document.addEventListener('click', e => { if (!e.target.closest?.('.game-pop') && appForPop?.gameOpen) { appForPop.gameOpen = false; appForPop.refresh(); } });

function turnBar(...buttons) {
  let bar = document.getElementById('turnbar');
  if (!bar) { bar = Object.assign(el('div', 'actions-turn'), { id: 'turnbar' }); document.body.append(bar); }
  bar.replaceChildren(...buttons);
}
function openBox(id) { const box = document.getElementById(id); box.showModal(); box.scrollTop = 0; }

function renderHud(app) {
  const s = app.state, me = s.me;
  appForPop = app;
  const actions = el('div', 'actions');
  const end = app.replay !== null ? button('Back to live', () => app.showEntry(null))
    : s.over ? button('📜 Battle report', () => app.report(true)) : button('End turn ▶', () => app.endTurn());
  end.className = 'primary';
  const undo = button(`↶ Undo${app.history.length ? ` (${app.history.length})` : ''}`, () => app.undo());
  undo.disabled = !app.history.length || app.replay !== null || !!s.over;
  undo.title = 'Take back your last move this turn (Ctrl+Z). Drawing cards cannot be undone.';
  const newGame = el('div', 'new-game');
  if (app.choosing) {
    const menu = el('div', 'side-menu');
    const level = el('label', 'detach'), pick = Object.assign(el('select', ''), { id: 'level' });
    pick.append(...Object.entries(LEVELS).map(([key, l]) => new Option(l.name, key)));
    pick.value = app.level;
    pick.onchange = () => app.setLevel(pick.value);
    const words = el('span', '', 'Computer');
    words.append(pick, el('small', '', 'Regular lets some chances go by, as a person would. Veteran takes nearly every one it sees.'));
    level.append(words);
    menu.append(level, el('small', '', 'Start a new game as'), button('French', () => app.newGame('F')), button('Viet Minh', () => app.newGame('V')), button('Cancel', () => app.chooseSide(false)));
    newGame.append(menu);
  }
  const group = (...nodes) => { const g = el('div', 'group'); g.append(...nodes); return g; };
  turnBar(end, undo);
  const effort = ordersButton(app);
  actions.append(...(effort ? [group(effort)] : []), group(gameMenu(app, newGame)));
  document.getElementById('hud').replaceChildren(
    block('who', 'Turn', num(`${Math.min(s.turn, TURNS)}`, `/${TURNS}`), el('small', '', me === 'F' ? 'French' : 'Viet Minh')),
    supplyBlock(s), trackBlock(s), siegeBlock(s), actions);
  const id = app.selected === null ? null : s.hands[me][app.selected];
  const notice = app.notice;
  document.getElementById('message').textContent = s.over ? `${s.over.winner === 'F' ? 'The French' : 'The Viet Minh'} win.`
    : notice || (app.moving ? 'Click a lit position to move there (Esc to cancel).' : id ? `${CARDS[id].name}: ${CARDS[id].target ? 'click a lit position to play it, or use the panel on the right.' : 'play it from the panel on the right.'}` : '');
}

function dockToggle(app) {
  const b = document.getElementById('hand-toggle'), s = app.state;
  b.textContent = `${document.body.classList.contains('hand-hidden') ? '▲ Show' : '▼ Hide'} hand (${s.hands[s.me].length})`;
  b.onclick = () => { document.body.classList.toggle('hand-hidden'); dockToggle(app); };
}

// How many of this card the deck holds, how many have been played this battle, how many are still to come.
export function deckLine(s, side, id) {
  const d = E.deckCount(s, side, id);
  return `<span class="deckline" title="${d.copies} in your deck. ${d.played} played so far this battle. ${d.toDraw} still in the draw pile ${side === 'F' && RULES.reshuffleF === false ? '(a French card played or cashed is gone for good)' : '(played cards are shuffled back when it runs out)'}.">`
    + `🂠 ${d.copies} in deck · ${d.played} played · ${d.toDraw} left to draw</span>`;
}
// The same, short, in the corner of the picture: played so far out of the copies in the deck.
export function deckBadge(s, side, id) {
  const d = E.deckCount(s, side, id);
  return `<em class="ic decks" title="${d.played} of the ${d.copies} in your deck played so far; ${d.toDraw} left to draw">${d.played}/${d.copies}</em>`;
}

function renderHand(app) {
  dockToggle(app);
  const s = app.state, me = s.me, have = E.funds(s, me);
  const hand = document.getElementById('hand');
  hand.style.setProperty('--n', Math.max(2, s.hands[me].length));
  const old = [...hand.children];
  const cards = s.hands[me].map((id, i) => {
    const c = CARDS[id], u = c.unit && UNITS[c.unit];
    const cls = `c ${c.kind === 'unit' ? 'unit' : 'action'} ${me} ${app.selected === i ? 'sel' : ''} ${have < E.costOf(s, id) ? 'no' : ''}`;
    const html = badged(c.art, me, u ? { atk: u.str, hp: u.hp } : null, E.costOf(s, id), c.kind === 'unit' ? ['♟', 'Unit'] : ['★', KINDS[c.kind]], c.name)
      + deckBadge(s, me, id) + `<b class="cname">${c.name}</b><span class="badge">${KINDS[c.kind]}${c.units ? ` · ${c.units} units` : ''}</span>`
      + `<span class="rule">${emphasize(c.text)}</span>`
      + (c.noCash ? '' : `<span class="or"><b>Or:</b> ${me === 'V' && !RULES.orSupply ? 'discard' : `+${me === 'F' ? RULES.orAmmo : RULES.orSupply} ${E.money(me)}`}</span>`)
      + deckLine(s, me, id)
      // The historical unit this card brings next (history.js ROSTER), then a line of history.
      + (c.unit && formation(c.unit, s.names?.[c.unit] || 0) ? `<span class="next-unit">Next to arrive: ${formation(c.unit, s.names?.[c.unit] || 0)}</span>` : '')
      + (CARD_LINES[id] || FLAVOUR[id] || FLAVOUR[c.art] ? `<i class="quote">${CARD_LINES[id] || FLAVOUR[id] || FLAVOUR[c.art]}</i>` : '');
    let card = old[i];
    if (!card || card.drawn !== html) { card = el('button', cls); card.innerHTML = card.drawn = html; }
    else if (card.className !== cls) card.className = cls;
    card.onclick = () => app.select(i);
    card.onmouseenter = e => showTip(cardView(id), e);
    card.onmouseleave = hideTip;
    return card;
  });
  // Only the places that changed are touched.
  cards.forEach((card, i) => { if (hand.children[i] !== card) hand.insertBefore(card, hand.children[i] || null); });
  while (hand.children.length > cards.length) hand.lastChild.remove();
}

let logged = 0;
function renderLog(app) {
  // Hundreds of rows by mid-game: built when the log is opened, not on every click.
  if (!document.getElementById('logbox').open) return;
  const rows = [];
  let turn = -1;
  for (const e of [...entries].reverse()) {
    if (e.turn !== turn) {
      const head = el('h2', '', e.turn ? `Turn ${(turn = e.turn)}` : 'Setup'), t = e.turn;
      turn = e.turn;
      if (t) head.append(button('▶ Replay', () => { document.getElementById('logbox').close(); app.playTurn(firstOf(t), lastOf(t)); }));
      rows.push(head);
    }
    const row = el('div', 'row', `${app.replay === e.n ? '▶ ' : ''}#${e.n + 1} [${e.phase}] ${e.text}`);
    row.onclick = () => { document.getElementById('logbox').close(); app.showEntry(e.n); };
    rows.push(row);
  }
  const box = document.getElementById('log');
  box.replaceChildren(...rows);
  if (entries.length !== logged) box.scrollTop = 0;
  logged = entries.length;
}

// Playback speed buttons: half, normal, double.
function speedRow(app) {
  const row = el('span', 'speeds');
  row.append(el('small', '', 'Speed'), ...[[0.5, '½×'], [1, '1×'], [2, '2×']].map(([x, label]) => {
    const b = button(label, () => app.setSpeed(x));
    b.className = app.speed === x ? 'on' : '';
    b.setAttribute('aria-pressed', String(app.speed === x));
    return b;
  }));
  return row;
}

// The playback in plain stages, in the order they play (owner, 2026-12-29 22:55): the battle of the turn just ended,
// the next turn starting, the other side's moves, then back to you. Each log entry falls in one stage.
const NAME = { F: 'French', V: 'Viet Minh' };
const stageOf = (x, me) => x.phase === 'Reveal' || x.phase === 'Combat' ? 'battle'
  : ['Plan', 'Commit', 'Draw'].includes(x.phase) && x.data.side ? (x.data.side === me ? 'you' : 'them') : 'start';
const stageName = (k, me, turn) => ({ battle: `⚔ Battle · turn ${turn}`, start: `Turn ${turn} begins`, them: `${NAME[me === 'F' ? 'V' : 'F']} moves`, you: 'Your moves' })[k];
// The stages this playback goes through: [{ k, turn, first, last }], next to each other ones merged.
function stagesOf(app) {
  const me = app.state.me, from = app.from ?? app.replay, to = app.end ?? entries.length - 1, out = [];
  for (let i = from; i <= to; i++) {
    const x = entries[i];
    if (!x || x.data.debug) continue;
    const k = stageOf(x, me), last = out.at(-1);
    if (last && last.k === k && last.turn === x.turn) last.last = i; else out.push({ k, turn: x.turn, first: i, last: i });
  }
  return out;
}
const KIND = [[/destroyed/, 'dead'], [/falls|retake/, 'fall'], [/Attack \d+ against/, 'fight'], [/dig|sap/, 'dig'], [/Reveal/, 'hid']];
// The playback bar (2026-12-29 22:05, streamlined): one strip with the controls, the turn's steps as a timeline of
// dots you can click, and the speed; under it one line saying what is happening now.
const DOT = [[/destroyed/, 'dead'], [/falls|fell|retake|Captured|Retaken/i, 'fall'], [/Attack \d+ against|assault/i, 'fight'], [/dig|sap/i, 'dig'],
  [/air drop|Air drop|B-26|Napalm|Bearcat|strafing/i, 'air'], [/barrage|Katyusha|shell|guns/i, 'shell'], [/Reveal/, 'hid']];
const dotKind = e => DOT.find(([t]) => t.test(e.text))?.[1] || 'info';
// The card that names a new stage of the playback, at the top of the map; it goes by itself.
function stageCard(text, kind, i, n) {
  let card = document.getElementById('stage-card');
  if (!card) { card = el('div', ''); card.id = 'stage-card'; card.setAttribute('role', 'status'); document.body.append(card); }
  card.className = `stage-${kind}`;
  card.replaceChildren(el('b', '', text), el('small', '', `${i + 1} of ${n} · then your turn`));
  card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
}
function renderBanner(app) {
  const banner = document.getElementById('banner');
  banner.hidden = app.replay === null;
  document.body.classList.toggle('replaying', !banner.hidden);
  if (banner.hidden) { document.getElementById('stage-card')?.remove(); return; } // skipped or over: no stage card left behind
  // While a turn plays out by itself the bar stays out of the way altogether (owner, 2026-12-29 22:57): the map says
  // what is happening (a card at each new stage, a caption at each step), and the header's playback button opens the
  // bar for speed, stepping or skipping. Esc skips, Space pauses.
  if (!app.barOpen) {
    const st = stagesOf(app), at = st.find(x => app.replay >= x.first && app.replay <= x.last);
    const key = at ? `${at.k}${at.turn}` : null;
    if (key && key !== app.stageShown) { app.stageShown = key; stageCard(stageName(at.k, app.state.me, at.turn || 1), at.k, st.indexOf(at), st.length); }
    banner.hidden = true;
    return;
  }
  const e = entries[app.replay];
  const side = e.data.side === 'V' || /Viet/.test(e.text.slice(0, 12)) ? 'V' : 'F';
  const colour = side === 'V' ? 'var(--v)' : 'var(--f)';
  // The stages, as chips in the order they play: done, now, to come, and last your own turn. A chip jumps there.
  const me = app.state.me, stages = stagesOf(app);
  const now = stages.findIndex(x => app.replay >= x.first && app.replay <= x.last);
  const steps = el('ol', 'pb-steps');
  steps.append(...stages.map((x, i) => {
    const li = el('li', `${x.k}${i === now ? ' on' : i < now ? ' done' : ''}`);
    li.append(Object.assign(button(stageName(x.k, me, x.turn || 1), () => app.jump(x.first)), { title: 'Jump to the start of this stage' }));
    return li;
  }), el('li', 'mine', 'Your turn'));
  // Controls.
  const playing = !!app.timer;
  const ctl = el('div', 'pb-ctl');
  const back = button('⏮', () => app.step(-1)), go = button(playing ? '⏸' : '▶', () => (playing ? (app.pause(), app.refresh()) : app.play(app.replay, app.end ?? null))), next = button('⏭', () => app.step(1));
  back.title = 'Back a step'; go.title = playing ? 'Pause' : 'Play'; next.title = 'Next step';
  back.setAttribute('aria-label', 'Back a step'); go.setAttribute('aria-label', playing ? 'Pause' : 'Play'); next.setAttribute('aria-label', 'Next step');
  go.className = 'pb-go';
  ctl.append(back, go, next);
  // The timeline: one dot for each step of this turn, coloured by what happened.
  const line = el('div', 'pb-line');
  // Only the steps this playback plays, with a gap between stages.
  const lo = stages[0]?.first ?? app.replay, hi = stages.at(-1)?.last ?? app.replay;
  const these = entries.map((x, i) => [x, i]).filter(([x, i]) => i >= lo && i <= hi && !x.data.debug);
  line.append(...these.map(([x, i]) => {
    const dot = button('', () => app.jump(i));
    if (stages.some(st => st.first === i && st !== stages[0])) dot.classList.add('gap');
    dot.className = `dot ${dotKind(x)}${i === app.replay ? ' now' : i < app.replay ? ' past' : ''}${dot.classList.contains('gap') ? ' gap' : ''}`;
    dot.title = x.text.slice(0, 140);
    dot.setAttribute('aria-label', `Step ${i + 1}: ${x.text.slice(0, 80)}`);
    return dot;
  }));
  const speed = speedRow(app);
  const skip = Object.assign(button('Skip ⏭⏭', () => app.skip()), { className: 'skip', title: 'Jump straight to the board as it is now' });
  const row = el('div', 'pb-row');
  row.append(steps, ctl, line, speed, skip);
  if (app.afterPlay) row.append(Object.assign(button('Always skip', () => app.setAutoPlay(false)), { className: 'always', title: 'Stop playing turns out: go straight to the results from now on. Switch it back on under Game ▸ Replay.' }));
  // What is happening now.
  const cap = el('div', 'pb-cap');
  const icon = el('span', 'icon');
  icon.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="${colour}"><path d="${ICON[KIND.find(([t]) => t.test(e.text))?.[1] || 'info'] || ICON.info}"/></svg>`;
  const stage = stages[now];
  cap.append(icon, el('div', 'now', e.text), el('small', '', `${stage ? stageName(stage.k, me, stage.turn || 1) : `Turn ${e.turn}`} · step ${these.findIndex(([, i]) => i === app.replay) + 1} of ${these.length}`));
  // Folds the bar back to the small chip (it keeps playing).
  const fold = button('▾', () => { app.barOpen = false; app.refresh(); });
  fold.className = 'pb-fold';
  fold.title = 'Fold the playback bar away (it keeps playing)';
  fold.setAttribute('aria-label', fold.title);
  row.append(fold);
  const body = el('div', 'body');
  body.append(row, cap);
  banner.style.borderColor = colour;
  banner.className = `pb side-${side}`;
  banner.replaceChildren(body);
  // Keep the step that is playing in view on the timeline.
  const at = line.querySelector('.now');
  if (at) requestAnimationFrame(() => { line.scrollLeft = at.offsetLeft - line.clientWidth / 2; });
}

export function renderPanels(app) {
  renderReport(app);
  renderHud(app);
  renderBoard(app);
  renderHand(app);
  renderLog(app);
  renderBanner(app);
}
