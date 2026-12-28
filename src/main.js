// The app: holds the game, takes the player's clicks and hands them to the engine, then redraws.
import { newGame, endTurn } from './game/flow.js';
import * as E from './game/engine.js';
import { entries, save, resetLog, rewind, getStage } from './game/logger.js';
import { LEVELS } from './data/rules.js';
import { CARDS } from './data/cards.js';
import { POINTS, STORIES, groupOf } from './data/strongpoints.js';
import { showTip, hideTip } from './ui/tooltip.js';
import { renderPanels } from './ui/panel.js';
import { showOffer } from './ui/offer.js';
import { showResults } from './ui/results.js';

const levelBefore = () => { try { const v = localStorage.getItem('level'); return LEVELS[v] ? v : 'regular'; } catch { return 'regular'; } };

const app = {
  state: null,
  level: levelBefore(),
  selected: null, // the card picked from the hand
  choice: null, // how a two-way card is used (Artillery barrage: damage or Works)
  moving: null, // { id, side, index }: a unit waiting to be told where to march
  picked: null, // the position whose actions are listed beside the map
  replay: null, // log entry being viewed, or null for the live game
  timer: null,
  speed: 1,
  history: [], // what Undo goes back to, one per action this turn
  choosing: false,
  reportOpen: false,
  replayOpen: false,
  notice: '',

  setLevel(name) {
    this.level = name;
    try { localStorage.setItem('level', name); } catch { /* not kept */ }
    this.refresh();
  },
  chooseSide(open) { this.choosing = open; this.refresh(); },
  report(open) { this.reportOpen = open; this.refresh(); },

  newGame(side) {
    this.pause();
    resetLog();
    const enemy = side === 'F' ? 'V' : 'F', k = LEVELS[this.level][enemy];
    this.state = newGame(side, { skill: { F: k, V: k } });
    this.selected = this.replay = this.moving = this.picked = null;
    this.history = [];
    this.choosing = this.reportOpen = false;
    save(this.state);
    this.refresh();
  },

  // Runs one action. On success it can be taken back, unless it drew cards (they have been seen).
  run(fn) {
    if (this.replay !== null || this.state.over) return '';
    this.notice = '';
    const before = { state: structuredClone(this.state), n: entries.length, stage: getStage() };
    const error = fn(this.state);
    if (error) { this.notice = `✖ ${error}`; this.refresh(); return error; }
    const me = this.state.me;
    if (this.state.decks[me].length < before.state.decks[me].length) { this.history = []; this.notice = 'Cards were drawn, so that cannot be undone.'; }
    else this.history.push(before);
    save(this.state);
    this.refresh();
    return '';
  },
  undo() {
    const last = this.history.pop();
    if (!last || this.replay !== null) return;
    this.state = last.state;
    rewind(last.n, last.stage);
    this.selected = this.moving = null;
    save(this.state);
    this.refresh();
  },
  keep(picks) { this.run(s => E.keepOffer(s, picks)); },

  select(i) { this.notice = ''; this.selected = this.selected === i ? null : i; this.choice = null; this.moving = null; this.refresh(); },
  playNow() {
    const i = this.selected;
    if (i === null) return;
    if (!this.run(s => E.playCard(s, s.me, i, null))) this.selected = null;
    this.refresh();
  },
  playOr() {
    const i = this.selected;
    if (i === null) return;
    if (!this.run(s => E.playOr(s, s.me, i))) this.selected = null;
    this.refresh();
  },
  pickUp(id, side, index) {
    const same = this.moving?.id === id && this.moving.index === index && this.moving.side === side;
    this.moving = same ? null : { id, side, index };
    this.notice = '';
    this.selected = null;
    this.refresh();
  },
  pick(id) {
    if (document.querySelector('.editing')) return;
    this.picked = id;
    this.notice = '';
    this.refresh();
  },
  clickPoint(id) {
    if (this.replay !== null || this.state.over) return;
    const s = this.state;
    if (this.moving) {
      const m = this.moving;
      const error = this.run(st => (m.side === 'F' ? E.march(st, m.id, m.index, id) : E.marchV(st, E.point(st, m.id).front, m.index, E.point(st, id).front)));
      if (!error) this.moving = null;
      return this.refresh();
    }
    if (this.selected !== null) {
      const i = this.selected, card = CARDS[s.hands[s.me][i]];
      if (!card.target) return this.pick(id);
      const error = this.run(st => E.playCard(st, st.me, i, id, this.choice || card.choice?.[0] || null));
      if (!error) { this.selected = null; this.choice = null; }
      return this.refresh();
    }
    this.pick(this.picked === id ? null : id);
  },

  endTurn() {
    if (this.state.over || this.replay !== null) return;
    const s = this.state;
    if (s.me === 'F' && s.offer) { this.notice = 'Choose which cards to keep first.'; return this.refresh(); }
    const from = entries.length;
    const error = endTurn(s);
    if (error) { this.notice = `✖ ${error}`; return this.refresh(); }
    this.selected = this.moving = this.picked = null;
    this.history = [];
    save(s);
    if (s.over) this.reportOpen = true;
    showResults(this);
    this.replay = null;
    this.refresh();
    this.lastTurn = [from, entries.length - 1];
  },

  // Playback of the log.
  view() { return this.replay === null ? this.state.points : entries[this.replay].board; },
  focus() { return this.replay === null ? null : entries[this.replay].data.point || null; },
  pause() { clearTimeout(this.timer); this.timer = null; },
  play(n, end = null) {
    this.pause();
    this.replay = n;
    this.end = end;
    const tick = () => {
      if (end !== null && this.replay >= end) { this.pause(); return this.refresh(); }
      if (this.replay >= entries.length - 1) return this.showEntry(null);
      this.replay += 1;
      this.refresh();
      if (this.timer) this.timer = setTimeout(tick, 1200 / this.speed);
    };
    this.timer = setTimeout(tick, 1200 / this.speed);
    this.refresh();
  },
  playTurn(first, last) { this.selected = this.moving = null; this.play(first, last); },
  step(by) { this.pause(); this.replay = Math.max(0, Math.min(entries.length - 1, (this.replay ?? 0) + by)); this.refresh(); },
  skip() { this.showEntry(null); },
  showEntry(n) { this.pause(); this.moving = null; this.replay = n; this.refresh(); },

  hoverPoint(id, event) { showTip(`<h4>${POINTS.find(p => p.id === id).name}</h4><div class="story">${STORIES[groupOf(id)]}</div>`, event); },
  refresh() { hideTip(); renderPanels(this); showOffer(this); },
};

addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (app.moving) { app.moving = null; app.refresh(); } else if (app.selected !== null) app.select(app.selected); else if (app.picked) app.pick(null); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); app.undo(); }
});

// The log as text, newest first, ready to paste.
document.getElementById('copy-log').onclick = async e => {
  const out = [];
  let turn = -1;
  for (const x of [...entries].reverse()) {
    if (x.turn !== turn) out.push(`Turn ${(turn = x.turn)}`);
    out.push(`#${x.n + 1} [${x.phase}] ${x.text}`);
  }
  const b = e.target;
  try { await navigator.clipboard.writeText(out.join('\n')); b.textContent = `Copied ${entries.length} lines`; } catch {
    const box = document.getElementById('log-text');
    box.hidden = false; box.value = out.join('\n'); box.select();
    b.textContent = 'Press Ctrl+C to copy';
  }
  setTimeout(() => { b.textContent = 'Copy action log'; }, 2500);
};
document.querySelectorAll('dialog [data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
document.addEventListener('layout', () => app.refresh());
window.app = app;
app.newGame('F');
