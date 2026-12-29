import { arrange, place } from './arrange.js';
import { hideTip } from './tooltip.js';
// The window onto the map: the wheel zooms, dragging moves around.
// Sizes are kept as the true card scale; the player sees them relative to the default view, BASE, shown as 100%.
// The drawing is still measured against a scale of .65 (--k in styles.css), whatever BASE is.
// BASE was 32.5 until 2026-12-27; the old 60% view (19.5) is now 100%. Zoom runs 67% to 130%; strongpoints are
// compact below 80% and full cards from 80%; finer ground detail comes in at 105% and 120%.
const MIN = 13, MAX = 25.35, BASE = 19.5, STEP = 10;
const FULL = 15.6, NEAR = 20.475, CLOSE = 23.4;
const label = s => Math.round(s / BASE * 100);
const scale = l => l * BASE / 100;
const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

// The game always opens at 100%; a zoom lasts until the page is closed.
let wrap, port, bar, size = BASE; // bar: the zoom controls, which live in the header

// Zooms the map, keeping the spot at `at` (inside the window; the middle by default) where it is.
function resize(next, at) {
  const old = size;
  size = Math.max(MIN, Math.min(MAX, next));
  const ax = at ? at.x : port.clientWidth / 2, ay = at ? at.y : port.clientHeight / 2;
  const x = (port.scrollLeft + ax) / port.scrollWidth;
  const y = (port.scrollTop + ay) / port.scrollHeight;
  wrap.style.setProperty('--card', size / 100);
  // Zooming in brings out finer detail on the ground.
  wrap.classList.toggle('zoom-near', size >= NEAR - 0.01);
  wrap.classList.toggle('zoom-close', size >= CLOSE - 0.01);
  // Zoomed out, the strongpoints shrink to their essentials rather than to unreadable type.
  wrap.classList.toggle('compact', size < FULL - 0.01);
  bar.querySelector('input').value = label(size);
  bar.querySelector('output').textContent = `${label(size)}%`;
  if (size !== old) {
    port.querySelector('.map')?.dispatchEvent(new Event('moved'));
    port.scrollLeft = x * port.scrollWidth - ax;
    port.scrollTop = y * port.scrollHeight - ay;
  }
}

// While the wheel or slider is moving, the drawn map is only stretched, which is cheap.
// It is laid out and redrawn properly once, when the movement stops.
let pending = null, timer;
function gesture(next, at) {
  const ground = port.firstElementChild;
  pending ||= { at: at || { x: port.clientWidth / 2, y: port.clientHeight / 2 }, left: port.scrollLeft, top: port.scrollTop };
  pending.size = Math.max(MIN, Math.min(MAX, next));
  ground.style.transformOrigin = `${pending.left + pending.at.x}px ${pending.top + pending.at.y}px`;
  ground.style.willChange = 'transform';
  ground.style.transform = `scale(${pending.size / size})`;
  bar.querySelector('input').value = label(pending.size);
  bar.querySelector('output').textContent = `${label(pending.size)}%`;
  clearTimeout(timer);
  timer = setTimeout(commit, 220);
}
function commit() {
  clearTimeout(timer);
  if (!pending) return;
  const { size: next, at, left, top } = pending;
  pending = null;
  const ground = port.firstElementChild;
  ground.style.transform = ground.style.willChange = '';
  port.scrollLeft = left;
  port.scrollTop = top;
  resize(next, at);
}

// The mouse wheel (or a trackpad) zooms towards the pointer. Narrow screens scroll the page as usual.
function zoomable() {
  port.addEventListener('wheel', e => {
    if (!e.deltaY || matchMedia('(max-width:760px)').matches) return;
    e.preventDefault();
    hideTip();
    const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    const box = port.getBoundingClientRect();
    gesture((pending?.size ?? size) * Math.exp(-Math.max(-200, Math.min(200, dy)) * 0.001), { x: e.clientX - box.left, y: e.clientY - box.top });
  }, { passive: false });
}

// The opening view: centred, with the northern strongpoint near the top.
const centre = () => {
  port.scrollLeft = (port.scrollWidth - port.clientWidth) / 2;
  const lane = port.querySelector('.lane');
  port.scrollTop = lane ? port.scrollTop + lane.getBoundingClientRect().top - port.getBoundingClientRect().top - 60 : 0;
};

// Dragging with the mouse moves the map. A short press is still an ordinary click.
function draggable() {
  let from = null, moved = false, to = null;
  // The mouse reports far more often than the screen redraws, so only the latest position is applied, once a frame.
  const slide = () => { if (to) { port.scrollLeft = to.left; port.scrollTop = to.top; to = null; } };
  port.addEventListener('pointerdown', e => {
    commit();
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
      document.body.classList.add('panning');
      hideTip();
      // Keeps the drag going if the pointer leaves the window.
      port.setPointerCapture?.(e.pointerId);
    }
    if (!to) requestAnimationFrame(slide);
    to = { left: from.left - dx, top: from.top - dy };
  });
  const stop = () => { slide(); from = null; document.body.classList.remove('panning'); };
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  // Letting go after a drag must not play a card on whatever is underneath.
  port.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  port.addEventListener('dragstart', e => e.preventDefault());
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
  if (port.firstElementChild?.firstElementChild !== map) {
    const ground = make('div', 'ground');
    ground.append(map);
    port.replaceChildren(ground);
  }
  // The header is rebuilt on every refresh, so the zoom controls are put back into it each time.
  document.querySelector('#hud .actions')?.append(bar);
  wrap.querySelectorAll(':scope > .forecast, :scope > .sky').forEach(el => el.remove());
  wrap.append(sky, overlay);
  resize(size);
  place(map);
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
