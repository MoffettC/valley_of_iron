// The window onto the map: scroll or drag to move around, and resize the strongpoint cards.
const MIN = 60, MAX = 160, STEP = 10;
const make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

function saved() {
  try { return Number(localStorage.getItem('card-size')) || 100; } catch { return 100; }
}

let wrap, port, size = saved();

function resize(next) {
  const old = size;
  size = Math.max(MIN, Math.min(MAX, next));
  // Keep the same part of the map in the middle of the window.
  const x = (port.scrollLeft + port.clientWidth / 2) / port.scrollWidth;
  const y = (port.scrollTop + port.clientHeight / 2) / port.scrollHeight;
  wrap.style.setProperty('--card', size / 100);
  wrap.querySelector('input').value = size;
  wrap.querySelector('output').textContent = `${size}%`;
  if (size !== old) {
    port.scrollLeft = x * port.scrollWidth - port.clientWidth / 2;
    port.scrollTop = y * port.scrollHeight - port.clientHeight / 2;
  }
  try { localStorage.setItem('card-size', size); } catch { /* private window */ }
}

// The opening view: centred, with the northern strongpoint near the top.
const centre = () => {
  port.scrollLeft = (port.scrollWidth - port.clientWidth) / 2;
  const lane = port.querySelector('.lane');
  port.scrollTop = lane ? lane.offsetTop - 60 : 0;
};

// Dragging with the mouse moves the map. A short press is still an ordinary click.
function draggable() {
  let from = null, moved = false;
  port.addEventListener('pointerdown', e => {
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
    moved = true;
    document.body.classList.add('panning');
    document.getElementById('tip').hidden = true;
    port.scrollLeft = from.left - dx;
    port.scrollTop = from.top - dy;
  });
  const stop = () => { from = null; document.body.classList.remove('panning'); };
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  // Letting go after a drag must not play a card on whatever is underneath.
  port.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  port.addEventListener('dragstart', e => e.preventDefault());
}

function build(board) {
  wrap = make('div', 'mapwrap');
  const bar = make('div', 'mapbar', `<label for="card-size">Card size</label>
    <button type="button" data-step="-${STEP}" aria-label="Smaller cards">−</button>
    <input id="card-size" type="range" min="${MIN}" max="${MAX}" step="${STEP}">
    <button type="button" data-step="${STEP}" aria-label="Larger cards">+</button>
    <output for="card-size"></output>
    <button type="button" data-reset>Reset</button>
    <span>Drag or scroll to move around the map</span>`);
  port = make('div', 'viewport');
  port.tabIndex = 0;
  port.setAttribute('aria-label', 'Map. Scroll or drag to move around.');
  wrap.append(bar, port);
  bar.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) resize(size + Number(step.dataset.step));
    if (e.target.closest('[data-reset]')) { resize(100); centre(); }
  });
  bar.querySelector('input').addEventListener('input', e => resize(Number(e.target.value)));
  draggable();
  board.replaceChildren(wrap);
}

// Puts a freshly drawn map in the window without losing the player's place.
export function show(map, overlay) {
  const board = document.getElementById('board');
  const first = !wrap?.isConnected;
  if (first) build(board);
  const { scrollLeft, scrollTop } = port;
  port.replaceChildren(map);
  wrap.querySelector(':scope > .forecast')?.remove();
  wrap.append(overlay);
  resize(size);
  if (first) centre();
  else { port.scrollLeft = scrollLeft; port.scrollTop = scrollTop; }
}

// Brings a strongpoint to the middle of the part of the window that can be seen.
export function reveal(lane, top, bottom) {
  const view = lane.closest('.viewport');
  if (view) {
    scrollBy(0, view.getBoundingClientRect().top - top - 4);
    const frame = view.getBoundingClientRect(), box = lane.getBoundingClientRect();
    const height = Math.min(frame.bottom, bottom) - Math.max(frame.top, top);
    view.scrollBy(box.left + box.width / 2 - (frame.left + view.clientWidth / 2),
      box.top - Math.max(frame.top, top) - Math.max(4, (height - box.height) / 2));
  }
  // On narrow screens the map is a plain column and the page itself scrolls.
  const box = lane.getBoundingClientRect();
  if (box.top < top || box.bottom > bottom) scrollBy(0, box.top - top - Math.max(4, (bottom - top - box.height) / 2));
}
