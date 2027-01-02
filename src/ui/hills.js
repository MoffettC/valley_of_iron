import { relief, warmRelief, ringsLater } from './relief.js';
import { shift } from './follow.js';
import { groundOf } from './arrange.js';

// The high ground of the valley, added to the height field so the contours show it.
// Hills sit where the reference maps put them, whether or not a strongpoint card covers part of them:
// Gabrielle's long hill, the two knolls north of Anne-Marie, the three of Béatrice, the eastern Dominiques and
// Élianes, Mont Fictif, Mont Chauve and the spur south-east of Béatrice. Everything west of the river is flat.
const NS = 'http://www.w3.org/2000/svg';
// Hills as [across, down, half-width, half-depth, height], in per cent of the map.
const SUMMITS = [
  [52, 9.5, 5.5, 8.5, 1.15],                                                     // Gabrielle
  [17, 26.5, 4.5, 3.8, 0.85], [24, 24.5, 5, 4.2, 0.95],                           // Anne-Marie 1 and 2
  [80, 17, 4.8, 4, 0.95], [85, 22, 4.6, 4, 0.9], [75, 23.5, 4.4, 3.8, 0.85],    // Béatrice 1, 2, 3
  [63.5, 35, 6, 4.8, 1], [73, 40.5, 6.5, 5.2, 1.05], [77.5, 44, 2.8, 2.2, 0.6],   // Dominique 1 (490), 2 (505), 486
  [73, 52.5, 5.8, 4.6, 1], [64.5, 55.5, 4.8, 4, 0.8], [69.5, 64, 6.2, 4.8, 1.05],   // Éliane 1 (468), 4, 2 (464)
  [82, 60, 3.4, 2.6, 0.7], [79, 68, 3.8, 3, 0.8],                                   // Mont Fictif, Mont Chauve
  [83, 29.5, 2.6, 2.6, 0.55], [86, 33, 2.6, 2.8, 0.6], [88, 37, 2.6, 2.8, 0.55], // the spur
];
// Which strongpoint each hill above moves with when it is dragged, in the same order.
const OWNERS = ['gabrielle', 'annemarie', 'annemarie', 'beatrice', 'beatrice', 'beatrice', 'dominique', 'dominique', 'dominique',
  'eliane', 'eliane', 'eliane', 'eliane', 'eliane', 'beatrice', 'beatrice', 'beatrice'];
const NAMES = {
  gabrielle: 'Doc Lap hill', beatrice: 'Him Lam hills', annemarie: 'Ban Keo · partly high ground',
  dominique: 'The Five Hills · Dominique', eliane: 'The Five Hills · Éliane',
  huguette: 'Valley floor', claudine: 'Valley floor', isabelle: 'Valley floor',
};
const node = (tag, attrs, text) => {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (text) n.textContent = text;
  return n;
};

let watcher, settle;
// Sheets already worked out, so going back to a zoom level costs nothing.
const sheets = [];
// Working out the contours is the costly part. While the layout only shifts a little, the old lines are stretched to fit.
const close = (a, b) => a.length === b.length && a.every((s, i) => s.every((v, k) => Math.abs(v - b[i][k]) < 0.5));

// Each strongpoint card carries the piece of the contour sheet that lies under it, so its lines run on from the map.
const LINE = { minor: 0.07, main: 0.2, index: 0.34 };
function beneath(map, drawn) {
  // Every closed line with the box round it, so a card only takes the ones that cross it.
  drawn.rings ||= drawn.lines.flatMap(l => l.d.split('Z').filter(Boolean).map(d => {
    const n = d.match(/-?[\d.]+/g).map(Number), x = n.filter((_, i) => !(i % 2)), y = n.filter((_, i) => i % 2);
    return { kind: l.kind, d: `${d}Z`, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] };
  }).filter(({ box }) => box[0] < drawn.w && box[2] > 0 && box[1] < drawn.h && box[3] > 0)); // cards sit on the map, never out in the far country
  const across = drawn.w / map.offsetWidth, down = drawn.h / map.offsetHeight;
  const lanes = [...map.querySelectorAll(':scope > [data-point]')].map(lane => ({ lane, x: lane.offsetLeft * across, y: lane.offsetTop * down, w: lane.offsetWidth * across, h: lane.offsetHeight * down }));
  for (const { lane, x, y, w, h } of lanes) {
    // Only the cards that moved or changed size get a new piece of the sheet.
    // A shift of a few pixels (the map a little taller after a card grew) is not worth a new piece (2026-12-29 21:51).
    const was = lane.contourAt;
    if (was && was.drawn === drawn && Math.abs(was.x - x) < 6 && Math.abs(was.y - y) < 6 && Math.abs(was.w - w) < 6 && Math.abs(was.h - h) < 6) continue;
    lane.contourAt = { drawn, x, y, w, h };
    const here = drawn.rings.filter(({ box }) => box[0] < x + w && box[2] > x && box[1] < y + h && box[3] > y);
    const paths = Object.entries(LINE).map(([kind, opacity]) => `<path stroke-opacity="${opacity}" stroke-width="${kind === 'index' ? 1.7 : 1}" d="${
      here.filter(r => r.kind === kind).map(r => r.d).join('')}"/>`).join('');
    const sheet = `<svg xmlns="${NS}" viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="none" fill="none" stroke="#cbbf94">${
      paths.replaceAll('<path ', '<path vector-effect="non-scaling-stroke" ')}</svg>`;
    lane.style.setProperty('--contours', `url("data:image/svg+xml,${encodeURIComponent(sheet)}")`);
  }
}

// The cards' pieces of the sheet are cut in a quiet moment, not while a click is being answered (2026-12-29 22:18): for an
// instant a card that moved shows its old piece.
let pending = 0;
function soon(map, drawn) {
  if (pending) (window.cancelIdleCallback || clearTimeout)(pending);
  pending = (window.requestIdleCallback || setTimeout)(() => { pending = 0; beneath(map, drawn); }, { timeout: 1000 });
}

// Set up once for a map; its own listeners keep it in step after that.
export function hills(map) {
  if (map.hasHills) return;
  map.hasHills = true;
  const sheet = node('svg', { class: 'hills relief', 'aria-hidden': 'true' });
  const names = node('svg', { class: 'hills', 'aria-hidden': 'true' });
  map.prepend(sheet); // under the rivers, woods and labels
  map.append(names);
  const draw = () => {
    const w = map.offsetWidth, h = map.offsetHeight;
    if (!w || map.classList.contains('dragging') || getComputedStyle(sheet).display === 'none') return;
    const ground = groundOf(map), labels = [];
    const summits = SUMMITS.map(([x, y, rx, ry, high], i) => {
      const lane = map.querySelector(`[data-point="${OWNERS[i]}"]`), [dx, dy] = lane ? shift(map, lane, ground) : [0, 0];
      return [x + dx, y + dy, rx, ry, high];
    });
    // A warm patch on each of the hills.
    const glow = summits.map(([x, y, rx, ry]) => node('ellipse', { cx: x * w / 100, cy: y * h / 100, rx: rx * w / 80, ry: ry * h / 80, fill: 'url(#high-glow)' }));
    for (const [id, name] of Object.entries(NAMES)) {
      const lane = map.querySelector(`[data-point="${id}"]`);
      if (!lane) continue;
      const high = name !== 'Valley floor';
      const x = lane.offsetLeft + lane.offsetWidth / 2, y = lane.offsetTop + lane.offsetHeight + (high ? lane.offsetWidth * 0.15 : 18);
      labels.push(node('text', { x, y, class: high ? 'high' : 'flat' }, `${high ? '▲ ' : ''}${name}`));
    }
    const work = () => {
      const made = { summits, ratio: w / h, w, h, lines: relief(w, h, summits) };
      sheets.unshift(made);
      sheets.length = Math.min(sheets.length, 8);
      return made;
    };
    let drawn = sheets.find(d => close(d.summits, summits) && Math.abs(w / h / d.ratio - 1) < 0.18);
    if (!drawn && sheets.length) {
      // Show the last lines stretched for now, and work out new ones when the game is not busy.
      drawn = sheets[0];
      clearTimeout(settle);
      // The rings are worked out in the background worker, then drawn (2026-12-29 22:18).
      settle = setTimeout(() => ringsLater(summits).then(() => { work(); draw(); }), 300);
    }
    drawn ||= work();
    // Nothing moved since the last drawing (most refreshes: selecting or playing a card): keep it. Redrawing replaced
    // thousands of contour points, restyled every card and made the ground picture be copied again (2026-12-29 21:51).
    // The names, the contour sheet and the cards' share of it are each redone only when what they depend on moved.
    const nameKey = labels.map(t => `${Math.round(t.getAttribute('x'))},${Math.round(t.getAttribute('y'))}`).join(' ');
    if (nameKey !== map.namesKey) { map.namesKey = nameKey; names.replaceChildren(...labels); }
    const lanesKey = [...map.querySelectorAll(':scope > [data-point]')].map(l => `${l.offsetLeft},${l.offsetTop},${l.offsetWidth},${l.offsetHeight}`).join(' ');
    const key = JSON.stringify([w, h, sheets.indexOf(drawn), drawn.w, summits.map(v => v.map(n => Math.round(n * 10)))]);
    if (key === map.hillsKey && sheet.childNodes.length) {
      if (lanesKey !== map.lanesKey) { map.lanesKey = lanesKey; soon(map, drawn); }
      return;
    }
    map.hillsKey = key;
    map.lanesKey = lanesKey;
    // A warm patch under the strongpoints that stand on hills.
    const defs = node('defs', {});
    const fade = node('radialGradient', { id: 'high-glow' });
    fade.append(node('stop', { offset: '35%', 'stop-color': '#e6cc8c', 'stop-opacity': 0.13 }), node('stop', { offset: '100%', 'stop-color': '#e6cc8c', 'stop-opacity': 0 }));
    defs.append(fade);
    // The patches are placed in today's pixels; the lines keep the size they were worked out at.
    // The same lines stretch to a map that only changed size (cards growing): they are kept, not built again.
    let lines = map.linesFor === drawn && sheet.lastChild?.tagName === 'svg' ? sheet.lastChild : null;
    if (!lines) {
      lines = node('svg', { viewBox: `0 0 ${drawn.w} ${drawn.h}`, preserveAspectRatio: 'none', width: '100%', height: '100%', overflow: 'visible' });
      lines.append(...drawn.lines.map(l => node('path', { class: `height ${l.kind}`, d: l.d, 'vector-effect': 'non-scaling-stroke' })));
      map.linesFor = drawn;
    }
    sheet.replaceChildren(defs, ...glow, lines);
    soon(map, drawn);
  };
  draw();
  let queued = 0;
  const later = () => { queued ||= requestAnimationFrame(() => { queued = 0; draw(); }); };
  // Performance (owner, 2026-12-29 16:45): zooming and the resize that follows share one redraw a frame.
  map.addEventListener('moved', later);
  watcher?.disconnect();
  watcher = new ResizeObserver(later);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
}

// Works out the contours for the hills where they start, ahead of the first map (title screen, preload.js).
export const warmHills = () => warmRelief(SUMMITS.map(v => [...v]));
