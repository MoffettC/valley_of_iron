import { newState } from './game/state.js';
import { playCard, moveToFront, openGame, endTurn } from './game/turn.js';
import { entries, log, save, resetLog, getStage, rewind, setStage } from './game/logger.js';
import { march, digIn, extendSaps, counterAttack } from './game/retreat.js';
import { CARDS, DETACHMENTS, detachment } from './data/cards.js';
import { lanePreview } from './game/preview.js';
import { POINTS, STORIES } from './data/strongpoints.js';
import { showTip, hideTip } from './ui/tooltip.js';
import { renderPanels } from './ui/panel.js';

// Playback preferences, kept for this browser.
function stored(key) { try { return localStorage.getItem(key) === '1'; } catch { return false; } }

// The detachment chosen last time. Older saves only said yes or no.
function pickedBefore(side) {
  try { const v = localStorage.getItem(`detach-${side}`); return v === '1' ? DETACHMENTS[side][0].id : detachment(side, v)?.id || ''; } catch { return ''; }
}

const app = {
  state: null,
  // Which forces take a specialist detachment in the next game.
  detach: { F: pickedBefore('F'), V: pickedBefore('V') },
  selected: null,
  moving: null, // a unit waiting to be told where to march
  replay: null, // log entry number being viewed, or null for the live game
  timer: null, // set while a turn is playing itself out
  history: [], // what to go back to, one per action this turn
  holdFire: stored('hold-fire'), // playback waits at each step of French fire
  autoSkip: stored('auto-skip'), // go straight to the next turn without playing it back
  choosing: false, // the new game menu is open
  reportOpen: false,

  setDetach(side, on) {
    this.detach[side] = on;
    try { localStorage.setItem(`detach-${side}`, on || '0'); } catch { /* not kept */ }
    this.refresh();
  },
  chooseSide(open) { this.choosing = open; this.refresh(); },
  report(open) { this.reportOpen = open; this.refresh(); },
  waiting: false,

  // Runs one player action and remembers how to take it back.
  // Once an action has shown something hidden or drawn a card, it stands.
  act(fn) {
    const before = { state: structuredClone(this.state), n: entries.length, stage: getStage() };
    const error = fn();
    if (error) return error;
    const me = this.state.me, foe = me === 'F' ? 'V' : 'F';
    const secrets = s => s.points.reduce((n, p) => n + p[foe].filter(u => u.hidden).length + p.traps.filter(t => CARDS[t].side === foe).length, 0);
    if (secrets(this.state) < secrets(before.state) || this.state.decks[me].length < before.state.decks[me].length) {
      this.history = [];
      this.notice = 'That move revealed something or drew a card, so it cannot be undone.';
    } else this.history.push(before);
    save(this.state);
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

  newGame(side) {
    this.pause();
    resetLog();
    this.state = newState(side, this.detach);
    this.selected = this.replay = this.moving = null;
    this.history = [];
    this.choosing = this.reportOpen = false;
    const forces = ['F', 'V'].filter(k => this.state.detach[k]).map(k => `${k === 'F' ? 'French' : 'Viet Minh'} ${detachment(k, this.state.detach[k]).name} detachment`);
    if (forces.length) log(this.state, 'Setup', `In this battle: ${forces.join(' and ')}.`);
    log(this.state, 'Setup', side === 'F' ? 'Deploy your defenders, then end the turn.' : 'The French deploy first. Then send your units forward.');
    openGame(this.state);
    this.refresh();
  },

  view() { return this.replay === null ? this.state.points : entries[this.replay].board; },
  refresh() { hideTip(); renderPanels(this); },

  // The strongpoint named in the step being viewed, to highlight it.
  focus() {
    if (this.replay === null) return null;
    if (entries[this.replay].data.point) return entries[this.replay].data.point;
    return POINTS.find(p => entries[this.replay].text.includes(p.name))?.id;
  },

  hoverPoint(id, event) {
    if (this.replay === null && !this.state.over) return showTip(lanePreview(this.state, id, this.selected), event);
    showTip(`<h4>${POINTS.find(p => p.id === id).name}</h4><div class="story">${STORIES[id]}</div>`, event);
  },

  pause() { clearInterval(this.timer); this.timer = null; this.waiting = false; },
  // True when playback should stop here until the player clicks on.
  holds(n) { return this.holdFire && !!entries[n]?.data.french; },
  // Steps through entries from n, then returns to the live board.
  // With an end step given, it stops there so the result can be looked over.
  play(n, end = null) {
    this.pause();
    this.replay = n;
    this.end = end;
    if (this.holds(n)) { this.waiting = true; return this.refresh(); }
    this.timer = setInterval(() => {
      if (end !== null && this.replay >= end) { this.pause(); return this.refresh(); }
      if (this.replay >= entries.length - 1) return this.showEntry(null);
      this.replay += 1;
      if (this.holds(this.replay)) { this.pause(); this.waiting = true; }
      this.refresh();
    }, 1200);
    this.refresh();
  },
  // On from a held French fire step.
  carryOn() {
    const last = this.end ?? entries.length - 1;
    if (this.replay >= last) return this.showEntry(this.end === null ? null : last);
    this.play(this.replay + 1, this.end);
  },
  playTurn(first, last) {
    this.selected = this.moving = null;
    this.play(first, last);
  },
  step(by) {
    if (by > 0 && this.waiting) return this.carryOn();
    this.pause();
    this.replay = Math.max(0, Math.min(entries.length - 1, this.replay + by));
    this.refresh();
  },
  prefer(key, name, on) {
    this[key] = on;
    try { localStorage.setItem(name, on ? '1' : '0'); } catch { /* not kept */ }
    if (key === 'holdFire' && !on && this.waiting) this.carryOn(); else this.refresh();
  },
  // Stop watching and go back to the live board.
  skip() { this.showEntry(null); },

  select(i) { this.selected = this.selected === i ? null : i; this.moving = null; this.refresh(); },
  pickUp(id, index) {
    const same = this.moving?.id === id && this.moving.index === index;
    this.moving = same ? null : { id, index };
    this.refresh();
  },
  showEntry(n) { this.pause(); this.moving = null; this.replay = n; this.refresh(); },

  point(id) { return this.state.points.find(p => p.id === id); },

  aim(id, value) {
    this.act(() => { this.point(id).aim = value; });
    this.refresh();
  },

  front(id, index) {
    this.act(() => moveToFront(this.state, this.point(id), index));
    this.refresh();
  },
  counter(id) {
    this.act(() => { setStage('yours'); return counterAttack(this.state, this.point(id)); });
  },
  sapOrder(id) {
    this.act(() => { setStage('yours'); return extendSaps(this.state, this.point(id)); });
  },
  dig(id) {
    this.act(() => { setStage('yours'); return digIn(this.state, this.point(id)); });
    this.refresh();
  },
  clickPoint(id) {
    if (this.replay !== null) return;
    if (this.moving) {
      const { id: from, index } = this.moving;
      const error = this.act(() => { setStage('yours'); return march(this.state, this.point(from), this.state.me, index, id); });
      if (!error) this.moving = null;
      this.refresh();
      if (error) document.getElementById('save-status').textContent = error;
      return;
    }
    if (this.selected === null) return;
    const error = this.act(() => playCard(this.state, this.selected, this.point(id)));
    if (!error) this.selected = null;
    this.refresh();
    if (error) document.getElementById('save-status').textContent = error;
  },

  async endTurn() {
    if (this.state.over) return;
    this.selected = this.moving = null;
    this.history = [];
    const from = entries.length;
    await endTurn(this.state);
    // Shown once the last turn has played out.
    if (this.state.over) this.reportOpen = true;
    if (this.autoSkip) this.showEntry(null);
    else this.play(Math.min(from, entries.length - 1));
  },
};

addEventListener('keydown', e => { if (e.key === 'Escape' && app.moving) app.pickUp(app.moving.id, app.moving.index); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); app.undo(); } });

// The log as text, newest first, ready to paste.
document.getElementById('copy-log').onclick = async e => {
  const out = [];
  let turn = 0;
  for (const x of [...entries].reverse()) {
    if (x.turn !== turn) out.push(`Turn ${(turn = x.turn)}`);
    out.push(`#${x.n + 1} [${x.phase}] ${x.text}`);
  }
  const button = e.target;
  try {
    await navigator.clipboard.writeText(out.join('\n'));
    button.textContent = `Copied ${entries.length} lines`;
  } catch {
    const box = document.getElementById('log-text');
    box.hidden = false;
    box.value = out.join('\n');
    box.select();
    button.textContent = 'Press Ctrl+C to copy';
  }
  setTimeout(() => { button.textContent = 'Copy action log'; }, 2500);
};

app.newGame('F');
