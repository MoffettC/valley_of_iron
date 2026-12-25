import { newState } from './game/state.js';
import { playCard, moveToFront, openGame, endTurn } from './game/turn.js';
import { entries, log, save, resetLog } from './game/logger.js';
import { lanePreview } from './game/preview.js';
import { POINTS } from './data/strongpoints.js';
import { showTip, hideTip } from './ui/tooltip.js';
import { renderPanels } from './ui/panel.js';

const app = {
  state: null,
  selected: null,
  replay: null, // log entry number being viewed, or null for the live game
  timer: null, // set while a turn is playing itself out

  newGame(side) {
    this.pause();
    resetLog();
    this.state = newState(side);
    this.selected = this.replay = null;
    log(this.state, 'Setup', side === 'F' ? 'Deploy your defenders, then end the turn.' : 'The French deploy first. Then send your units forward.');
    openGame(this.state);
    this.refresh();
  },

  view() { return this.replay === null ? this.state.points : entries[this.replay].board; },
  refresh() { hideTip(); renderPanels(this); },

  // The strongpoint named in the step being viewed, to highlight it.
  focus() {
    if (this.replay === null) return null;
    return POINTS.find(p => entries[this.replay].text.includes(p.name))?.id;
  },

  hoverPoint(id, event) {
    if (this.replay === null && !this.state.over) showTip(lanePreview(this.state, id, this.selected), event);
  },

  pause() { clearInterval(this.timer); this.timer = null; },
  // Steps through entries from n, then returns to the live board.
  // With an end step given, it stops there so the result can be looked over.
  play(n, end = null) {
    this.pause();
    this.replay = n;
    this.timer = setInterval(() => {
      if (end !== null && this.replay >= end) { this.pause(); return this.refresh(); }
      if (this.replay >= entries.length - 1) return this.showEntry(null);
      this.replay += 1;
      this.refresh();
    }, 1200);
    this.refresh();
  },
  playTurn(first, last) {
    this.selected = null;
    this.play(first, last);
  },
  step(by) {
    this.pause();
    this.replay = Math.max(0, Math.min(entries.length - 1, this.replay + by));
    this.refresh();
  },
  select(i) { this.selected = this.selected === i ? null : i; this.refresh(); },
  showEntry(n) { this.pause(); this.replay = n; this.refresh(); },

  point(id) { return this.state.points.find(p => p.id === id); },

  aim(id, value) {
    this.point(id).aim = value;
    this.refresh();
  },

  front(id, index) {
    moveToFront(this.state, this.point(id), index);
    save(this.state);
    this.refresh();
  },

  clickPoint(id) {
    if (this.replay !== null || this.selected === null) return;
    const error = playCard(this.state, this.selected, this.point(id));
    if (!error) { this.selected = null; save(this.state); }
    this.refresh();
    if (error) document.getElementById('save-status').textContent = error;
  },

  async endTurn() {
    if (this.state.over) return;
    this.selected = null;
    const from = entries.length;
    await endTurn(this.state);
    this.play(Math.min(from, entries.length - 1));
  },
};

app.newGame('F');
