import { askGamble } from './ui/gamblebox.js';
import { showResults, showFooled } from './ui/results.js';
import { newState, keepOffer } from './game/state.js';
import { playCard, moveToFront, openGame, endTurn } from './game/turn.js';
import { entries, log, save, resetLog, getStage, rewind, setStage, getGameId } from './game/logger.js';
import { order, nameEffort } from './game/yomi.js';
import { LEVELS } from './game/level.js';
import { burnCard, burnWorks } from './game/burn.js';
import { playSecond } from './game/second.js';
import { march, digIn, extendSaps, counterAttack, decoyGarrison, feignWithdrawal } from './game/retreat.js';
import { fireGun, gunTargets } from './game/guns.js';
import { showOffer } from './ui/offer.js';
import { announce } from './game/offensive.js';
import { nightDrop, massedBarrage, holdVolley, nightAssault, sapRush } from './game/gamble.js';
import { CARDS, DETACHMENTS, detachment } from './data/cards.js';
import { lanePreview } from './game/preview.js';
import { POINTS, STORIES, groupOf } from './data/strongpoints.js';
import { showTip, hideTip } from './ui/tooltip.js';
import { renderPanels } from './ui/panel.js';
import { remember, loadRecord, chooseApproach, tendencies, history } from './game/profile.js';

// Playback preferences, kept for this browser.
function stored(key) { try { return localStorage.getItem(key) === '1'; } catch { return false; } }

// The detachment chosen last time. Older saves only said yes or no.
function pickedBefore(side) {
  try { const v = localStorage.getItem(`detach-${side}`); return v === '1' ? DETACHMENTS[side][0].id : detachment(side, v)?.id || ''; } catch { return ''; }
}

// Orders (yomi) are on unless switched off.
function yomiBefore() { try { return localStorage.getItem('yomi') !== '0'; } catch { return true; } }

// How sharp the computer plays: Regular unless Veteran was chosen.
function levelBefore() { try { const v = localStorage.getItem('level'); return LEVELS[v] ? v : 'regular'; } catch { return 'regular'; } }

const app = {
  state: null,
  yomi: yomiBefore(),
  level: levelBefore(),
  // Which forces take a specialist detachment in the next game.
  detach: { F: pickedBefore('F'), V: pickedBefore('V') },
  selected: null,
  mode: 'play', // what the picked card is for: 'play', 'second' or 'works'
  moving: null, // a unit waiting to be told where to march
  firing: null, // a French gun waiting to be told where to fire
  fireReach: null, // the positions that gun can reach
  replay: null, // log entry number being viewed, or null for the live game
  timer: null, // set while a turn is playing itself out
  history: [], // what to go back to, one per action this turn
  holdFire: stored('hold-fire'), // playback waits at each step of French fire
  // Cards are shown in the middle of the screen during playback unless switched off.
  spotlight: !stored('no-spotlight'),
  autoSkip: stored('auto-skip'), // go straight to the next turn without playing it back
  // How fast a turn plays back: 1 is the normal pace, 2 twice as fast. Kept between games.
  speed: (() => { try { return Number(localStorage.getItem('play-speed')) || 1; } catch { return 1; } })(),
  setSpeed(n) {
    this.speed = n;
    try { localStorage.setItem('play-speed', String(n)); } catch { /* not kept */ }
    // A step already being waited for starts again at the new pace.
    if (this.timer) this.play(this.replay, this.end); else this.refresh();
  },
  choosing: false, // the new game menu is open
  reportOpen: false,

  setDetach(side, on) {
    this.detach[side] = on;
    try { localStorage.setItem(`detach-${side}`, on || '0'); } catch { /* not kept */ }
    this.refresh();
  },
  // Takes effect from the next new game.
  setYomi(on) {
    this.yomi = on;
    try { localStorage.setItem('yomi', on ? '1' : '0'); } catch { /* not kept */ }
    this.refresh();
  },
  // Takes effect from the next new game.
  setLevel(name) {
    this.level = name;
    try { localStorage.setItem('level', name); } catch { /* not kept */ }
    this.refresh();
  },
  order(key) {
    if (this.replay !== null) return;
    this.act(() => { setStage('yours'); return order(this.state, this.state.me, key); });
    this.refresh();
  },
  effort(id) {
    this.act(() => { setStage('yours'); return nameEffort(this.state, id); });
    this.refresh();
  },
  // Choose which way to use the picked card; choosing the same again goes back to playing it.
  use(mode) { this.mode = this.mode === mode ? 'play' : mode; this.refresh(); },
  burn() {
    if (this.replay !== null || this.selected === null) return;
    const error = this.act(() => { setStage('yours'); return burnCard(this.state, this.state.me, this.selected); });
    if (!error) this.selected = null;
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },
  chooseSide(open) { this.choosing = open; this.refresh(); },
  report(open) { this.reportOpen = open; this.refresh(); },
  waiting: false,
  replayOpen: false, // the Replay pop-out in the header
  pending: null, // the turn whose results are still to be announced
  picked: null, // the strongpoint selected to show its actions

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
    showFooled(entries.slice(before.n), me);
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
    this.pending = this.picked = null;
    this.state = newState(side, this.detach, this.yomi);
    this.selected = this.replay = this.moving = null;
    this.history = [];
    this.choosing = this.reportOpen = false;
    const forces = ['F', 'V'].filter(k => this.state.detach[k]).map(k => `${k === 'F' ? 'French' : 'Viet Minh'} ${detachment(k, this.state.detach[k]).name} detachment`);
    if (forces.length) log(this.state, 'Setup', `In this battle: ${forces.join(' and ')}.`);
    log(this.state, 'Setup', side === 'F' ? 'Deploy your defenders, then end the turn.' : 'The French deploy first. Then send your units forward.');
    // The computer picks how to fight, and reads how you have fought before. Neither is shown until the end.
    const enemy = side === 'F' ? 'V' : 'F';
    this.state.skill = { [enemy]: LEVELS[this.level][enemy] };
    log(this.state, 'Setup', `The enemy commander is ${LEVELS[this.level].name.toLowerCase()}.`, { level: this.level });
    this.state.approach = chooseApproach(enemy);
    this.state.read = tendencies(side);
    const studied = history().filter(g => g.me === side).length;
    log(this.state, 'Setup', studied ? `The enemy commander has studied ${studied} of your battle${studied > 1 ? 's' : ''}.` : 'The enemy commander knows nothing of you yet.', { approach: this.state.approach, me: side });
    openGame(this.state);
    this.refresh();
  },

  view() { return this.replay === null ? this.state.points : entries[this.replay].board; },
  refresh() { hideTip(); renderPanels(this); showOffer(this); },

  // The strongpoint named in the step being viewed, to highlight it.
  focus() {
    if (this.replay === null) return null;
    if (entries[this.replay].data.point) return entries[this.replay].data.point;
    return POINTS.find(p => entries[this.replay].text.includes(p.name))?.id;
  },

  hoverPoint(id, event) {
    if (this.replay === null && !this.state.over) return showTip(lanePreview(this.state, id, this.selected, this.mode), event);
    showTip(`<h4>${POINTS.find(p => p.id === id).name}</h4><div class="story">${STORIES[groupOf(id)]}</div>`, event);
  },

  pause() { clearTimeout(this.timer); this.timer = null; this.waiting = false; },
  // True when playback should stop here until the player clicks on.
  holds(n) { return this.holdFire && !!entries[n]?.data.french; },
  // Steps through entries from n, then returns to the live board.
  // With an end step given, it stops there so the result can be looked over.
  play(n, end = null) {
    this.pause();
    this.replay = n;
    this.end = end;
    if (this.holds(n)) { this.waiting = true; return this.refresh(); }
    const pace = () => { const d = entries[this.replay]?.data || {}; return (this.spotlight && (d.card || d.second || d.by || d.gamble || d.ability) ? 2200 : 1200) / this.speed; };
    const tick = () => {
      if (end !== null && this.replay >= end) { this.pause(); return this.refresh(); }
      if (this.replay >= entries.length - 1) return this.showEntry(null);
      this.replay += 1;
      if (this.holds(this.replay)) { this.pause(); this.waiting = true; }
      this.refresh();
      if (this.timer) this.timer = setTimeout(tick, pace());
    };
    this.timer = setTimeout(tick, pace());
    this.refresh();
  },
  // On from a held French fire step.
  carryOn() {
    const last = this.end ?? entries.length - 1;
    if (this.replay >= last) return this.showEntry(this.end === null ? null : last);
    this.play(this.replay + 1, this.end);
  },
  showCards(on) {
    this.spotlight = on;
    try { localStorage.setItem('no-spotlight', on ? '0' : '1'); } catch { /* not kept */ }
    this.refresh();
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

  select(i) { this.selected = this.selected === i ? null : i; this.mode = 'play'; this.moving = this.firing = null; this.refresh(); },
  pickUp(id, index) {
    const same = this.moving?.id === id && this.moving.index === index;
    this.moving = same ? null : { id, index };
    this.firing = null;
    this.refresh();
  },
  // A gun's fire order: pick the gun, then a lit position (its front unit) or one Viet Minh unit in reach.
  aimGun(id, index) {
    const same = this.firing?.id === id && this.firing.index === index;
    this.firing = same ? null : { id, index };
    this.fireReach = this.firing ? gunTargets(this.state, this.point(id)).map(p => p.id) : null;
    this.moving = null;
    this.refresh();
  },
  fireAt(toId, target = 0) {
    if (!this.firing || this.replay !== null) return;
    const { id, index } = this.firing;
    const error = this.act(() => { setStage('yours'); return fireGun(this.state, this.point(id), index, toId, target); });
    this.firing = this.fireReach = null;
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },
  decoy(id) {
    const error = this.act(() => { setStage('yours'); return decoyGarrison(this.state, this.point(id)); });
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },
  feign(id) {
    const error = this.act(() => { setStage('yours'); return feignWithdrawal(this.state, this.point(id)); });
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },
  offensive() {
    const error = this.act(() => { setStage('yours'); return announce(this.state); });
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },
  // Draw and choose: the picked cards go to the hand.
  keep(picks) {
    this.act(() => { setStage('yours'); keepOffer(this.state, picks); return ''; });
    this.refresh();
  },
  showEntry(n) {
    this.pause(); this.moving = null; this.replay = n; this.refresh();
    // Back on the live board after a turn: say what the gambles and orders came to.
    if (n === null && this.pending) {
      const turn = this.pending;
      this.pending = null;
      showResults(this, turn);
    }
  },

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
    this.refresh();
  },
  sapOrder(id) {
    this.act(() => { setStage('yours'); return extendSaps(this.state, this.point(id)); });
    this.refresh();
  },
  // Dice are thrown at once, so such a move cannot be taken back.
  roll(fn) {
    const from = entries.length;
    setStage('yours');
    const error = fn();
    if (!error) {
      this.history = [];
      this.notice = entries.slice(from).map(e => e.text).filter(t => !t.includes('→')).join(' ');
      save(this.state);
    }
    this.refresh();
    return error;
  },
  // Every gamble is offered in a pop-up first, with its odds.
  gamble(kind, id) {
    if (this.replay !== null) return;
    askGamble(this, kind, id, () => this.throwDice(kind, id));
  },
  throwDice(kind, id) {
    const p = id && this.point(id), me = this.state.me;
    if (kind === 'drop') return this.roll(() => nightDrop(this.state));
    if (kind === 'barrage') return this.roll(() => massedBarrage(this.state, p, me));
    if (kind === 'rush') return this.roll(() => sapRush(this.state, p));
    // These two are settled in the coming fight, so they can still be undone.
    const error = this.act(() => { setStage('yours'); return (kind === 'hold' ? holdVolley : nightAssault)(this.state, p); });
    this.refresh();
    return error;
  },
  forceMarch(toId) {
    if (!this.moving || this.replay !== null) return;
    const { id: from, index } = this.moving;
    askGamble(this, 'march', toId, () => {
      const error = this.roll(() => march(this.state, this.point(from), this.state.me, index, toId, true));
      if (!error) this.moving = null;
      this.refresh();
      return error;
    });
  },
  dig(id) {
    this.act(() => { setStage('yours'); return digIn(this.state, this.point(id)); });
    this.refresh();
  },
  // The strongpoint whose actions are listed beside the map. Not while strongpoints are being moved about.
  pick(id) {
    if (document.querySelector('.editing')) return;
    this.picked = id;
    this.refresh();
  },
  clickPoint(id) {
    if (this.replay !== null) return;
    if (this.firing) return this.fireReach?.includes(id) ? this.fireAt(id) : this.aimGun(this.firing.id, this.firing.index);
    if (this.moving) {
      const { id: from, index } = this.moving;
      const error = this.act(() => { setStage('yours'); return march(this.state, this.point(from), this.state.me, index, id); });
      if (!error) this.moving = null;
      this.refresh();
      if (error) document.getElementById('message').textContent = error;
      return;
    }
    if (this.selected === null) return this.pick(this.picked === id ? null : id);
    const error = this.act(() => {
      const p = this.point(id);
      if (this.mode === 'play') return playCard(this.state, this.selected, p);
      setStage('yours');
      return this.mode === 'second' ? playSecond(this.state, this.selected, p) : burnWorks(this.state, this.state.me, this.selected, p);
    });
    if (!error) this.selected = null;
    this.refresh();
    if (error) document.getElementById('message').textContent = error;
  },

  async endTurn() {
    if (this.state.over) return;
    this.selected = this.moving = this.picked = this.firing = null;
    this.history = [];
    const from = entries.length, played = this.state.turn;
    await endTurn(this.state);
    this.pending = played;
    if (this.state.over) remember(getGameId(), entries);
    // Shown once the last turn has played out.
    if (this.state.over) this.reportOpen = true;
    if (this.autoSkip) this.showEntry(null);
    else this.play(Math.min(from, entries.length - 1));
  },
};

addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (app.firing) app.aimGun(app.firing.id, app.firing.index);
  else if (app.moving) app.pickUp(app.moving.id, app.moving.index); else if (app.picked) app.pick(null);
});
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

await loadRecord();
// Marks on the ground are laid out again once the strongpoints have been moved.
document.addEventListener('layout', () => app.refresh());
app.newGame('F');
