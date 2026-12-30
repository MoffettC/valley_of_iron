// The lie of the land as one height field, drawn as contour lines like a survey sheet.
// Every hill feeds the same field, so neighbours merge into ridges and saddles and no two lines ever cross.
// Coordinates are per cent of the map and run past 0-100 into the open country. A sketch, not a survey.
const rand = n => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

// Hills as [across, down, half-width, half-depth, height].
const MAIN = [[8, 8, 17, 9, .8], [92, 7, 16, 9, .9], [50, 2, 14, 6, .55], [96, 38, 14, 14, 1.05], [3, 48, 12, 13, .85],
  [84, 62, 13, 8, .6], [12, 88, 18, 9, .7], [88, 92, 17, 10, .8], [28, 4, 10, 6, .5], [72, 6, 9, 6, .6],
  [2, 22, 9, 10, .8], [98, 72, 10, 12, .85], [2, 74, 8, 9, .6], [50, 98, 15, 6, .45], [68, 97, 9, 5, .5]];
// The surrounding ranges: a jittered grid beyond the edges of the map, higher the further out, out to the edge of
// the far country (far.js; 2026-12-29 21:29: one height field for all of it, so its contours join the near ones).
import { FAR, RIDGES } from './far.js';
const OUTER = [];
for (let y = FAR.y0 + 6, i = 1; y <= FAR.y1 - 6; y += 16) {
  for (let x = FAR.x0 + 6; x <= FAR.x1 - 6; x += 16, i += 4) {
    const px = x + (rand(i) - 0.5) * 13, py = y + (rand(i + 1) - 0.5) * 13;
    if (px > -3 && px < 103 && py > -3 && py < 103) continue;
    const out = Math.min(1, Math.max(-px, px - 100, -py, py - 100) / 40);
    OUTER.push([px, py, 9 + rand(i + 2) * 8, 7 + rand(i + 3) * 7, 0.3 + rand(i + 2) * 0.45 + out * 0.35]);
  }
}
// The named ranges of the far country: the eastern heights stand highest.
for (const [x, y, rx, ry] of RIDGES) OUTER.push([x, y, rx * 0.8, ry * 0.8, x > 100 ? 1.35 : 1.15]);

// Smooth noise, the same every time.
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const at = (a, b) => rand(a * 57 + b * 113);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
  const low = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
  return (top + (low - top) * sy) * 2 - 1;
}

// The field covers the far country too; it is wider than tall. NX × NY points.
const FROMX = FAR.x0 - 5, TOX = FAR.x1 + 5, FROMY = FAR.y0 - 5, TOY = FAR.y1 + 5, STEP = 0.75;
const NX = Math.round((TOX - FROMX) / STEP) + 1, NY = Math.round((TOY - FROMY) / STEP) + 1, NN = NX * NY;

function field(extra) {
  const sum = new Float64Array(NN);
  // Each point is nudged a little before it is measured, which makes spurs and gullies.
  const wx = new Float32Array(NN), wy = new Float32Array(NN);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = FROMX + i * STEP, y = FROMY + j * STEP, k = j * NX + i;
      wx[k] = x + 2.6 * noise(x / 9, y / 9) + 1.1 * noise(x / 3.7 + 40, y / 3.7);
      wy[k] = y + 2.6 * noise(x / 9 + 17, y / 9 + 31) + 1.1 * noise(x / 3.7, y / 3.7 + 40);
    }
  }
  for (const [hx, hy, rx, ry, h] of [...MAIN, ...OUTER, ...extra]) {
    const span = (c, r, from, n) => [Math.max(0, Math.floor((c - r - 5 - from) / STEP)), Math.min(n - 1, Math.ceil((c + r + 5 - from) / STEP))];
    const [i0, i1] = span(hx, rx * 1.5, FROMX, NX), [j0, j1] = span(hy, ry * 1.5, FROMY, NY);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * NX + i, dx = (wx[k] - hx) / (rx * 1.5), dy = (wy[k] - hy) / (ry * 1.5), d = dx * dx + dy * dy;
        // A soft maximum: overlapping hills join at a saddle instead of piling up.
        if (d < 1) sum[k] += (h * (1 - d) * (1 - d)) ** 3;
      }
    }
  }
  const out = new Float32Array(NN);
  for (let j = 1; j < NY - 1; j++) {
    for (let i = 1; i < NX - 1; i++) out[j * NX + i] = Math.cbrt(sum[j * NX + i]); // the rim stays at 0, so every line closes
  }
  return out;
}

// Marching squares, with the pieces joined into closed loops.
function loops(h, level) {
  const next = new Map(), where = new Map();
  const cross = (a, b) => {
    const key = a < b ? a * NN + b : b * NN + a;
    if (!where.has(key)) {
      const t = (level - h[a]) / (h[b] - h[a]);
      where.set(key, [a % NX + (b % NX - a % NX) * t, Math.floor(a / NX) + (Math.floor(b / NX) - Math.floor(a / NX)) * t]);
    }
    return key;
  };
  const join = (p, q) => {
    (next.get(p) || next.set(p, []).get(p)).push(q);
    (next.get(q) || next.set(q, []).get(q)).push(p);
  };
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const c = [j * NX + i, j * NX + i + 1, (j + 1) * NX + i + 1, (j + 1) * NX + i];
      const up = c.map(k => h[k] > level);
      const cuts = [0, 1, 2, 3].filter(e => up[e] !== up[(e + 1) % 4]).map(e => cross(c[e], c[(e + 1) % 4]));
      if (cuts.length === 2) join(cuts[0], cuts[1]);
      if (cuts.length === 4) {
        const mid = (h[c[0]] + h[c[1]] + h[c[2]] + h[c[3]]) / 4 > level;
        const turn = mid === up[0] ? 0 : 3;
        join(cuts[turn], cuts[(turn + 1) % 4]);
        join(cuts[(turn + 2) % 4], cuts[(turn + 3) % 4]);
      }
    }
  }
  const seen = new Set(), rings = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const ring = [];
    for (let at = start; at !== undefined; at = next.get(at).find(k => !seen.has(k))) {
      seen.add(at);
      ring.push(where.get(at));
    }
    if (ring.length > 5) rings.push(ring);
  }
  return rings;
}

// One path for all the lines at a height, in pixels of a map w by h.
function path(rings, w, h) {
  const px = ([i, j]) => [(FROMX + i * STEP) * w / 100, (FROMY + j * STEP) * h / 100];
  const fix = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  return rings.map(ring => {
    const pts = ring.map(px), n = pts.length;
    return `M${fix(mid(pts[n - 1], pts[0]))}${pts.map((p, i) => `Q${fix(p)} ${fix(mid(p, pts[(i + 1) % n]))}`).join('')}Z`;
  }).join('');
}

const BASE = 0.1, GAP = 0.12;
let last = {};

// The rings at every height depend only on where the hills are, not on the map's size, so they are kept apart from the
// paths (which are in the map's pixels) and can be worked out ahead, on the title screen (preload.js; 2026-12-29 21:54).
let worked = {};
const keyOf = extra => JSON.stringify(extra.map(e => e.map(n => Math.round(n * 10))));
export function ringsFor(extra) {
  const key = keyOf(extra);
  if (worked.key === key) return worked.levels;
  const height = field(extra);
  const levels = [];
  for (let k = 0, level = BASE; level < 1.45; k++, level = BASE + k * GAP / 2) {
    const rings = loops(height, level);
    if (rings.length) levels.push({ kind: k % 2 ? 'minor' : k % 8 === 0 ? 'index' : 'main', rings });
  }
  worked = { key, levels };
  return levels;
}
// The same work in a background worker (relief-worker.js; 2026-12-29 22:18), so the page never waits for it. Falls back
// to doing it here if workers are not available. Resolves when the rings for `extra` are ready.
let worker = null, asked = new Map();
export function ringsLater(extra) {
  const key = keyOf(extra);
  if (worked.key === key) return Promise.resolve();
  if (asked.has(key)) return asked.get(key);
  if (worker === null) {
    try {
      worker = new Worker(new URL('./relief-worker.js', import.meta.url), { type: 'module' });
    } catch { worker = false; }
  }
  if (!worker) { ringsFor(extra); return Promise.resolve(); }
  const job = new Promise(done => {
    const hear = e => {
      if (e.data.key !== key) return;
      worker.removeEventListener('message', hear);
      asked.delete(key);
      worked = { key, levels: e.data.levels };
      done();
    };
    worker.addEventListener('message', hear);
    worker.addEventListener('error', () => { worker = false; ringsFor(extra); done(); }, { once: true });
    worker.postMessage({ key, extra });
  });
  asked.set(key, job);
  return job;
}
export const warmRelief = extra => ringsLater(extra);

// The contour paths for a map of this size: main lines (every fourth one an index line) and the finer ones between.
export function relief(w, h, extra) {
  const key = JSON.stringify([w, h, extra.map(e => e.map(n => Math.round(n * 10)))]);
  if (last.key === key) return last.lines;
  const lines = ringsFor(extra).map(({ kind, rings }) => ({ kind, d: path(rings, w, h) }));
  last = { key, lines };
  return lines;
}
