// The app: holds the game, takes the player's clicks and hands them to the engine, then redraws.
import { showTutorial } from './ui/tutorial.js';
import { newGame, endTurn } from './game/flow.js';
import * as E from './game/engine.js';
import { entries, save, resetLog, rewind, getStage, log } from './game/logger.js';
import { LEVELS, RULES, TRACK, VERSION } from './data/rules.js';
import { CARDS } from './data/cards.js';
import { POINTS, STORIES, groupOf } from './data/strongpoints.js';
import { POINT_STORIES } from './data/history.js';
import { showTip, hideTip } from './ui/tooltip.js';
import './ui/hovercards.js';
import { showTitle, hideTitle } from './ui/title.js';
import { flyCard, strikePlay, setSpeed } from './ui/anim.js';
import { groundReady } from './ui/pixi-map.js';
import { renderPanels } from './ui/panel.js';
import { showOffer } from './ui/offer.js';
import { showResults } from './ui/results.js';
import { showGarrison } from './ui/garrison.js';
import { popup } from './ui/popup.js';
import { showBriefing } from './ui/briefing.js';

const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// One playback step at normal speed (milliseconds).
const STEP_MS = 2500;
// A fight plays in sub-steps (anim.js fightScene), so it is held longer than the other steps.
const FIGHT_MS = 8500; // the fight scene runs about 6.5 s; the rest is reading time
const holdOf = i => (entries[i]?.data.fight && !entries[i].data.debug ? FIGHT_MS : STEP_MS);
const playBefore = () => { try { return localStorage.getItem('autoplay') !== '0'; } catch { return true; } };
const levelBefore = () => { try { const v = localStorage.getItem('level'); return LEVELS[v] ? v : 'regular'; } catch { return 'regular'; } };

const app = {
  state: null,
  level: levelBefore(),
  autoPlay: playBefore(), // play each turn out on the map before the results (the header button switches it)
  selected: null, // the card picked from the hand
  choice: null, // how a two-way card is used (Artillery barrage: damage or Works)
  moving: null, // { id, side, index }: a unit waiting to be told where to march
  picked: null, // the position whose actions are listed beside the map
  replay: null, // log entry being viewed, or null for the live game
  timer: null,
  speed: (() => { try { return Number(localStorage.getItem('speed')) || 1; } catch { return 1; } })(), // playback speed: 0.5, 1 or 2
  history: [], // what Undo goes back to, one per action this turn
  choosing: false,
  reportOpen: false,
  replayOpen: false,
  notice: '',

  setAutoPlay(on) {
    this.autoPlay = on;
    try { localStorage.setItem('autoplay', on ? '1' : '0'); } catch { /* not kept */ }
    if (!on && this.replay !== null && this.afterPlay) return this.skip();
    this.refresh();
  },
  setSpeed(x) {
    this.speed = x;
    setSpeed(x);
    try { localStorage.setItem('speed', String(x)); } catch { /* not kept */ }
    if (this.timer) this.play(this.replay, this.end ?? null);
    else this.refresh();
  },
  barOpen: false, // the full playback bar is showing (Replay menu, or opened from the chip)
  setLevel(name) {
    this.level = name;
    try { localStorage.setItem('level', name); } catch { /* not kept */ }
    this.refresh();
  },
  chooseSide(open) { this.choosing = open; this.refresh(); },
  report(open) { this.reportOpen = open; this.refresh(); },

  newGame(side) {
    hideTitle();
    this.pause();
    resetLog();
    const enemy = side === 'F' ? 'V' : 'F', k = LEVELS[this.level][enemy];
    // A seeded shuffle and computer, so a logged game can be played again move for move when debugging.
    const seed = Math.floor(Math.random() * 2 ** 31);
    E.setRandom(seeded(seed));
    this.state = newGame(side, { skill: { F: k, V: k } });
    this.state.seed = seed;
    log(this.state, 'Setup', `New game: you play the ${side === 'F' ? 'French' : 'Viet Minh'} against the ${LEVELS[this.level].name} computer. Opening at ${this.state.opening}. Seed ${seed}.`, { debug: true, seed, level: this.level, side });
    log(this.state, 'Setup', `Rules in play: ${VERSION}. Track starts ${TRACK.start}, win at ${TRACK.win}. Skill: you against ${this.state.skill?.[side === 'F' ? 'V' : 'F'] ?? '?'} for the computer. Settings and numbers are in this entry's data.`, { debug: true, version: VERSION, rules: structuredClone(RULES), track: { ...TRACK }, skill: this.state.skill, ua: navigator.userAgent, screen: `${innerWidth}x${innerHeight}` });
    // The two setup notes go first in the log, before the computer's opening moves.
    entries.unshift(...entries.splice(entries.length - 2, 2));
    entries.forEach((e, i) => { e.n = i; });
    // The computer's opening moves play out on the map.
    this.autoStart = side === 'F' ? entries.findIndex(e => e.phase === 'Plan') : -1;
    this.selected = this.replay = this.moving = this.picked = null;
    this.history = [];
    this.choosing = this.reportOpen = false;
    save(this.state);
    this.refresh();
    // The computer's opening moves play out once the map is ready, and once the tutorial (if asked for) is closed.
    const opening = () => { this.tutorialOpen = false; this.refresh(); if (this.autoStart >= 0) { const n = this.autoStart; this.autoStart = -1; if (this.autoPlay) { this.afterPlay = () => {}; this.replay = n; groundReady().then(() => { if (this.replay === n) this.play(n); }); } } };
    // The tutorial (if asked for), then the briefing, both over the map as it stands before the computer's opening moves.
    const tutorial = this.tutorial;
    this.tutorial = false; this.tutorialOpen = true;
    document.querySelectorAll('dialog.offer[open]').forEach(d => d.close());
    if (this.autoStart >= 0 && this.autoPlay) { this.replay = this.autoStart; this.refresh(); }
    const briefing = () => showBriefing(this.state, this.view(), entries.find(e => e.text.startsWith('The French commander means'))?.text, () => { this.replay = null; opening(); });
    groundReady().then(() => {
      document.querySelectorAll('.spotlight, #fx-layer .fxp, #stage-card').forEach(n => n.remove());
      if (tutorial) showTutorial(side, briefing); else briefing();
    });
  },

  // Runs one action. On success it can be taken back, unless it drew cards (they have been seen).
  run(fn) {
    if (this.replay !== null || this.state.over) return '';
    this.notice = '';
    const before = { state: structuredClone(this.state), n: entries.length, stage: getStage() };
    const error = fn(this.state);
    if (error) {
      this.notice = `✖ ${error}`;
      log(this.state, 'Refused', `Refused: ${error} (${fn.toString().replace(/\s+/g, ' ').slice(0, 120)})`, { debug: true });
      save(this.state);
      this.refresh();
      if (error.startsWith('Mined:')) popup('Your own minefield', [
        'You <b>can</b> reinforce a position under attack: march units in from a neighbouring position, or play a unit card at Claudine or Huguette.',
        'What stops this march is the minefield: French units cannot walk into a mined position.',
        'The minefield stays until the Viet Minh attack it and it goes off.']);
      return error;
    }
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
    const shot = handShot(i), id = this.state.hands[this.state.me][i];
    if (!this.run(s => E.playCard(s, s.me, i, null))) { this.selected = null; this.refresh(); flyTo(shot, id, this.state.me, null); return; }
    this.refresh();
  },
  playOr() {
    const i = this.selected;
    if (i === null) return;
    const shot = handShot(i), id = this.state.hands[this.state.me][i];
    if (!this.run(s => E.playOr(s, s.me, i))) { this.selected = null; this.refresh(); flyTo(shot, id, this.state.me, null, true); return; }
    this.refresh();
  },
  // Puts down whatever is picked: a card, a unit waiting to march, a position.
  deselect() {
    if (this.selected === null && !this.moving && !this.picked) return;
    this.selected = this.moving = this.picked = null;
    this.choice = null;
    this.notice = '';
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
      // Retaking ground behind an attack: say what cutting it off will do, before it is done.
      if (m.side === 'F' && E.point(s, id).owner === 'V' && E.behindAttack(s, id) && !E.canMarch(s, m.id, m.index, id)) {
        const to = E.target(s, E.point(s, id).front);
        return popup(`Cut off the attack on ${E.name(to.id)}?`, [
          `Retaking ${E.name(id)} strands the ${to.V.length} Viet Minh unit(s) at ${E.name(to.id)}.`,
          `They stay there and lose ${RULES.strand} health at the end of every turn, this one included.`,
          'Stranded units do not attack and cannot move. French air strikes and 105mm fire can still hit them.',
          `They are freed only if the Viet Minh take ${E.name(id)} again, so expect them to try.`,
        ], [{ label: 'Retake and cut off', run: () => { if (!this.run(st => E.moveF(st, m.id, m.index, id))) this.moving = null; this.refresh(); } }, { label: 'Cancel', plain: true }]);
      }
      const error = this.run(st => (m.side === 'F' ? E.moveF(st, m.id, m.index, id) : E.moveV(st, m.id, m.index, id)));
      if (!error) this.moving = null;
      return this.refresh();
    }
    if (this.selected !== null) {
      const i = this.selected, card = CARDS[s.hands[s.me][i]];
      if (!card.target) return this.pick(id);
      const shot = handShot(i), cardId = s.hands[s.me][i];
      const error = this.run(st => E.playCard(st, st.me, i, id, this.choice || card.choice?.[0] || null));
      if (!error) { this.selected = null; this.choice = null; }
      this.refresh();
      if (!error) flyTo(shot, cardId, s.me, id);
      return;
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
    this.lastTurn = [from, entries.length - 1];
    // The turn plays out on the map (cards, the reveal, every fight), then the results come up.
    this.afterPlay = () => {
      showResults(this);
      // Someone was cut off this turn (the French player has already been told about their own march).
      const cut = entries.slice(from).find(e => e.data.stranded && (s.me === 'V' || e.phase !== 'Plan'));
      if (cut) popup(`Cut off at ${E.name(cut.data.stranded)}`, [
        `The French hold ${E.name(cut.data.behind)}, behind the attack, so ${cut.data.cutoff} unit(s) at ${E.name(cut.data.stranded)} are stranded.`,
        `They lose ${RULES.strand} health at the end of every turn. They do not attack and cannot move.`,
        `Take ${E.name(cut.data.behind)} again to free them: march units into that front or bring up new ones.`,
        'To prevent it next time, leave a rear guard on the ground behind an attack.']);
    };
    const first = entries.findIndex((e, i) => i >= from && !e.data.debug);
    if (first >= 0 && this.autoPlay) this.play(first); else { this.replay = null; this.afterPlay(); this.afterPlay = null; this.refresh(); }
  },

  // Playback of the log.
  view() { return this.replay === null ? this.state.points : entries[this.replay].board; },
  focus() { return this.replay === null ? null : entries[this.replay].data.point || null; },
  pause() { clearTimeout(this.timer); this.timer = null; },
  play(n, end = null) {
    this.pause();
    // Where this playback started, so the bar shows only what it plays (resuming keeps the start).
    if (this.from == null || this.replay === null || n < this.from) this.from = n;
    this.replay = n;
    this.end = end;
    const tick = () => {
      if (end !== null && this.replay >= end) { this.pause(); return this.refresh(); }
      if (this.replay >= entries.length - 1) return this.showEntry(null);
      // Once nothing is left to watch (only the bookkeeping of the new turn: supply, draws), the bar goes away at once
      // instead of stepping through it (owner, 2026-12-29 22:20).
      if (end === null && entries.slice(this.replay + 1).every(x => x.data.debug || !(x.data.fx || x.data.card || x.data.fight || x.data.point || x.phase === 'Combat' || x.phase === 'Reveal'))) return this.showEntry(null);
      this.replay += 1;
      while (entries[this.replay]?.data.debug && this.replay < entries.length - 1) this.replay += 1;
      this.refresh();
      if (this.timer) this.timer = setTimeout(tick, holdOf(this.replay) / this.speed);
    };
    this.timer = setTimeout(tick, holdOf(this.replay) / this.speed);
    this.refresh();
  },
  // A turn replayed from the Replay menu: the playback bar is shown (owner, 2026-12-29 22:33).
  playTurn(first, last) { this.selected = this.moving = null; this.barOpen = true; this.play(first, last); },
  openBar() { this.barOpen = true; this.refresh(); },
  step(by) {
    this.pause();
    let n = (this.replay ?? 0) + by;
    while (entries[n]?.data.debug) n += by; // notes for debugging are not part of the playback
    this.replay = Math.max(0, Math.min(entries.length - 1, n));
    this.refresh();
  },
  skip() { this.showEntry(null); },
  // Straight to one step of the playback (the playback bar's timeline).
  jump(n) { this.pause(); this.replay = Math.max(0, Math.min(entries.length - 1, n)); this.refresh(); },
  showEntry(n) {
    if (n === null) { this.barOpen = false; this.from = null; this.stageShown = null; }
    this.pause();
    this.moving = null;
    this.replay = n;
    this.refresh();
    if (n === null && this.afterPlay) { const then = this.afterPlay; this.afterPlay = null; then(); showGarrison(this); }
  },

  hoverPoint(id, event) { showTip(`<h4>${POINTS.find(p => p.id === id).name}</h4><div class="story">${POINT_STORIES[id] || STORIES[groupOf(id)]}</div>`, event); },
  refresh() { if (!this.state) return; hideTip(); renderPanels(this); showOffer(this); showGarrison(this); },
};

addEventListener('keydown', e => {
  if (!app.state) return;
  if (e.key === 'Escape') { if (app.moving) { app.moving = null; app.refresh(); } else if (app.selected !== null) app.select(app.selected); else if (app.picked) app.pick(null); }
  // While a turn plays out: Esc skips to the end, Space pauses and plays on.
  if (app.replay !== null && !e.target.closest?.('input,select,textarea')) {
    if (e.key === 'Escape') { e.preventDefault(); return app.skip(); }
    if (e.key === ' ') { e.preventDefault(); if (app.timer) { app.pause(); app.refresh(); } else app.play(app.replay, app.end ?? null); return; }
  }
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
// Any script error goes into the game log too, with where it happened.
addEventListener('error', e => { if (app.state) { log(app.state, 'Error', `Script error: ${e.message} at ${e.filename?.split('/').pop()}:${e.lineno}`, { debug: true, stack: e.error?.stack }); save(app.state); } });
addEventListener('unhandledrejection', e => { if (app.state) { log(app.state, 'Error', `Script error: ${e.reason?.message || e.reason}`, { debug: true, stack: e.reason?.stack }); save(app.state); } });
// A played card flies from where it sat in the hand to where it was played (2026-12-29 22:05, anim.js).
// The hand card is copied before the hand is drawn again without it.
function handShot(i) {
  const el = document.querySelectorAll('#hand .c')[i];
  return el ? { from: el.getBoundingClientRect(), html: el.outerHTML } : null;
}
function flyTo(shot, id, side, at, asOr = false) {
  const to = at ? document.querySelector(`.viewport [data-point="${at}"]`)
    : document.querySelector(asOr || CARDS[id]?.kind === 'logistics' ? '#hud .ammo' : '#hud .goal') || document.querySelector('#hud');
  if (!strikePlay({ from: shot?.from, html: shot?.html, to, id, side })) flyCard({ from: shot?.from, html: shot?.html, to, id, side });
}
setSpeed(app.speed);
window.app = app;
// The game opens on its title screen (2026-12-29 21:27: it used to start a French game, and the computer's opening
// moves, at once). The board is drawn behind it only once a side is picked.
showTitle(app);
