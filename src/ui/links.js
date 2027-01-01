// Lines between neighbouring positions: where units march, and the way an assault spreads.
// Positions of one strongpoint sit inside its trench perimeter, joined by communication trenches.
// The lines carry no arrows (owner, 2027-01-01 15:35): units and attacks can go either way along them. Roads between
// strongpoints are drawn as tracks (a dark bed with a coloured centre), trenches inside one as a zigzag.
import { POINTS, GROUP_NAMES, CUT_OFF, LINKS } from '../data/strongpoints.js';

const NS = 'http://www.w3.org/2000/svg';
const shape = (tag, attrs, text) => {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text) node.textContent = text;
  return node;
};
let watcher;
const box = n => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
const group = id => POINTS.find(p => p.id === id).group;

// Where the line from the middle of one box to another leaves the first box.
function edge(a, b) {
  const x = a.x + a.w / 2, y = a.y + a.h / 2;
  const dx = b.x + b.w / 2 - x, dy = b.y + b.h / 2 - y;
  const t = Math.min(a.w / 2 / Math.abs(dx || 1e-6), a.h / 2 / Math.abs(dy || 1e-6));
  return [x + dx * t, y + dy * t];
}

// A communication trench: short legs turning left and right of the straight line.
function zigzag(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, n = Math.max(2, Math.round(len / 16)), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, side = i === 0 || i === n ? 0 : i % 2 ? 6 : -6;
    return `${(x1 + (x2 - x1) * k + nx * side).toFixed(1)},${(y1 + (y2 - y1) * k + ny * side).toFixed(1)}`;
  });
  return 'M' + pts.join(' L');
}

// The smallest outline around a set of points (gift wrapping; there are never many).
function hull(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => list.reduce((h, p) => { while (h.length >= 2 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); return h; }, []);
  const lower = half(s), upper = half([...s].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// Set up once for a map; calling again only redraws with the new owners.
export function links(map, points) {
  if (map.redrawLinks) return map.redrawLinks(points);
  const svg = shape('svg', { class: 'links', 'aria-hidden': 'true' });
  map.append(svg);
  const lane = id => map.querySelector(`:scope > [data-point="${id}"]`);
  let now = points;
  const owner = id => now.find(p => p.id === id).owner;
  const base = POINTS.flatMap(p => p.after.map(from => [from, p.id]));
  // Extra lines (RULES.crossLinks) are footpaths, drawn thinner: no attack runs along them.
  const pairs = () => base.map(x => [...x, true]).concat(LINKS.extra.filter(([a, b]) => !base.some(([x, y]) => (x === a && y === b) || (x === b && y === a))).map(x => [...x, false]));
  const groups = [...new Set(POINTS.map(p => p.group))].filter(g => POINTS.filter(p => p.group === g).length > 1);
  const draw = () => {
    const at = Object.fromEntries(POINTS.map(p => [p.id, lane(p.id)]).filter(([, n]) => n).map(([id, n]) => [id, box(n)]));
    const parts = [];
    // Trench perimeters: one outline round every split strongpoint, with its name.
    for (const g of groups) {
      const ids = POINTS.filter(p => p.group === g).map(p => p.id).filter(id => at[id]);
      const pad = 26;
      const corners = ids.flatMap(id => { const b = at[id]; return [[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x - pad, b.y + b.h + pad], [b.x + b.w + pad, b.y + b.h + pad]]; });
      const ring = hull(corners).map(p => p.join(',')).join(' ');
      const lost = ids.every(id => owner(id) === 'V'), some = ids.some(id => owner(id) === 'V');
      const cls = `${lost ? 'fallen' : some ? 'broken' : 'held'} ${ids.some(id => CUT_OFF.includes(id)) ? 'cut' : ''} g-${g}`;
      parts.push(shape('polygon', { points: ring, class: `hull ${cls}` }), shape('polygon', { points: ring, class: `wire ${cls}` }));
      const top = Math.min(...corners.map(c => c[1])), left = Math.min(...corners.map(c => c[0])), right = Math.max(...corners.map(c => c[0]));
      parts.push(shape('text', { x: (left + right) / 2, y: top - 8, class: `gname ${cls}` }, GROUP_NAMES[g].toUpperCase()));
    }
    for (const [a, b, road] of pairs()) {
      if (!at[a] || !at[b]) continue;
      const [x1, y1] = edge(at[a], at[b]), [x2, y2] = edge(at[b], at[a]);
      const inside = group(a) === group(b);
      const state = owner(a) === 'V' && owner(b) === 'V' ? 'fallen' : owner(a) === 'V' || owner(b) === 'V' ? 'open' : 'held';
      const cls = `${inside ? 'trench' : 'route'} ${state} l-${a} l-${b}`;
      const ends = [shape('circle', { cx: x1, cy: y1, r: inside ? 4 : 6, class: cls }), shape('circle', { cx: x2, cy: y2, r: inside ? 4 : 6, class: cls })];
      if (inside) parts.push(shape('path', { d: zigzag(x1, y1, x2, y2), class: cls }), ...ends);
      else if (road) parts.push(shape('line', { x1, y1, x2, y2, class: `bed ${cls}` }), shape('line', { x1, y1, x2, y2, class: cls }), ...ends);
      else parts.push(shape('line', { x1, y1, x2, y2, class: `${cls} cross` }), ...ends);
    }
    // Supply tracks from each open staging camp to the ground it feeds (camps.js says which).
    for (const [camp, to] of map.campLines || []) {
      const node = map.querySelector(`:scope > [data-camp="${camp}"]`);
      if (!node || !at[to]) continue;
      const c = box(node), [x1, y1] = edge(c, at[to]), [x2, y2] = edge(at[to], c), cls = `supply l-camp-${camp} l-${to}`;
      parts.push(shape('line', { x1, y1, x2, y2, class: cls }), shape('circle', { cx: x2, cy: y2, r: 6, class: cls }));
    }
    svg.replaceChildren(...parts);
  };
  map.redrawLinks = next => { now = next; draw(); };
  map.drawLinks = draw;
  draw();
  // Zooming can move the cards without changing their size.
  // One redraw a frame, however many zoom and resize events come (performance, 2026-12-29).
  let queued = 0;
  const later = () => { queued ||= requestAnimationFrame(() => { queued = 0; draw(); }); };
  map.addEventListener('moved', later);
  // Pictures and fonts change the box sizes after the first draw.
  watcher?.disconnect();
  watcher = new ResizeObserver(later);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
  // Pointing at a position picks out its lines and its strongpoint, and fades the rest.
  for (const node of map.querySelectorAll(':scope > .lane')) {
    const id = node.dataset.point;
    const mark = on => {
      svg.classList.toggle('focus', on);
      svg.querySelectorAll(`.l-${id}, .g-${group(id)}`).forEach(n => n.classList.toggle('lit', on));
    };
    node.addEventListener('mouseenter', () => mark(true));
    node.addEventListener('mouseleave', () => mark(false));
  }
}
