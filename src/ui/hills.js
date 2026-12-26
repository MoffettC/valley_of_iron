import { relief } from './relief.js';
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
      settle = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { work(); draw(); }, { timeout: 2000 }), 600);
    }
    drawn ||= work();
    // A warm patch under the strongpoints that stand on hills.
    const defs = node('defs', {});
    const fade = node('radialGradient', { id: 'high-glow' });
    fade.append(node('stop', { offset: '35%', 'stop-color': '#e6cc8c', 'stop-opacity': 0.13 }), node('stop', { offset: '100%', 'stop-color': '#e6cc8c', 'stop-opacity': 0 }));
    defs.append(fade);
    // The patches are placed in today's pixels; the lines keep the size they were worked out at.
    const lines = node('svg', { viewBox: `0 0 ${drawn.w} ${drawn.h}`, preserveAspectRatio: 'none', width: '100%', height: '100%', overflow: 'visible' });
    lines.append(...drawn.lines.map(l => node('path', { class: `height ${l.kind}`, d: l.d, 'vector-effect': 'non-scaling-stroke' })));
    sheet.replaceChildren(defs, ...glow, lines);
    names.replaceChildren(...labels);
  };
  draw();
  let queued = 0;
  const later = () => { queued ||= requestAnimationFrame(() => { queued = 0; draw(); }); };
  map.addEventListener('moved', draw);
  watcher?.disconnect();
  watcher = new ResizeObserver(later);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
}
