import { arrange, place } from './arrange.js';
import { hideTip } from './tooltip.js';
import { paint, repaint, syncWorld } from './pixi-map.js';
// The window onto the map: the wheel zooms, dragging moves around.
// Sizes are kept as the true card scale; the player sees them relative to the default view, BASE, shown as 100%.
// The drawing is still measured against a scale of .65 (--k in styles.css), whatever BASE is.
// BASE was 32.5 until 2026-12-27; the old 60% view (19.5) is now 100%. Zoom runs 67% to 130%; strongpoints are
// compact below 80% and full cards from 80%; finer ground detail comes in at 105% and 120%.
// MIN: 20% since 2026-12-29 21:15 (was 67%); below 80% the map is laid out once and only scaled.
const MIN = 3.9, MAX = 25.35, BASE = 19.5, STEP = 10;
const FULL = 15.6, NEAR = 20.475, CLOSE = 23.4;
const label = s => Math.round(s / BASE * 100);
const scale = l => l * BASE / 100;
const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

// The game always opens at 100%; a zoom lasts until the page is closed.
let wrap, port, bar, sizer, size = BASE; // bar: the zoom controls, which live in the header

// The map is laid out at only a few sizes, one for each band of zoom (2026-12-29 17:00). Within a band the laid-out
// map is scaled as one picture, which the browser does without measuring anything again.
// Each band: [from, to, the size it is laid out at]. The 100% view is laid out at its own size, so it is never scaled.
const BANDS = [[MIN, FULL, 14.3], [FULL, NEAR, BASE], [NEAR, CLOSE, 21.9], [CLOSE, MAX + 1, 24.4]];
const bandOf = s => BANDS.find(([a, b]) => s < b - 0.01) || BANDS[BANDS.length - 1];
const narrow = () => matchMedia('(max-width:760px)').matches;
let laid = BASE, natural = null; // the size the map is laid out at, and the ground's size unscaled
const ground = () => port.querySelector(':scope > .sizer > .ground') || port.firstElementChild;

// Scales the laid-out map to the zoom, and gives the scroll area its scaled size.
function apply() {
  const g = ground();
  if (!g) return;
  const f = size / laid;
  if (narrow() || !sizer) { g.style.transform = ''; return; }
  natural ||= { w: g.offsetWidth, h: g.offsetHeight };
  g.style.transform = Math.abs(f - 1) < 1e-4 ? '' : `scale(${f})`;
  sizer.style.width = `${natural.w * f}px`;
  sizer.style.height = `${natural.h * f}px`;
  // Zoomed far out the whole country can be smaller than the window: it sits in the middle.
  g.style.left = `${Math.max(0, (port.clientWidth - natural.w * f) / 2)}px`;
  g.style.top = `${Math.max(0, (port.clientHeight - natural.h * f) / 2)}px`;
  syncWorld();
}

// Room round the camp map for the country around it (far.js): 1.3 map widths each side and half a map height above
// and below, so at 20% the whole valley and its hills fit the window.
function pad() {
  const g = ground(), map = g?.firstElementChild;
  if (!map || narrow()) { if (g) g.style.padding = ''; return; }
  g.style.padding = `${Math.round(map.offsetHeight * 0.5)}px ${Math.round(map.offsetWidth * 1.32)}px`;
}

// Lays the map out again for the band the zoom is in: only when the band changes.
function layout() {
  const want = narrow() ? size : bandOf(size)[2];
  if (want === laid && natural) return false;
  laid = want;
  wrap.style.setProperty('--card', laid / 100);
  // Zooming in brings out finer detail on the ground.
  wrap.classList.toggle('zoom-near', laid >= NEAR - 0.01);
  wrap.classList.toggle('zoom-close', laid >= CLOSE - 0.01);
  // Zoomed out, the strongpoints shrink to their essentials rather than to unreadable type.
  wrap.classList.toggle('compact', laid < FULL - 0.01);
  const g = ground();
  pad();
  if (g) { g.style.transform = ''; natural = { w: g.offsetWidth, h: g.offsetHeight }; }
  const map = port.querySelector('.map');
  map?.dispatchEvent(new Event('moved'));
  repaint(map);
  return true;
}

// Zooms the map, keeping the spot at `at` (inside the window; the middle by default) where it is.
// `settle` false (while the wheel is turning) only scales the picture; the layout catches up when it stops.
function resize(next, at, settle = true) {
  const old = size;
  size = Math.max(MIN, Math.min(MAX, next));
  const ax = at ? at.x : port.clientWidth / 2, ay = at ? at.y : port.clientHeight / 2;
  const x = (port.scrollLeft + ax) / port.scrollWidth;
  const y = (port.scrollTop + ay) / port.scrollHeight;
  const relaid = settle && layout();
  apply();
  bar.querySelector('input').value = label(size);
  bar.querySelector('output').textContent = `${label(size)}%`;
  if (size !== old || relaid) {
    port.scrollLeft = x * port.scrollWidth - ax;
    port.scrollTop = y * port.scrollHeight - ay;
  }
  syncWorld();
}

// While the wheel or slider is moving, the picture is only scaled, which is cheap.
let pending = null, timer;
function gesture(next, at) {
  pending = { at };
  const g = ground();
  if (g) g.style.willChange = 'transform';
  resize(next, at, false);
  clearTimeout(timer);
  timer = setTimeout(commit, 220);
}
function commit() {
  clearTimeout(timer);
  if (!pending) return;
  const { at } = pending;
  pending = null;
  // Without will-change the browser draws the scaled text sharp again.
  const g = ground();
  if (g) g.style.willChange = '';
  resize(size, at, true);
}

// The mouse wheel (or a trackpad) zooms towards the pointer. Narrow screens scroll the page as usual.
function zoomable() {
  port.addEventListener('wheel', e => {
    if (!e.deltaY || matchMedia('(max-width:760px)').matches) return;
    e.preventDefault();
    hideTip();
    const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    const box = port.getBoundingClientRect();
    gesture(size * Math.exp(-Math.max(-200, Math.min(200, dy)) * 0.001), { x: e.clientX - box.left, y: e.clientY - box.top });
  }, { passive: false });
}

// The opening view: centred, with the northern strongpoint near the top.
const centre = () => {
  port.scrollLeft = (port.scrollWidth - port.clientWidth) / 2;
  const lane = port.querySelector('.lane');
  port.scrollTop = lane ? port.scrollTop + lane.getBoundingClientRect().top - port.getBoundingClientRect().top - 60 : 0;
};

// Dragging with the mouse moves the map. A short press is still an ordinary click.
// 2026-12-29 17:23 (drag felt jittery, worst when fast):
// - The mouse reports at uneven times (often 2 or 3 moves in one screen frame, then 1), so the map is eased towards the
//   pointer each frame instead of jumping to its last report: even steps, a few milliseconds behind.
// - Letting go with speed glides on and slows down.
// - Panning no longer puts a class on <body> (that restyled all ~4,000 elements, ~100 ms, at the start and end of every
//   drag) nor gives the ground will-change (that made the browser draw the whole map again as a new layer).
// - Not even on the map window: cursor and user-select are inherited, so changing them restyled every element
//   (~60 ms at each end of a drag). A small see-through cover over the window shows the grabbing hand instead.
const EASE = 0.5, FRICTION = 0.9;
function draggable() {
  const cover = make('div', 'pan-cover');
  const panning = on => { if (on) { if (!cover.isConnected) wrap.append(cover); } else cover.remove(); };
  let from = null, moved = false, aim = null, at = null, speed = { x: 0, y: 0 }, running = 0, gliding = false;
  const frame = () => {
    running = 0;
    if (!at) return;
    if (gliding) {
      speed.x *= FRICTION; speed.y *= FRICTION;
      if (Math.hypot(speed.x, speed.y) < 0.4) return halt();
      at.left += speed.x; at.top += speed.y;
    } else if (aim) {
      const dx = (aim.left - at.left) * EASE, dy = (aim.top - at.top) * EASE;
      speed = { x: dx, y: dy };
      at.left += dx; at.top += dy;
      if (!from && Math.hypot(aim.left - at.left, aim.top - at.top) < 0.5) at = { ...aim };
    }
    port.scrollLeft = at.left;
    port.scrollTop = at.top;
    syncWorld(); // the world layer moves in the same frame as the map
    // Stuck against an edge: the glide is over.
    if (gliding && Math.abs(port.scrollLeft - at.left) > 2 && Math.abs(port.scrollTop - at.top) > 2) return halt();
    if (from || gliding || (aim && Math.hypot(aim.left - at.left, aim.top - at.top) >= 0.5)) running = requestAnimationFrame(frame);
    else halt();
  };
  const go = () => { running ||= requestAnimationFrame(frame); };
  const halt = () => { cancelAnimationFrame(running); running = 0; gliding = false; aim = at = null; panning(false); };
  port.addEventListener('pointerdown', e => {
    commit();
    halt();
    moved = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,input,select,a')) return;
    // The browser's own scroll bars are not the map.
    const box = port.getBoundingClientRect();
    if (e.clientX > box.left + port.clientWidth || e.clientY > box.top + port.clientHeight) return;
    from = { x: e.clientX, y: e.clientY, left: port.scrollLeft, top: port.scrollTop };
  });
  addEventListener('pointermove', e => {
    if (!from) return;
    if (!(e.buttons & 1)) return stop();
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) {
      moved = true;
      panning(true);
      hideTip();
      // Keeps the drag going if the pointer leaves the window.
      port.setPointerCapture?.(e.pointerId);
      at = { left: port.scrollLeft, top: port.scrollTop };
    }
    aim = { left: from.left - dx, top: from.top - dy };
    go();
  });
  const stop = () => {
    if (!from) return;
    from = null;
    // A quick flick carries on; a slow release just settles where the pointer is.
    if (!moved || !at) return panning(false);
    gliding = Math.hypot(speed.x, speed.y) > 6 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    go();
  };
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  // Any wheel stops a glide.
  port.addEventListener('wheel', () => { if (gliding) halt(); }, { passive: true });
  // Letting go after a drag must not play a card on whatever is underneath.
  port.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  port.addEventListener('dragstart', e => e.preventDefault());
  // No text selection when a drag starts on the map (in place of user-select:none while panning).
  port.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('button,input,select,a,textarea')) e.preventDefault(); });
}

function build(board) {
  wrap = make('div', 'mapwrap');
  bar = make('div', 'group mapbar', `<label for="card-size" title="Zoom">🔍</label>
    <button type="button" data-step="-${STEP}" aria-label="Zoom out">−</button>
    <input id="card-size" type="range" min="${label(MIN)}" max="${label(MAX)}" step="1">
    <button type="button" data-step="${STEP}" aria-label="Zoom in">+</button>
    <output for="card-size"></output>
    <button type="button" data-reset title="Reset the zoom and centre the map">⟲</button>`);
  bar.title = 'Scroll on the map to zoom, drag to move';
  port = make('div', 'viewport');
  port.tabIndex = 0;
  port.setAttribute('aria-label', 'Map. Scroll to zoom, drag to move around.');
  wrap.append(port);
  bar.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    commit();
    if (step) resize(size + scale(Number(step.dataset.step)));
    if (e.target.closest('[data-reset]')) { resize(BASE); centre(); }
  });
  bar.querySelector('input').addEventListener('input', e => gesture(scale(Number(e.target.value))));
  arrange(wrap, bar, port);
  draggable();
  zoomable();
  board.replaceChildren(wrap);
}

// Puts a freshly drawn map in the window without losing the player's place.
export function show(map, overlay, sky) {
  const board = document.getElementById('board');
  const first = !wrap?.isConnected;
  if (first) build(board);
  commit();
  const { scrollLeft, scrollTop } = port;
  // The same map is kept from turn to turn, so it is only put in once.
  if (port.querySelector('.ground')?.firstElementChild !== map) {
    const ground = make('div', 'ground');
    ground.append(map);
    // The sizer holds the scroll area at the scaled size; the ground inside it is scaled as one picture.
    sizer = make('div', 'sizer');
    sizer.append(ground);
    port.replaceChildren(sizer);
    natural = null;
    // The map grows when a strongpoint is dragged past its edge: the scroll area follows.
    new ResizeObserver(() => { natural = null; apply(); }).observe(ground);
    // ...and so does the country round it.
    new ResizeObserver(() => pad()).observe(map);
    paint(map);
  }
  // The header is rebuilt on every refresh, so the zoom controls are put back into it each time.
  document.querySelector('#hud .actions')?.append(bar);
  wrap.querySelectorAll(':scope > .forecast, :scope > .sky').forEach(el => el.remove());
  wrap.append(sky, overlay);
  place(map);
  resize(size);
  if (first) centre();
  else { port.scrollLeft = scrollLeft; port.scrollTop = scrollTop; }
}

// Brings a strongpoint to the middle of the part of the window that can be seen.
export function reveal(lane, top, bottom, across = 0.5) {
  const view = lane.closest('.viewport');
  if (view) {
    scrollBy(0, view.getBoundingClientRect().top - top - 4);
    const frame = view.getBoundingClientRect(), box = lane.getBoundingClientRect();
    const height = Math.min(frame.bottom, bottom) - Math.max(frame.top, top);
    view.scrollBy(box.left + box.width / 2 - (frame.left + view.clientWidth * across),
      box.top - Math.max(frame.top, top) - Math.max(4, (height - box.height) / 2));
  }
  // On narrow screens the map is a plain column and the page itself scrolls.
  const box = lane.getBoundingClientRect();
  if (box.top < top || box.bottom > bottom) scrollBy(0, box.top - top - Math.max(4, (bottom - top - box.height) / 2));
}
