// The map's ground drawn by PixiJS (2026-12-29 17:00; one world layer since 21:15), and the effects layer over it.
// One WebGL canvas the size of the map window sits behind it and draws, in ground coordinates, moved and scaled with
// the scroll and the zoom (sync):
//   far:   the country out to the edge of the scroll area (far.js): hills, woods, roads, gun pits, drawn from data;
//   outer: the near ring round the camp (terrain.js, decor.js), copied from the SVG into a picture at modest sharpness;
//   inner: the camp map itself, copied the same way at a little over screen sharpness.
// The SVG stays in the page, hidden (.map.baked), as the source of the pictures; it is copied again only when it
// changes (a shape changes, the map changes size, a new zoom band). Text stays live page text, so it stays sharp.
// PixiJS, GSAP and its PixiPlugin are loaded as plain scripts from vendor/ (globals PIXI and gsap).
// If PixiJS is missing or WebGL fails, the SVG is simply left showing.
import { FAR, ROADS, GUNS, FLAK, AREAS } from './far.js';
const PIXI = globalThis.PIXI, gsap = globalThis.gsap;
const SOURCES = ':scope > svg.hills, :scope > svg.terrain, :scope > .lod svg, :scope > svg.wood, :scope > svg.deco';
const STYLE = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap',
  'stroke-linejoin', 'opacity', 'vector-effect', 'display'];
const NS = 'http://www.w3.org/2000/svg';
const ok = !!PIXI && !matchMedia('(max-width:760px)').matches;
export const stats = { bakes: 0, last: 0, shapes: 0, size: '' }; // read by tests and the debug log

// Copies one shape with its looks written on it, so it draws the same outside the page's style sheet.
// R: canvas pixels to a map pixel. A line drawn with non-scaling-stroke is that many canvas pixels wide whatever the
// picture's size, so its width is multiplied by R to stay the same on the map at every sharpness (2026-12-29 21:27:
// the ring, drawn at lower sharpness, had heavier lines than the camp).
function copy(el, R = 1) {
  const out = el.cloneNode(true);
  const from = [el, ...el.querySelectorAll('*')], to = [out, ...out.querySelectorAll('*')];
  from.forEach((node, i) => {
    const dup = to[i];
    if (node.tagName === 'text') return dup.remove();
    const cs = getComputedStyle(node);
    dup.removeAttribute('class');
    let style = STYLE.map(k => `${k}:${cs.getPropertyValue(k)}`).join(';');
    if (cs.getPropertyValue('vector-effect') === 'non-scaling-stroke') style += `;stroke-width:${(parseFloat(cs.strokeWidth) || 1) * R}px`;
    else if (dup.getAttribute('vector-effect') === 'non-scaling-stroke' || node.getAttribute('vector-effect') === 'non-scaling-stroke') {
      style += `;stroke-width:${(parseFloat(node.getAttribute('stroke-width') || cs.strokeWidth) || 1) * R}px`;
    }
    dup.setAttribute('style', style);
  });
  out.removeAttribute('style');
  stats.shapes += to.length;
  return out;
}

// One SVG holding every source shape in its place, covering `area` (map pixels), less `hole` if given.
function compose(map, area, hole, R = 1) {
  const frame = map.getBoundingClientRect(), f = frame.width / map.offsetWidth || 1;
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('xmlns', NS);
  root.setAttribute('width', area.w);
  root.setAttribute('height', area.h);
  root.setAttribute('viewBox', `${area.x} ${area.y} ${area.w} ${area.h}`);
  const defs = map.querySelector(':scope > svg.bit-defs');
  if (defs) root.append(copy(defs, R));
  let into = root;
  if (hole) {
    // The ring round the camp leaves out the camp itself, which is drawn sharper on top.
    root.insertAdjacentHTML('beforeend', `<clipPath id="ring-cut"><path clip-rule="evenodd" d="M${area.x} ${area.y}h${area.w}v${area.h}h${-area.w}z M${hole.x} ${hole.y}v${hole.h}h${hole.w}v${-hole.h}z"/></clipPath>`);
    into = document.createElementNS(NS, 'g');
    into.setAttribute('clip-path', 'url(#ring-cut)');
    root.append(into);
  }
  stats.shapes = 0;
  for (const el of map.querySelectorAll(SOURCES)) {
    const cs = getComputedStyle(el), lod = el.closest('.lod');
    if (cs.display === 'none' || lod && getComputedStyle(lod).display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const w = parseFloat(cs.width) || r.width / f, h = parseFloat(cs.height) || r.height / f;
    const cx = (r.left + r.width / 2 - frame.left) / f, cy = (r.top + r.height / 2 - frame.top) / f;
    // Outside the area (with room for overflowing strokes): not needed.
    const reach = Math.max(w, h);
    if (!el.matches('svg.terrain, svg.hills') && (cx + reach < area.x || cx - reach > area.x + area.w || cy + reach < area.y || cy - reach > area.y + area.h)) continue;
    // A turned shape (a CSS transform) is put back in its place turned the same way, about its middle.
    const m = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${cx} ${cy})${m ? ` matrix(${m.a} ${m.b} ${m.c} ${m.d} 0 0)` : ''} translate(${-w / 2} ${-h / 2})`);
    g.setAttribute('opacity', cs.opacity * (lod ? +getComputedStyle(lod).opacity : 1));
    const svg = copy(el, R);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('overflow', cs.overflow === 'visible' ? 'visible' : 'hidden');
    g.append(svg);
    into.append(g);
  }
  return new XMLSerializer().serializeToString(root);
}

// Draws an SVG into canvases no bigger than the graphics card takes, `R` canvas pixels to a map pixel.
async function raster(svg, area, R, most) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const tile = Math.floor(Math.min(4096, most) / R);
    const tiles = [];
    for (let top = 0; top < area.h; top += tile) {
      for (let left = 0; left < area.w; left += tile) {
        const w = Math.min(tile, area.w - left), h = Math.min(tile, area.h - top);
        const c = document.createElement('canvas');
        c.width = Math.ceil(w * R);
        c.height = Math.ceil(h * R);
        c.getContext('2d').drawImage(img, left, top, w, h, 0, 0, c.width, c.height);
        tiles.push({ c, x: area.x + left, y: area.y + top });
      }
    }
    return tiles;
  } finally { URL.revokeObjectURL(url); }
}
const sprites = (layer, tiles, R, dx, dy) => {
  layer.removeChildren().forEach(s => s.destroy({ texture: true, textureSource: true }));
  for (const { c, x, y } of tiles) {
    const sprite = new PIXI.Sprite(PIXI.Texture.from(c));
    sprite.scale.set(1 / R);
    sprite.position.set(dx + x, dy + y);
    layer.addChild(sprite);
  }
};

// ---- The world layer: one per map window ----
const worlds = new WeakMap();
let current = null;
async function worldFor(map) {
  let w = worlds.get(map);
  if (w) return w;
  const wrap = map.closest('.mapwrap'), port = map.closest('.viewport');
  if (!wrap || !port) throw new Error('map not in its window yet');
  const app = new PIXI.Application();
  await app.init({ width: 8, height: 8, backgroundAlpha: 0, autoStart: false, antialias: true, preference: 'webgl',
    resolution: Math.min(2, devicePixelRatio || 1), autoDensity: true });
  app.ticker.stop();
  app.canvas.className = 'world-layer';
  app.canvas.setAttribute('aria-hidden', 'true');
  const gl = app.renderer.gl;
  const most = gl ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192) : 4096;
  // camp: map pixels at the size the pictures were made (W0 × H0), stretched to the map's size now until the next copy.
  const world = new PIXI.Container(), camp = new PIXI.Container();
  const far = new PIXI.Container(), outer = new PIXI.Container(), inner = new PIXI.Container();
  camp.addChild(far, outer, inner);
  world.addChild(camp);
  app.stage.addChild(world);
  w = { map, wrap, port, app, world, camp, far, outer, inner, most, busy: null, again: false, size: '', W0: 0, H0: 0 };
  worlds.set(map, w);
  wrap.prepend(app.canvas);
  wrap.classList.add('world');
  current = w;
  port.addEventListener('scroll', () => sync(w), { passive: true });
  new ResizeObserver(() => sync(w)).observe(port);
  return w;
}

// Puts the world where the ground is now: called after every scroll and zoom change, and draws at once.
function sync(w = current) {
  if (!w?.map.isConnected) return;
  const { app, port, world, wrap } = w, ground = w.map.parentElement;
  const box = port.getBoundingClientRect(), at = wrap.getBoundingClientRect(), g = ground.getBoundingClientRect();
  const left = box.left + port.clientLeft, top = box.top + port.clientTop;
  const cw = port.clientWidth, ch = port.clientHeight;
  if (w.size !== `${cw}x${ch}`) {
    w.size = `${cw}x${ch}`;
    app.renderer.resize(cw, ch);
  }
  Object.assign(app.canvas.style, { left: `${left - at.left}px`, top: `${top - at.top}px` });
  const f = g.width / ground.offsetWidth || 1;
  world.scale.set(f);
  world.position.set(g.left - left, g.top - top);
  const { map, camp } = w;
  camp.position.set(map.offsetLeft, map.offsetTop);
  if (w.W0) camp.scale.set(map.offsetWidth / w.W0, map.offsetHeight / w.H0);
  // Drawn once per change: the scroll event that follows a move already drawn here finds nothing new.
  const key = [w.size, f, world.x, world.y, camp.x, camp.y, camp.scale.x, camp.scale.y, w.version].join();
  if (key === w.drawn) return;
  w.drawn = key;
  const t0 = performance.now();
  app.render();
  stats.renders = (stats.renders || 0) + 1;
  stats.renderMs = (stats.renderMs || 0) + performance.now() - t0;
}
export const syncWorld = () => current && sync(current);

// The far country, drawn from far.js in ground pixels. Lines and marks are sized for 100% and scale with the zoom.
let woodTexture = null;
async function woodPicture(fill) {
  if (woodTexture) return woodTexture;
  const CROWN = 'M0-7a5 5 0 0 1 5 5a4 4 0 0 1-2 7H1v3h-2V5h-2a4 4 0 0 1-2-7a5 5 0 0 1 5-5z';
  const crowns = [[10, 16], [26, 9], [40, 20], [57, 10], [72, 19], [20, 34], [50, 38], [68, 40], [82, 33]]
    .map(([a, b], i) => `<path transform="translate(${a} ${b}) scale(${i % 3 ? 1 : 1.3})" d="${CROWN}"/>`).join('');
  const svg = `<svg xmlns="${NS}" width="184" height="108" viewBox="0 0 92 54" fill="${fill}">${crowns}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 184; c.height = 108;
  c.getContext('2d').drawImage(img, 0, 0);
  return (woodTexture = PIXI.Texture.from(c));
}
const colour = v => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = v || '#000'; return c.fillStyle; };
const rand = n => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
async function drawFar(w) {
  const { map, far } = w;
  far.removeChildren().forEach(c => c.destroy({ children: true }));
  const W = w.W0, H = w.H0;
  const X = x => x / 100 * W, Y = y => y / 100 * H;
  const cs = getComputedStyle(map);
  const sideF = colour(cs.getPropertyValue('--f').trim() || '#6f9fc8'), sideV = colour(cs.getPropertyValue('--v').trim() || '#c8644f');
  const paper = 0xcbbf94;
  const g = new PIXI.Graphics();
  // The hills' contours come from the one height field (relief.js) and are in the ring picture.
  // Roads (dashed), rivers and streams.
  const dashed = (pts, dash, gap) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.hypot(x1 - x0, y1 - y0);
      for (let d = 0; d < len; d += dash + gap) {
        const a = d / len, b = Math.min(1, (d + dash) / len);
        g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a).lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
      }
    }
    g.stroke({ width: 2, color: paper, alpha: 0.3 });
  };
  for (const { kind, points } of ROADS) {
    const pts = points.map(([x, y]) => [X(x), Y(y)]);
    if (kind === 'road') { dashed(pts, 9, 5); continue; }
    g.moveTo(...pts[0]);
    pts.slice(1).forEach(p => g.lineTo(...p));
    g.stroke(kind === 'river' ? { width: 10, color: sideF, alpha: 0.45, cap: 'round', join: 'round' } : { width: 3, color: sideF, alpha: 0.3, cap: 'round', join: 'round' });
  }
  // Assembly areas: a dotted ring.
  for (const [x, y, aw, ah] of AREAS) {
    const pts = [];
    for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2; pts.push([X(x + aw / 2 + Math.cos(t) * aw / 2), Y(y + ah / 2 + Math.sin(t) * ah / 2)]); }
    dashed(pts, 3, 9);
  }
  // Viet Minh gun pits: a pit and a barrel, pointing at the camp; flak: a ring with a cross.
  for (const [x, y] of GUNS) {
    const px = X(x), py = Y(y), ang = Math.atan2(Y(52) - py, X(55) - px);
    g.circle(px, py, 9).fill({ color: sideV, alpha: 0.55 });
    g.moveTo(px, py).lineTo(px + Math.cos(ang) * 22, py + Math.sin(ang) * 22).stroke({ width: 4, color: sideV, alpha: 0.55 });
  }
  for (const [x, y] of FLAK) {
    const px = X(x), py = Y(y);
    g.circle(px, py, 12).stroke({ width: 3, color: sideV, alpha: 0.5 });
    g.moveTo(px - 8, py).lineTo(px + 8, py).moveTo(px, py - 8).lineTo(px, py + 8).stroke({ width: 3, color: sideV, alpha: 0.5 });
  }
  far.addChild(g);
  // Woods: one picture of a clump, placed many times on a jittered grid outside the near ring.
  const wood = await woodPicture(colour(getComputedStyle(map.querySelector('svg.wood') || map).fill) || '#86a266');
  const step = 13, { near } = FAR;
  for (let y = FAR.y0, i = 900; y <= FAR.y1; y += step) {
    for (let x = FAR.x0; x <= FAR.x1; x += step, i += 3) {
      const px = x + (rand(i) - 0.5) * step * 0.8, py = y + (rand(i + 1) - 0.5) * step * 0.8;
      if (px > near.x0 && px < near.x1 && py > near.y0 && py < near.y1) continue;
      if (rand(i + 2) < 0.3) continue;
      const s = new PIXI.Sprite(wood);
      s.scale.set(0.5 * (0.8 + rand(i + 2) * 0.5));
      s.position.set(X(px), Y(py));
      s.alpha = 0.38;
      far.addChild(s);
    }
  }
}

// Copies the ground into the pictures. Calls that come while one is running are merged into one more.
async function bake(map) {
  const w = await worldFor(map);
  if (w.busy) { w.again = true; return w.busy; }
  w.busy = (async () => {
    const t0 = performance.now();
    map.classList.remove('baked');            // the sources must be drawn (not hidden) to read their looks
    const W = map.offsetWidth, H = map.offsetHeight;
    const camp = { x: 0, y: 0, w: W, h: H };
    // The ring picture covers the whole far country, so the contours (one height field) run on unbroken.
    const ring = { x: Math.round(FAR.x0 / 100 * W), y: Math.round(FAR.y0 / 100 * H), w: Math.round((FAR.x1 - FAR.x0) / 100 * W), h: Math.round((FAR.y1 - FAR.y0) / 100 * H) };
    const Ri = Math.min(2, (devicePixelRatio || 1) * 1.25, Math.sqrt(30e6 / (W * H)));
    // The ring (the far country) is backdrop, drawn at modest sharpness: half the pixels it had, so it is made and
    // sent to the graphics card in about half the time (2026-12-29 22:18).
    const Ro = Math.min(0.85, Math.sqrt(12e6 / (ring.w * ring.h)));
    const campSvg = compose(map, camp, null, Ri), shapes = stats.shapes;
    const ringSvg = compose(map, ring, camp, Ro);
    map.classList.add('baked');
    const [campTiles, ringTiles] = await Promise.all([raster(campSvg, camp, Ri, w.most), raster(ringSvg, ring, Ro, w.most)]);
    w.W0 = W; w.H0 = H;
    sprites(w.inner, campTiles, Ri, 0, 0);
    sprites(w.outer, ringTiles, Ro, 0, 0);
    await drawFar(w);
    w.version = (w.version || 0) + 1;
    sync(w);
    stats.bakes++;
    stats.last = Math.round(performance.now() - t0);
    stats.size = `camp ${W}×${H} at ${Ri.toFixed(2)}× (${campTiles.length} piece(s)), ring at ${Ro.toFixed(2)}× (${ringTiles.length}), far ${w.far.children.length} items`;
    console.debug(`[map] ground picture: ${shapes} shapes, ${stats.size}, ${stats.last} ms (copy ${stats.bakes}, because: ${stats.why || 'first'})`);
  })().catch(err => {
    // Anything wrong: the SVG is shown as before.
    map.classList.remove('baked');
    console.warn('[map] ground picture failed, showing the SVG', err);
  }).finally(() => {
    w.busy = null;
    if (w.again) { w.again = false; dirty.add(map); later(map); }
  });
  return w.busy;
}

// Waits for the map's own redraws (they run on the next frame) to finish, then copies, if anything in the
// sources changed. The map sends 'moved' on every refresh, so most calls find nothing to do.
const timers = new WeakMap(), dirty = new WeakSet();
const KEEP = 'svg.hills, svg.terrain, .lod, svg.wood, svg.deco, svg.bit-defs';
// The copy itself takes a moment, so it waits for a quiet spell (no clicks being answered) to do it (2026-12-29 21:51).
const idle = (f, timeout) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout }) : setTimeout(f, 0));
function later(map, wait = 400) {
  clearTimeout(timers.get(map));
  timers.set(map, setTimeout(() => idle(() => { if (map.isConnected && dirty.has(map)) { dirty.delete(map); bake(map); } }, 2000), wait));
}

// The first picture of a map is made at once (not in a quiet moment), and the opening playback waits for it
// (groundReady), so the animations do not stutter while it is made (2026-12-29 22:20).
let firstReady = Promise.resolve(), markReady = null;
export const groundReady = (most = 3000) => Promise.race([firstReady, new Promise(r => setTimeout(r, most))]);
export function paint(map) {
  if (!ok || !map || map.dataset.pixi) return;
  map.dataset.pixi = '1';
  firstReady = new Promise(r => { markReady = r; });
  setTimeout(() => { dirty.delete(map); bake(map).finally(() => markReady?.()); }, 60);
  dirty.add(map);
  // Only a change to the ground itself, or to the map's size, calls for a new copy.
  new MutationObserver(list => {
    if (map.classList.contains('baked') && list.some(m => (m.target.closest ? m.target : m.target.parentElement)?.closest?.(KEEP))) { dirty.add(map); stats.why = 'shapes'; }
  }).observe(map, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['d', 'style', 'transform', 'class', 'points', 'x', 'y', 'width', 'height', 'viewBox'] });
  let size = '';
  new ResizeObserver(() => {
    const now = `${map.offsetWidth}x${map.offsetHeight}`;
    if (now !== size) {
      // The pictures are stretched to the new size (sync) until the new copy is ready.
      syncWorld();
      // A small change (a card grew by a unit) is only stretched; a real change in size is copied again.
      const [ow, oh] = size.split('x').map(Number), w = worlds.get(map);
      const base = w?.W0 ? [w.W0, w.H0] : [ow, oh];
      const big = !base[0] || Math.abs(map.offsetWidth / base[0] - 1) > 0.04 || Math.abs(map.offsetHeight / base[1] - 1) > 0.04;
      if (big) { stats.why = `size ${size} → ${now}`; dirty.add(map); later(map); }
      size = now;
    }
  }).observe(map);
  map.addEventListener('moved', () => later(map));
}
// A new zoom band changes how the ground looks (finer detail) without changing its shapes.
export const repaint = map => { if (ok && map?.dataset.pixi) { dirty.add(map); stats.why = 'zoom band'; later(map); } };

// ---- Effects: short bursts drawn by PixiJS over the map, moved by GSAP. ----
let fx = null, fxApp = null;
// The effects canvas is made once, ahead of time if possible (warmPixi, on the title screen), and moved into whichever
// map window is showing: the first burst of a game used to wait for it to be made (2026-12-29 22:20).
async function fxAppReady() {
  if (fxApp) return fxApp;
  fxApp = (async () => {
    const app = new PIXI.Application();
    await app.init({ width: 8, height: 8, backgroundAlpha: 0, autoStart: false, antialias: true, resolution: devicePixelRatio || 1, autoDensity: true });
    app.canvas.className = 'fx-layer';
    app.canvas.setAttribute('aria-hidden', 'true');
    return app;
  })();
  return fxApp;
}
async function layer(wrap) {
  if (fx?.wrap === wrap) return fx;
  const app = await fxAppReady();
  wrap.append(app.canvas);
  fx = { wrap, app, live: fx?.live || 0 };
  return fx;
}
// Makes the effects canvas and draws one of each shape off screen, so the graphics card has its programs ready.
export async function warmPixi() {
  if (!ok) return;
  const app = await fxAppReady();
  const g = new PIXI.Graphics().circle(0, 0, 4).fill(0xffffff).circle(10, 0, 4).fill({ color: 0xffffff, alpha: 0.4 });
  app.stage.addChild(g);
  app.render();
  g.destroy();
  app.render();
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
