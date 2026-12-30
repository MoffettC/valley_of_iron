// The map's still ground drawn by PixiJS (2026-12-29 17:00), and the effects layer over it.
// The hills, terrain, woods and drawn marks were about 1,350 live SVG shapes that the browser painted again on
// every zoom and drag. They are now copied once into a picture (a few textures) that PixiJS draws on a canvas
// under the strongpoints. The SVG stays in the page, hidden, as the source of the picture; it is copied again only
// when it changes ('moved': a new zoom band or a strongpoint dragged). Text (hill names) stays live, so it stays sharp.
// PixiJS, GSAP and its PixiPlugin are loaded as plain scripts from vendor/ (globals PIXI and gsap).
// If PixiJS is missing or WebGL fails, the SVG is simply left showing.
const PIXI = globalThis.PIXI, gsap = globalThis.gsap;
const SOURCES = ':scope > svg.hills, :scope > svg.terrain, :scope > .lod svg, :scope > svg.wood, :scope > svg.deco';
const STYLE = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap',
  'stroke-linejoin', 'opacity', 'vector-effect', 'display'];
const NS = 'http://www.w3.org/2000/svg';
const ok = !!PIXI && !matchMedia('(max-width:760px)').matches;
export const stats = { bakes: 0, last: 0, shapes: 0, size: '' }; // read by tests and the debug log

// Copies one shape with its looks written on it, so it draws the same outside the page's style sheet.
function copy(el) {
  const out = el.cloneNode(true);
  const from = [el, ...el.querySelectorAll('*')], to = [out, ...out.querySelectorAll('*')];
  from.forEach((node, i) => {
    const dup = to[i];
    if (node.tagName === 'text') return dup.remove();
    const cs = getComputedStyle(node);
    dup.removeAttribute('class');
    dup.setAttribute('style', STYLE.map(k => `${k}:${cs.getPropertyValue(k)}`).join(';'));
  });
  out.removeAttribute('style');
  stats.shapes += to.length;
  return out;
}

// One SVG the size of the map that holds every source shape in its place.
function compose(map) {
  const frame = map.getBoundingClientRect(), f = frame.width / map.offsetWidth || 1;
  const W = map.offsetWidth, H = map.offsetHeight;
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('xmlns', NS);
  root.setAttribute('width', W);
  root.setAttribute('height', H);
  root.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = map.querySelector(':scope > svg.bit-defs');
  if (defs) root.append(copy(defs));
  stats.shapes = 0;
  for (const el of map.querySelectorAll(SOURCES)) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || el.closest('.lod') && getComputedStyle(el.closest('.lod')).display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const w = parseFloat(cs.width) || r.width / f, h = parseFloat(cs.height) || r.height / f;
    const cx = (r.left + r.width / 2 - frame.left) / f, cy = (r.top + r.height / 2 - frame.top) / f;
    // A turned shape (a CSS transform) is put back in its place turned the same way, about its middle.
    const m = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${cx} ${cy})${m ? ` matrix(${m.a} ${m.b} ${m.c} ${m.d} 0 0)` : ''} translate(${-w / 2} ${-h / 2})`);
    g.setAttribute('opacity', cs.opacity * (el.closest('.lod') ? +getComputedStyle(el.closest('.lod')).opacity : 1));
    const svg = copy(el);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('overflow', cs.overflow === 'visible' ? 'visible' : 'hidden');
    g.append(svg);
    root.append(g);
  }
  return { svg: new XMLSerializer().serializeToString(root), W, H };
}

// Draws the SVG into canvases no bigger than the graphics card takes, at a little over screen sharpness.
async function raster({ svg, W, H }, most) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const R = Math.min(2, (devicePixelRatio || 1) * 1.25, most / Math.max(W, H), Math.sqrt(40e6 / (W * H)));
    const tile = Math.floor(Math.min(4096, most) / R);
    const tiles = [];
    for (let top = 0; top < H; top += tile) {
      const h = Math.min(tile, H - top);
      const c = document.createElement('canvas');
      c.width = Math.ceil(W * R);
      c.height = Math.ceil(h * R);
      c.getContext('2d').drawImage(img, 0, top, W, h, 0, 0, c.width, c.height);
      tiles.push({ c, top });
    }
    return { tiles, R };
  } finally { URL.revokeObjectURL(url); }
}

const apps = new WeakMap();
async function appFor(map) {
  let entry = apps.get(map);
  if (entry) return entry;
  const app = new PIXI.Application();
  await app.init({ width: 8, height: 8, backgroundAlpha: 0, autoStart: false, antialias: false, preference: 'webgl' });
  app.ticker.stop();
  app.canvas.className = 'ground-picture';
  app.canvas.setAttribute('aria-hidden', 'true');
  const gl = app.renderer.gl;
  const most = gl ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS)) : 4096;
  entry = { app, most, busy: null, again: false };
  apps.set(map, entry);
  return entry;
}

// Copies the ground into the picture. Calls that come while one is running are merged into one more.
async function bake(map) {
  const entry = await appFor(map);
  if (entry.busy) { entry.again = true; return entry.busy; }
  entry.busy = (async () => {
    const t0 = performance.now();
    map.classList.remove('baked');            // the sources must be drawn (not hidden) to read their looks
    const plan = compose(map);
    map.classList.add('baked');
    const { tiles, R } = await raster(plan, entry.most);
    const { app } = entry;
    app.renderer.resize(plan.W, plan.H, R);
    app.canvas.style.width = `${plan.W}px`;
    app.canvas.style.height = `${plan.H}px`;
    app.stage.removeChildren().forEach(s => s.destroy({ texture: true, textureSource: true }));
    for (const { c, top } of tiles) {
      const sprite = new PIXI.Sprite(PIXI.Texture.from(c));
      sprite.scale.set(1 / R);
      sprite.y = top;
      app.stage.addChild(sprite);
    }
    app.render();
    if (app.canvas.parentNode !== map) map.prepend(app.canvas);
    stats.bakes++;
    stats.last = Math.round(performance.now() - t0);
    stats.size = `${plan.W}×${plan.H} at ${R.toFixed(2)}× in ${tiles.length} piece(s)`;
    console.debug(`[map] ground picture: ${stats.shapes} shapes, ${stats.size}, ${stats.last} ms (copy ${stats.bakes}, because: ${stats.why || 'first'})`);
  })().catch(err => {
    // Anything wrong: the SVG is shown as before.
    map.classList.remove('baked');
    console.warn('[map] ground picture failed, showing the SVG', err);
  }).finally(() => {
    entry.busy = null;
    if (entry.again) { entry.again = false; later(map); }
  });
  return entry.busy;
}

// Waits for the map's own redraws (they run on the next frame) to finish, then copies, if anything in the
// sources changed. The map sends 'moved' on every refresh, so most calls find nothing to do.
const timers = new WeakMap(), dirty = new WeakSet();
const KEEP = 'svg.hills, svg.terrain, .lod, svg.wood, svg.deco, svg.bit-defs';
function later(map, wait = 160) {
  clearTimeout(timers.get(map));
  timers.set(map, setTimeout(() => { if (map.isConnected && dirty.has(map)) { dirty.delete(map); bake(map); } }, wait));
}

export function paint(map) {
  if (!ok || !map || map.dataset.pixi) return;
  map.dataset.pixi = '1';
  dirty.add(map);
  // Only a change to the ground itself, or to the map's size, calls for a new copy.
  new MutationObserver(list => {
    if (map.classList.contains('baked') && list.some(m => (m.target.closest ? m.target : m.target.parentElement)?.closest?.(KEEP))) { dirty.add(map); stats.why = 'shapes'; }
  }).observe(map, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['d', 'style', 'transform', 'class', 'points', 'x', 'y', 'width', 'height', 'viewBox'] });
  let size = '';
  new ResizeObserver(() => { const now = `${map.offsetWidth}x${map.offsetHeight}`; if (now !== size) {
      // The ground is drawn to the map's size, so the old picture is stretched to fit until the new copy is ready.
      const c = map.querySelector(':scope > canvas.ground-picture');
      if (c) Object.assign(c.style, { width: `${map.offsetWidth}px`, height: `${map.offsetHeight}px` });
      stats.why = `size ${size} → ${now}`; size = now; dirty.add(map); later(map); } }).observe(map);
  map.addEventListener('moved', () => later(map));
  later(map, 60);
}
// A new zoom band changes how the ground looks (finer detail) without changing its shapes.
export const repaint = map => { if (ok && map?.dataset.pixi) { dirty.add(map); stats.why = 'zoom band'; later(map); } };

// ---- Effects: short bursts drawn by PixiJS over the map, moved by GSAP. ----
let fx = null;
async function layer(wrap) {
  if (fx?.wrap === wrap) return fx;
  const app = new PIXI.Application();
  await app.init({ width: 8, height: 8, backgroundAlpha: 0, autoStart: false, antialias: true, resolution: devicePixelRatio || 1, autoDensity: true });
  app.canvas.className = 'fx-layer';
  app.canvas.setAttribute('aria-hidden', 'true');
  wrap.append(app.canvas);
  fx = { wrap, app, live: 0 };
  return fx;
}
const COLOURS = { V: 0xff9c86, F: 0xa9cdee, fire: 0xffd27a, smoke: 0x9a9a88 };
const RECIPE = {
  shell: { n: 26, colour: 'fire', reach: 70, smoke: 6, flash: true },
  hit: { n: 14, colour: 'fire', reach: 40, smoke: 3 },
  fire: { n: 18, colour: 'fire', reach: 55, up: true },
  assault: { n: 12, colour: 'V', reach: 45 },
  capture: { n: 34, colour: 'side', reach: 95, smoke: 8, flash: true },
};

// A burst at a strongpoint: sparks fly out and fade, smoke rises, an optional flash.
export async function burst(lane, kind, side) {
  const recipe = RECIPE[kind];
  const wrap = lane?.closest('.mapwrap');
  if (!ok || !gsap || !recipe || !wrap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { app } = await layer(wrap);
  const port = wrap.querySelector('.viewport'), box = port.getBoundingClientRect(), at = wrap.getBoundingClientRect();
  if (app.renderer.width !== Math.round(box.width * app.renderer.resolution)) {
    app.renderer.resize(box.width, box.height);
  }
  Object.assign(app.canvas.style, { left: `${box.left - at.left}px`, top: `${box.top - at.top}px` });
  const r = lane.getBoundingClientRect();
  const x = r.left + r.width / 2 - box.left, y = r.top + r.height * 0.4 - box.top;
  const scale = r.width / 155; // 1 at 100% zoom, bigger when zoomed in
  const colour = recipe.colour === 'side' ? COLOURS[side] || COLOURS.fire : COLOURS[recipe.colour];
  const tl = gsap.timeline({ onComplete: () => { fx.live--; group.destroy({ children: true }); if (!fx.live) app.ticker.stop(), app.render(); } });
  const group = new PIXI.Container();
  app.stage.addChild(group);
  fx.live++;
  app.ticker.start();
  if (recipe.flash) {
    const flash = new PIXI.Graphics().circle(0, 0, 60 * scale).fill({ color: 0xfff3d0, alpha: 0.55 });
    flash.position.set(x, y);
    flash.scale.set(0.2);
    group.addChild(flash);
    tl.to(flash.scale, { x: 1.4, y: 1.4, duration: 0.35, ease: 'power2.out' }, 0).to(flash, { alpha: 0, duration: 0.35 }, 0.05);
  }
  for (let i = 0; i < recipe.n; i++) {
    const p = new PIXI.Graphics().circle(0, 0, (1.8 + Math.random() * 2.4) * scale).fill(colour);
    p.position.set(x, y);
    group.addChild(p);
    const a = recipe.up ? -Math.PI / 2 + (Math.random() - 0.5) * 1.4 : Math.random() * Math.PI * 2;
    const d = recipe.reach * scale * (0.4 + Math.random() * 0.6);
    const t = 0.45 + Math.random() * 0.4;
    tl.to(p, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 12 * scale, alpha: 0, duration: t, ease: 'power3.out' }, Math.random() * 0.12);
  }
  for (let i = 0; i < (recipe.smoke || 0); i++) {
    const s = new PIXI.Graphics().circle(0, 0, 12 * scale).fill({ color: COLOURS.smoke, alpha: 0.35 });
    s.position.set(x + (Math.random() - 0.5) * 40 * scale, y);
    s.scale.set(0.4);
    group.addChild(s);
    const t = 1.1 + Math.random() * 0.6;
    tl.to(s, { y: y - (40 + Math.random() * 40) * scale, alpha: 0, duration: t, ease: 'sine.out' }, 0.1 + i * 0.06)
      .to(s.scale, { x: 1.6 + Math.random(), y: 1.6 + Math.random(), duration: t, ease: 'sine.out' }, 0.1 + i * 0.06);
  }
}
export const debugFx = () => fx && { started: fx.app.ticker.started, live: fx.live, kids: fx.app.stage.children.map(g => g.children.slice(0, 3).map(c => [Math.round(c.x), Math.round(c.y), +c.alpha.toFixed(2)])) };
