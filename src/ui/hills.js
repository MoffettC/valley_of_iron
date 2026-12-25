import { relief } from './relief.js';

// The high ground under the strongpoints, added to the valley's height field so the contours run round them.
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

let watcher;

export function hills(map) {
  const sheet = node('svg', { class: 'hills relief', 'aria-hidden': 'true' });
  const names = node('svg', { class: 'hills', 'aria-hidden': 'true' });
  map.prepend(sheet); // under the rivers, woods and labels
  map.append(names);
  const draw = () => {
    const w = map.offsetWidth, h = map.offsetHeight;
    if (!w || getComputedStyle(sheet).display === 'none') return;
    const summits = [], glow = [], labels = [];
    for (const [id, g] of Object.entries(GROUND)) {
      const lane = map.querySelector(`[data-point="${id}"]`);
      if (!lane) continue;
      const hw = lane.offsetWidth / 2, hh = lane.offsetHeight / 2;
      const x = lane.offsetLeft + hw, y = lane.offsetTop + hh;
      // Wider than the card, so the slopes show round it.
      const rw = Math.max(hw * 1.5, w * 0.06), rh = Math.max(hh * 1.35, h * 0.05);
      for (const [dx, dy, size] of g.summits) {
        summits.push([(x + dx * hw * 0.8) / w * 100, (y + dy * hh * 0.7) / h * 100, rw * size / w * 100, rh * size / h * 100, 0.55 + size * 0.35]);
      }
      if (g.summits.length) glow.push(node('ellipse', { cx: x, cy: y, rx: rw * 1.45, ry: rh * 1.45, fill: 'url(#high-glow)' }));
      const low = y + hh + (g.summits.length ? hw * 0.3 : 18);
      labels.push(node('text', { x, y: low, class: g.summits.length ? 'high' : 'flat' }, `${g.summits.length ? '▲ ' : ''}${g.name}`));
    }
    const lines = relief(w, h, summits);
    const paths = cls => lines.map(l => node('path', { class: `${cls} ${l.kind}`, d: l.d }));
    // The same lines are picked out in gold around the strongpoints that stand on hills.
    const defs = node('defs', {});
    const fade = node('radialGradient', { id: 'high-glow' });
    fade.append(node('stop', { offset: '45%', 'stop-color': '#fff' }), node('stop', { offset: '100%', 'stop-color': '#fff', 'stop-opacity': 0 }));
    const mask = node('mask', { id: 'high-ground', maskUnits: 'userSpaceOnUse', x: -w, y: -h, width: w * 3, height: h * 3 });
    mask.append(...glow);
    defs.append(fade, mask);
    const gold = node('g', { mask: 'url(#high-ground)' });
    gold.append(...paths('gold'));
    sheet.replaceChildren(defs, ...paths('height'), gold);
    names.replaceChildren(...labels);
  };
  draw();
  map.addEventListener('moved', draw);
  watcher?.disconnect();
  watcher = new ResizeObserver(draw);
  [map, ...map.querySelectorAll('.lane')].forEach(n => watcher.observe(n));
}
