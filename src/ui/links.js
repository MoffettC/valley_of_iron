// Lines between neighbouring strongpoints: where units can march, and where an assault can spread.
import { POINTS } from '../data/strongpoints.js';

const NS = 'http://www.w3.org/2000/svg';
const shape = (tag, attrs) => {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
};
let watcher;

// Where the line from the middle of one box to another leaves the first box.
function edge(a, b) {
  const x = a.offsetLeft + a.offsetWidth / 2, y = a.offsetTop + a.offsetHeight / 2;
  const dx = b.offsetLeft + b.offsetWidth / 2 - x, dy = b.offsetTop + b.offsetHeight / 2 - y;
  const t = Math.min(a.offsetWidth / 2 / Math.abs(dx || 1e-6), a.offsetHeight / 2 / Math.abs(dy || 1e-6));
  return [x + dx * t, y + dy * t];
}

// Set up once for a map; calling again only redraws with the new owners.
export function links(map, points) {
  if (map.redrawLinks) return map.redrawLinks(points);
  const svg = shape('svg', { class: 'links', 'aria-hidden': 'true' });
  map.append(svg);
  const lane = id => map.querySelector(`[data-point="${id}"]`);
  let now = points;
  const taken = id => now.find(p => p.id === id).owner === 'V';
  const pairs = POINTS.flatMap(p => p.after.map(from => [from, p.id]));
  const draw = () => {
    svg.replaceChildren(...pairs.flatMap(([a, b]) => {
      const [x1, y1] = edge(lane(a), lane(b)), [x2, y2] = edge(lane(b), lane(a));
      const cls = `${taken(a) || taken(b) ? 'open' : 'held'} l-${a} l-${b}`;
      return [shape('line', { x1, y1, x2, y2, class: cls }),
        shape('circle', { cx: x1, cy: y1, r: 6, class: cls }), shape('circle', { cx: x2, cy: y2, r: 6, class: cls })];
    }));
  };
  map.redrawLinks = next => { now = next; draw(); };
  draw();
  // Zooming can move the cards without changing their size.
  map.addEventListener('moved', draw);
  // Pictures and fonts change the box sizes after the first draw.
  watcher?.disconnect();
  watcher = new ResizeObserver(draw);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
  // Pointing at a strongpoint picks out its neighbours.
  for (const node of map.querySelectorAll('.lane')) {
    const mark = on => svg.querySelectorAll(`.l-${node.dataset.point}`).forEach(n => n.classList.toggle('lit', on));
    node.addEventListener('mouseenter', () => mark(true));
    node.addEventListener('mouseleave', () => mark(false));
  }
}
