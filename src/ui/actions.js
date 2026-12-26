// The orders that can be given at the strongpoints, gathered into one list down the right side of the map.
// board.js writes the buttons for each strongpoint; this shows them and carries them out.
import { POINTS, RULES } from '../data/strongpoints.js';
import { CARDS } from '../data/cards.js';
import { SECONDS } from '../data/seconds.js';
import { canBurn, canWorks } from '../game/burn.js';
import { hasSecond } from '../game/second.js';
import { weatherBlock } from '../game/effects.js';
import { shortLines } from '../game/state.js';

let panel, current;
const shut = () => { try { return localStorage.getItem('acts-shut') === '1'; } catch { return false; } };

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
  panel.setAttribute('aria-label', 'Actions at the strongpoints');
  panel.addEventListener('click', e => {
    if (e.target.closest('[data-fold]')) {
      const on = panel.classList.toggle('shut');
      e.target.closest('[data-fold]').setAttribute('aria-expanded', !on);
      try { localStorage.setItem('acts-shut', on ? '1' : '0'); } catch { /* private window */ }
      return;
    }
    const way = e.target.closest('[data-way]');
    if (way) {
      // Choosing the marked way again keeps it: app.use() would switch it back off.
      const to = way.dataset.way, { app } = current;
      if (to !== app.mode) app.use(to === 'play' ? app.mode : to);
      return;
    }
    if (e.target.closest('[data-burn]')) return current.app.burn();
    const group = e.target.closest('[data-at]');
    if (!group) return;
    const id = group.dataset.at, { app, map } = current;
    if (e.target.closest('[data-find]')) return find(map.querySelector(`:scope > [data-point="${id}"]`));
    const aim = e.target.closest('[data-aim]');
    if (aim) return app.aim(id, aim.dataset.aim);
    if (e.target.closest('[data-dig]')) return app.dig(id);
    if (e.target.closest('[data-counter]')) return app.counter(id);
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
  panel.hidden = app.replay !== null || !!app.state.over;
  const groups = POINTS.map(p => ({ p, html: map.querySelector(`:scope > [data-point="${p.id}"]`).acts })).filter(g => g.html);
  const count = groups.reduce((n, g) => n + (g.html.match(/<button/g) || []).length, 0);
  const pick = choices(app);
  // With a card picked the list is always open, so the choice cannot be missed.
  const closed = shut() && !pick;
  panel.classList.toggle('shut', closed);
  const at = panel.querySelector('.list')?.scrollTop || 0;
  panel.innerHTML = `<button type="button" class="head" data-fold aria-expanded="${!closed}">Actions${count ? ` <b>${count}</b>` : ''}</button><div class="list">${pick}${
    groups.map(g => `<section data-at="${g.p.id}"><button type="button" class="where" data-find title="Show it on the map">${g.p.name} ◎</button>${g.html}</section>`).join('')
    || (pick ? '' : '<p>Nothing to order right now.</p>')}</div>`;
  panel.querySelector('.list').scrollTop = at;
}
