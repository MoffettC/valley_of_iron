// The high ground under the strongpoints, drawn as height rings wider than the card so they show round it.
// Gabrielle, Béatrice, part of Anne-Marie, and the eastern Dominiques and Élianes stood on hills; the rest of the
// camp was on the valley floor. Shapes are a sketch, not a survey.
const NS = 'http://www.w3.org/2000/svg';
// Summits are [across, down, size] in card halves from the middle of the card.
const GROUND = {
  gabrielle: { name: 'Doc Lap hill', summits: [[0, 0, 1]] },
  beatrice: { name: 'Him Lam hills', summits: [[-0.35, 0.2, 0.85], [0.4, 0.1, 0.8], [0, -0.35, 0.8]] },
  annemarie: { name: 'Ban Keo · partly high ground', summits: [[-0.15, -0.3, 0.8]] },
  dominique: { name: 'The Five Hills · Dominique', summits: [[0.25, -0.25, 0.85], [0.35, 0.3, 0.8]] },
  eliane: { name: 'The Five Hills · Éliane', summits: [[0.3, -0.3, 0.8], [0.4, 0.2, 0.9], [-0.1, 0.35, 0.75]] },
  huguette: { name: 'Valley floor', summits: [] },
  claudine: { name: 'Valley floor', summits: [] },
  isabelle: { name: 'Valley floor', summits: [] },
};
const node = (tag, attrs, text) => {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (text) n.textContent = text;
  return n;
};

// One uneven closed contour.
function ring(x, y, rx, ry, seed) {
  const pts = Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * Math.PI * 2;
    const w = 1 + 0.09 * Math.sin(a * 3 + seed) + 0.06 * Math.cos(a * 5 + seed * 2);
    return [x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w];
  });
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].map(n => n.toFixed(1));
  return `M${mid(pts[13], pts[0])}${pts.map((p, i) => `Q${p.map(n => n.toFixed(1))} ${mid(p, pts[(i + 1) % 14])}`).join('')}Z`;
}

let watcher;

export function hills(map) {
  const svg = node('svg', { class: 'hills', 'aria-hidden': 'true' });
  map.append(svg);
  const draw = () => {
    svg.replaceChildren(...Object.entries(GROUND).flatMap(([id, g], n) => {
      const lane = map.querySelector(`[data-point="${id}"]`);
      if (!lane) return [];
      const hw = lane.offsetWidth / 2, hh = lane.offsetHeight / 2;
      const x = lane.offsetLeft + hw, y = lane.offsetTop + hh, pad = hw * 0.38;
      const shapes = g.summits.flatMap(([dx, dy, size], s) => [1, 0.86, 0.72, 0.58].map((f, k) => node('path', {
        class: k ? 'height' : 'height foot',
        d: ring(x + dx * hw * 0.6, y + dy * hh * 0.6, (hw + pad) * size * f, (hh + pad) * size * f, n * 3 + s + k * 0.5),
      })));
      const low = y + hh + (g.summits.length ? pad * 0.75 : 18);
      return [...shapes, node('text', { x, y: low, class: g.summits.length ? 'high' : 'flat' }, `${g.summits.length ? '▲ ' : ''}${g.name}`)];
    }));
  };
  draw();
  map.addEventListener('moved', draw);
  watcher?.disconnect();
  watcher = new ResizeObserver(draw);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
}
