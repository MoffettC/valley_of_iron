// The actions for the selected strongpoint (or the picked card), listed down the right side of the map.
// board.js writes the buttons for each strongpoint; this shows them and carries them out.
import { POINTS, RULES } from '../data/strongpoints.js';
import { CARDS } from '../data/cards.js';
import { SECONDS } from '../data/seconds.js';
import { canBurn, canWorks } from '../game/burn.js';
import { moveOptions, moveCost } from '../game/retreat.js';
import { fireCost } from '../game/guns.js';
import { canDrop, hasGambled } from '../game/gamble.js';
import { hasSecond } from '../game/second.js';
import { weatherBlock } from '../game/effects.js';
import { shortLines } from '../game/state.js';
import { canAnnounce } from '../game/offensive.js';

let panel, current;
let quiet = 0; // the turn whose reminder has been closed

// Once-a-turn orders that are still open, each with the strongpoints where it can be given.
function unused(app, map) {
  const s = app.state, money = s.me === 'F' ? 'Ammo' : 'supply';
  if (app.replay !== null || s.over || app.selected !== null || app.moving || quiet === s.turn) return [];
  const lanes = POINTS.map(p => ({ p, acts: map.querySelector(`:scope > [data-point="${p.id}"]`).acts }));
  const at = mark => lanes.filter(l => l.acts.includes(mark)).map(l => l.p);
  const chips = points => points.map(p => `<button type="button" class="chip" data-go="${p.id}">${p.name}</button>`).join('');
  const row = (title, note, body) => body && `<div class="todo"><b>${title}</b>${note ? `<small>${note}</small>` : ''}${body}</div>`;
  // One gamble a turn covers all of these.
  const bets = [['barrage', 'Massed barrage'], ['hold', 'Hold to the wire'], ['night', 'Night assault'], ['rush', 'Rush the saps']]
    .map(([kind, name]) => { const c = chips(at(`data-gamble="${kind}"`)); return c && `<div class="bet"><span>${name}</span>${c}</div>`; });
  if (s.me === 'F' && canDrop(s)) bets.push('<div class="bet"><span>Night drop</span><button type="button" class="chip" data-drop>Fly it</button></div>');
  // Burning costs a card, so a name here only picks it up: the Burn button then does it.
  const hand = s.hands[s.me], gain = s.me === 'F' ? RULES.burnF + (shortLines(s) ? RULES.shortBurn : 0) : RULES.burnV;
  const spare = canBurn(s, s.me) ? [...new Set(hand)].map(id => `<button type="button" class="chip" data-pick="${hand.indexOf(id)}">${CARDS[id].name}</button>`).join('') : '';
  // Marches: which positions have a unit that can go somewhere for nothing, and which only for a price.
  const walks = lanes.map(({ p }) => {
    const point = s.points.find(x => x.id === p.id);
    let free = false, paid = false;
    point[s.me].forEach((_, i) => moveOptions(s, point, s.me, i).forEach(to => {
      if (moveCost(point, s.me, point[s.me][i], s.turn, to, s).cost === 0) free = true; else paid = true;
    }));
    return { p, free, paid };
  });
  const freeReasons = ['falling back toward Claudine', s.me === 'F' && s.freeMarch === s.turn ? 'your next march (Defence in depth)' : '',
    s.me === 'F' && s.points.some(x => x.withdraw === s.turn) ? 'a fighting withdrawal' : ''].filter(Boolean).join(', ');
  const worksCards = s.points.some(x => canWorks(s, s.me, x)) ? [...new Set(hand)].map(id => `<button type="button" class="chip" data-pick="${hand.indexOf(id)}">${CARDS[id].name}</button>`).join('') : '';
  const gunsFree = s.me === 'F' && lanes.some(l => { const pt = s.points.find(x => x.id === l.p.id); return fireCost(s, pt) === 0 && map.querySelector(`:scope > [data-point="${l.p.id}"] [data-fire]`); });
  return [
    row('🆓 Free this turn', 'no Ammo or supply, no card played',
      [walks.some(w => w.free) ? `<div class="bet"><span>⇄ Fall back or march free (${freeReasons || 'see the march hint'})</span>${chips(walks.filter(w => w.free).map(w => w.p))}</div>` : '',
        worksCards && !(s.burned?.[s.me] === s.turn) ? `<div class="bet"><span>🧱 Burn a card for ${s.me === 'F' ? 'trenches (+1 Defence, or repair)' : 'a sap step'}: shares the once-a-turn burn</span><details><summary>Choose a card, then pick “Burn for trenches”</summary>${worksCards}</details></div>` : '',
        gunsFree ? '<div class="bet"><span>🎯 Dominique\'s guns fire for nothing</span>' + chips(lanes.filter(l => fireCost(s, s.points.find(x => x.id === l.p.id)) === 0 && map.querySelector(`:scope > [data-point="${l.p.id}"] [data-fire]`)).map(l => l.p)) + '</div>' : '',
        s.me === 'V' && canAnnounce(s) ? `<div class="bet"><span>📣 General offensive, once a battle: every assault next turn +${RULES.offensiveBonus}, and the French are warned</span><button class="dig" data-offensive>Announce</button></div>` : '',
        walks.some(w => w.free || w.paid) && !hasGambled(s, s.me) ? '<div class="bet"><span>🎲 Forced march: free, but it uses the turn\'s gamble. Pick up a unit to try it.</span></div>' : ''].join('')),
    row('⇄ March a unit', `${RULES.moveCost} ${money}, ${RULES.moveEngaged} when leaving a fight (and it loses HP, never the last)`, chips(walks.filter(w => w.paid).map(w => w.p))),
    row(`🔥 Burn a card for +${gain} ${money}`, 'once a turn', spare && `<details><summary>Choose a card, then press Burn</summary>${spare}</details>`),
    row('⛏ Dig in', `+1 Defences, ${RULES.digCost} ${money}`, chips(at('data-dig'))),
    row('⛏ Extend saps', `+1 step, ${RULES.sapOrderCost} ${money}`, chips(at('data-extend'))),
    row('⚔ Counter-attack or relief attack', `${RULES.counterCost} ${money}, once a turn at each`, chips(at('data-counter'))),
    row('🎯 Gun fire orders', `${RULES.fireCost} ${money} each, once a turn; free from Dominique while it is held`, chips(lanes.filter(l => l.p && map.querySelector(`:scope > [data-point="${l.p.id}"] [data-fire]`)).map(l => l.p))),
    row('↩ Feigned withdrawal', `${RULES.feignCost} ${money}, once a turn`, chips(at('data-feignwd'))),
    row('🎭 Decoy garrison', `${RULES.decoyCost} ${money}, once a turn`, chips(at('data-decoy'))),
    row('🎲 Gamble', 'one of these a turn', bets.join('')),
  ].filter(Boolean);
}

// The ways the picked card can be used. One of the first three is always marked: that is what a click on a
// strongpoint will do.
function choices(app) {
  const s = app.state, me = s.me;
  const id = app.selected === null || app.replay !== null || s.over ? null : s.hands[me][app.selected];
  if (!id) return '';
  const card = CARDS[id], second = SECONDS[id], money = me === 'F' ? 'Ammo' : 'supply';
  const option = (mode, title, text, off = false) => `<button type="button" class="way${app.mode === mode ? ' on' : ''}" data-way="${mode}" aria-pressed="${app.mode === mode}"${
    off ? ' disabled' : ''}><b>${app.mode === mode ? '●' : '○'} ${title}</b><span>${text}</span>${app.mode === mode ? '<em>Will be used</em>' : ''}</button>`;
  const funds = me === 'F' ? s.ammo : s.supply;
  let html = option('play', `${card.type === 'unit' ? 'Deploy' : 'Play'} (${card.cost} ${money})`, card.text || 'Place it at a lit strongpoint.');
  if (second) {
    html += option('second', `${second.name.replace(/!$/, '')} (${RULES.secondCost} ${money})`,
      hasSecond(s, me) ? 'Only one second ability a turn.' : second.text,
      hasSecond(s, me) || funds < RULES.secondCost || !!weatherBlock(s, id));
  }
  if (s.points.some(p => canWorks(s, me, p))) {
    html += option('works', 'Burn for trenches', me === 'F' ? 'Once a turn: give up the card for +1 Defence, or repair 1 trench if Defences are full.'
      : 'Once a turn: give up the card for 1 sap step.');
  }
  if (canBurn(s, me)) {
    const gain = me === 'F' ? RULES.burnF + (shortLines(s) ? RULES.shortBurn : 0) : RULES.burnV;
    html += `<button type="button" class="dig" data-burn>🔥 Burn now for +${gain} ${money}<small>Happens at once, no strongpoint needed.</small></button>`;
  }
  return `<section class="choose"><h3>Use ${card.name} as…</h3>${html}</section>`;
}

// Brings a strongpoint to the middle of the map window.
function find(lane) {
  const port = lane.closest('.viewport');
  if (!port) return lane.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const a = lane.getBoundingClientRect(), b = port.getBoundingClientRect();
  port.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, top: a.top + a.height / 2 - b.top - b.height / 2, behavior: 'smooth' });
}

function build() {
  panel = Object.assign(document.createElement('aside'), { className: 'act-panel' });
  panel.setAttribute('aria-label', 'Actions');
  panel.addEventListener('click', e => {
    if (e.target.closest('[data-quiet]')) { quiet = current.app.state.turn; return current.app.refresh(); }
    const go = e.target.closest('[data-go]');
    if (go) {
      current.app.pick(go.dataset.go);
      return find(current.map.querySelector(`:scope > [data-point="${go.dataset.go}"]`));
    }
    const pick = e.target.closest('[data-pick]');
    if (pick) return current.app.select(Number(pick.dataset.pick));
    if (e.target.closest('[data-drop]')) return current.app.gamble('drop');
    if (e.target.closest('[data-close]')) return current.app.pick(null);
    const way = e.target.closest('[data-way]');
    if (way) {
      // Choosing the marked way again keeps it: app.use() would switch it back off.
      const to = way.dataset.way, { app } = current;
      if (to !== app.mode) app.use(to === 'play' ? app.mode : to);
      return;
    }
    if (e.target.closest('[data-burn]')) return current.app.burn();
    if (e.target.closest('[data-offensive]')) return current.app.offensive();
    const group = e.target.closest('[data-at]');
    if (!group) return;
    const id = group.dataset.at, { app, map } = current;
    if (e.target.closest('[data-find]')) return find(map.querySelector(`:scope > [data-point="${id}"]`));
    const aim = e.target.closest('[data-aim]');
    if (aim) return app.aim(id, aim.dataset.aim);
    if (e.target.closest('[data-dig]')) return app.dig(id);
    if (e.target.closest('[data-counter]')) return app.counter(id);
    if (e.target.closest('[data-feignwd]')) return app.feign(id);
    if (e.target.closest('[data-decoy]')) return app.decoy(id);
    if (e.target.closest('[data-extend]')) return app.sapOrder(id);
    if (e.target.closest('[data-force]')) return app.forceMarch(id);
    const bet = e.target.closest('[data-gamble]');
    if (bet) app.gamble(bet.dataset.gamble, id);
  });
  // Pointing at a group picks its strongpoint out on the map.
  const mark = (e, on) => {
    const group = e.target.closest?.('[data-at]');
    if (group) current.map.querySelector(`:scope > [data-point="${group.dataset.at}"]`)?.classList.toggle('pointed', on);
  };
  panel.addEventListener('mouseover', e => mark(e, true));
  panel.addEventListener('mouseout', e => mark(e, false));
}

export function actions(app, map) {
  if (!panel) build();
  current = { app, map };
  const wrap = document.querySelector('.mapwrap');
  if (panel.parentNode !== wrap) wrap.append(panel);
  // Only the selected strongpoint's actions are listed. A march that can be forced shows where it can go as well.
  const at = POINTS.find(p => p.id === app.picked);
  const groups = POINTS.map(p => ({ p, html: map.querySelector(`:scope > [data-point="${p.id}"]`).acts }))
    .filter(g => (app.moving ? g.html.includes('data-force') : g.p === at && g.html));
  const pick = choices(app);
  const todo = at || pick ? [] : unused(app, map);
  panel.hidden = app.replay !== null || !!app.state.over || !(at || pick || groups.length || todo.length);
  panel.classList.toggle('reminder', !!todo.length);
  if (panel.hidden) return;
  if (todo.length) {
    panel.innerHTML = `<div class="head"><span>Not used this turn</span><button type="button" data-quiet title="Hide until next turn" aria-label="Hide until next turn">×</button></div><div class="list">${todo.join('')}</div>`;
    return;
  }
  const title = pick ? 'Use card' : app.moving ? 'Forced march' : at.name;
  const scroll = panel.querySelector('.list')?.scrollTop || 0;
  panel.innerHTML = `<div class="head"><span>${title}</span>${at && !pick && !app.moving
    ? '<button type="button" data-close title="Close (Esc)" aria-label="Close">×</button>' : ''}</div><div class="list">${pick}${
    groups.map(g => `<section data-at="${g.p.id}">${app.moving ? `<button type="button" class="where" data-find title="Show it on the map">${g.p.name} ◎</button>` : ''}${g.html}</section>`).join('')
    || (pick ? '' : '<p>Nothing to order here right now.</p>')}</div>`;
  panel.querySelector('.list').scrollTop = scroll;
}
