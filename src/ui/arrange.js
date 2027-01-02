// The strongpoints can be dragged about the map. Each keeps an offset from where the stylesheet puts it, in map units
// (pixels at the default zoom). Start the game with start.bat and the offsets are written to src/data/layout.json.
// How much bigger the ground is than the cards (the same number as in styles.css, --k).
const GROUND = 1.35;
import { follow } from './follow.js';

// The key changed when the big strongpoints were split into positions (2026-12-26): older placings do not fit.
const FILE = 'src/data/layout.json', KEY = 'map-layout-2';
// Where the positions start: the user's arrangement of 2027-01-01 15:43 (camps too), offsets from the stylesheet's grid.
// "Starting positions" comes back to these, and a browser with nothing saved starts here.
const HOME = { annemarie: [-703, 1], huguette: [-26, -171], huguette1: [38, 28], dominique3: [482, -607], eliane: [705, 545], eliane1: [944, 693], dominique1: [878, -282], beatrice: [529, 14], eliane4: [411, -343], claudine5: [-102, 41], claudine: [94, -310], isabelle5: [664, 108], isabelle: [512, 563], gabrielle: [148, -622], 'camp:south': [2093, 1425], 'camp:east': [2695, -64], 'camp:west': [-1589, -1420], 'camp:ridge': [2418, -1958] };
let layout = { at: 0, points: { ...HOME } };
const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

function stored() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
// Whichever of the file and this browser was saved last wins.
function take(found) {
  if (found?.points && found.at > layout.at) layout = found;
}

// Spare ground on every side of the farthest strongpoint, in map units, so there is always room to drag further.
const MARGIN = 500;
export function place(map) {
  if (!map) return;
  for (const lane of map.querySelectorAll(':scope > [data-point]')) {
    const [dx, dy] = layout.points[lane.dataset.point] || [0, 0];
    lane.style.setProperty('--dx', dx);
    lane.style.setProperty('--dy', dy);
  }
  // The map grows to hold strongpoints dragged past its edge (not while dragging: the map would run away from the mouse).
  if (!map.classList.contains('dragging')) {
    // Camps are left out: their places are counted from Claudine 1, not from the grid.
    const all = Object.entries(layout.points).filter(([id]) => !id.startsWith('camp:')).map(([, at]) => at);
    const most = (f, sign) => Math.max(0, ...all.map(([x, y]) => sign * f(x, y)));
    map.style.setProperty('--gl', MARGIN + most(x => x, -1));
    map.style.setProperty('--gr', MARGIN + most(x => x, 1));
    map.style.setProperty('--gt', MARGIN + most((x, y) => y, -1));
    map.style.setProperty('--gb', MARGIN + most((x, y) => y, 1));
  }
  // The ground is bent again whenever the map changes size (window, zoom or a card growing).
  if (!map.followed) {
    // Not while one is being dragged: bending everything on each mouse move makes the drag stutter.
    const again = () => { if (!map.classList.contains('dragging')) follow(map, groundOf(map)); };
    map.followed = new ResizeObserver(() => requestAnimationFrame(again));
    map.followed.observe(map);
    map.addEventListener('moved', again);
  }
  map.dispatchEvent(new Event('moved'));
}

// Screen pixels to one map unit at the present zoom.
export const groundOf = map => parseFloat(getComputedStyle(map).getPropertyValue('--card')) / 0.65 * GROUND;

// Where a camp stands now, in map units from the middle of Claudine 1.
export function campAt(map, node) {
  const c = map.querySelector(':scope > [data-point="claudine"]'), g = groundOf(map);
  return [Math.round((node.offsetLeft + node.offsetWidth / 2 - c.offsetLeft - c.offsetWidth / 2) / g),
    Math.round((node.offsetTop + node.offsetHeight / 2 - c.offsetTop - c.offsetHeight / 2) / g)];
}
// A camp moved by hand keeps its place; the others find their own (camps.js).
export const campPlace = id => layout.points['camp:' + id];

async function keep(say) {
  layout.at = Date.now();
  const body = JSON.stringify(layout);
  try { localStorage.setItem(KEY, body); } catch { /* private window */ }
  let filed = false;
  try { filed = (await fetch('/layout', { method: 'POST', body })).status === 204; } catch { /* not the local server */ }
  say(filed ? 'Saved to src/data/layout.json' : 'Saved in this browser only. Use Copy positions to send them to me.');
}

// Adds the buttons to the map bar and the dragging to the window.
export function arrange(wrap, bar, port) {
  const tools = make('div', 'arrange', `<button type="button" data-edit aria-pressed="false" title="Drag the strongpoints to new places on the map">✥ Move</button>
    <button type="button" data-copy hidden>Copy positions</button>
    <button type="button" data-original hidden>Starting positions</button>
    <span role="status"></span>`);
  bar.append(tools);
  const [edit, copy, original] = tools.querySelectorAll('button');
  const say = text => { tools.querySelector('[role=status]').textContent = text; };
  const map = () => port.querySelector('.map');
  const editing = () => wrap.classList.contains('editing');

  take(stored());
  fetch(FILE, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(found => { take(found); place(map()); }).catch(() => {});

  // The Move button lives in the Game menu now (owner, 2026-12-30 12:53): it fires 'arrange-toggle'. The bar shows
  // "Done moving" and the copy / starting-positions buttons only while moving.
  edit.hidden = true;
  const toggle = () => {
    const on = wrap.classList.toggle('editing');
    edit.hidden = !on;
    document.body.classList.toggle('arranging', on);
    edit.textContent = on ? '✓ Done moving' : '✥ Move';
    edit.setAttribute('aria-pressed', on);
    copy.hidden = original.hidden = !on;
    say(on ? 'Drag a strongpoint or a staging area. Drag open ground to move the map.' : '');
    map()?.dispatchEvent(new Event('editcamps'));
    if (!on) document.dispatchEvent(new Event('layout'));
  };
  edit.addEventListener('click', toggle);
  if (document.arrangeToggle) document.removeEventListener('arrange-toggle', document.arrangeToggle);
  document.arrangeToggle = toggle;
  document.addEventListener('arrange-toggle', toggle);
  // Asked twice, because it throws away every strongpoint placed by hand.
  let sure = 0;
  original.addEventListener('click', () => {
    if (Date.now() - sure > 4000) { sure = Date.now(); say('Click again to go back to the starting positions.'); return; }
    sure = 0;
    layout.points = { ...HOME };
    place(map());
    keep(say);
  });
  copy.addEventListener('click', async () => {
    const text = JSON.stringify(layout.points);
    try { await navigator.clipboard.writeText(text); say('Copied. Paste it into the chat.'); } catch { say(text); }
  });

  let held = null;
  // Caught on the way down, so the map does not pan and no card is played while a strongpoint is being moved.
  port.addEventListener('pointerdown', e => {
    const lane = editing() && e.button === 0 && e.target.closest('.lane, .camp');
    if (!lane) return;
    e.stopPropagation();
    e.preventDefault();
    // The map may be drawn scaled (the zoom), so a screen pixel is not a layout pixel.
    const m = map(), id = lane.dataset.point || 'camp:' + lane.dataset.camp, ground = groundOf(m) * (m.getBoundingClientRect().width / m.offsetWidth || 1);
    held = { id, ground, x: e.clientX + port.scrollLeft, y: e.clientY + port.scrollTop, from: layout.points[id] || (lane.dataset.camp ? campAt(m, lane) : [0, 0]) };
    port.setPointerCapture(e.pointerId);
  }, true);
  port.addEventListener('pointermove', e => {
    if (!held) return;
    held.to = [Math.round(held.from[0] + (e.clientX + port.scrollLeft - held.x) / held.ground),
      Math.round(held.from[1] + (e.clientY + port.scrollTop - held.y) / held.ground)];
    held.queued ||= requestAnimationFrame(() => {
      if (!held) return;
      held.queued = 0;
      map().classList.add('dragging');
      layout.points[held.id] = held.to;
      place(map());
    });
  });
  const drop = () => {
    map()?.classList.remove('dragging');
    if (held?.to) { layout.points[held.id] = held.to; place(map()); keep(say); }
    held = null;
  };
  port.addEventListener('pointerup', drop);
  port.addEventListener('pointercancel', drop);
  port.addEventListener('click', e => { if (editing() && e.target.closest('.lane, .camp')) { e.stopPropagation(); e.preventDefault(); } }, true);
}
