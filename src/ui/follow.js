// The drawn ground goes where the strongpoints are dragged. Everything on the map was first placed round the
// stylesheet's positions, so each detail moves as its nearest strongpoints moved; far from all of them it stays put.
// Hills are not bent this way: each moves whole with its own strongpoint (hills.js).

// How far a strongpoint has been dragged, in per cent of the map. ground is screen pixels to a map unit.
export function shift(map, lane, ground) {
  return [(Number(lane.style.getPropertyValue('--dx')) || 0) * ground / map.offsetWidth * 100,
    (Number(lane.style.getPropertyValue('--dy')) || 0) * ground / map.offsetHeight * 100];
}

// A function from a place (per cent of the map) to where it belongs now.
export function warper(map, ground) {
  const anchors = [...map.querySelectorAll(':scope > [data-point]')].map(lane => {
    const [mx, my] = shift(map, lane, ground);
    return [(lane.offsetLeft + lane.offsetWidth / 2) / map.offsetWidth * 100 - mx,
      (lane.offsetTop + lane.offsetHeight / 2) / map.offsetHeight * 100 - my, mx, my];
  }).concat([[0, 0], [50, 0], [100, 0], [0, 50], [100, 50], [0, 100], [50, 100], [100, 100]].map(p => [...p, 0, 0]));
  return (x, y) => {
    // The country beyond the edges settles back to where it was.
    const outside = Math.max(0, -x, x - 100, -y, y - 100), fade = Math.max(0, 1 - outside / 12);
    if (!fade) return [x, y];
    let dx = 0, dy = 0, sum = 0;
    for (const [ax, ay, mx, my] of anchors) {
      const w = 1 / ((x - ax) ** 2 + (y - ay) ** 2 + 4) ** 1.5;
      dx += w * mx; dy += w * my; sum += w;
    }
    return [x + dx / sum * fade, y + dy / sum * fade];
  };
}

// The bigger map has room to spare round the French position, so what lies outside the wire is drawn further out.
// Inside it nothing changes, and what was already off the map stays where it is.
export function spread(x, y) {
  if (x < -5 || x > 105 || y < -5 || y > 105) return [x, y];
  const out = Math.hypot((x - 50) / 32, (y - 52) / 27); // 1 is about the perimeter
  const k = 1 + 0.24 * Math.max(0, Math.min(1, (out - 0.9) / 0.5));
  return [50 + (x - 50) * k, 52 + (y - 52) * k];
}

// The French works, units and stores are drawn a little closer to the strongpoint they belonged to: this share of
// the way to the nearest one.
const PULL = 0.25;
const FRENCH = '.regiment.f, .gun.f, .note.f, .aid, .dump, .tanks, .post';

// A function giving how far (per cent of the map) something at a place is drawn in.
function puller(map) {
  const w = map.offsetWidth, h = map.offsetHeight;
  const points = [...map.querySelectorAll(':scope > [data-point]')].map(l => [l.offsetLeft + l.offsetWidth / 2, l.offsetTop + l.offsetHeight / 2]);
  return (x, y) => {
    const px = x * w / 100, py = y * h / 100;
    const gap = ([ax, ay]) => Math.hypot(ax - px, ay - py);
    const near = points.reduce((a, b) => (gap(b) < gap(a) ? b : a), points[0]);
    return near ? [(near[0] - px) / w * 100 * PULL, (near[1] - py) / h * 100 * PULL] : [0, 0];
  };
}

// The dashed outlines of the named positions share one path: each closed outline is moved whole.
const draw = (d, pull) => d.split(/(?<=Z)/).map(part => {
  const n = (part.match(/-?[\d.]+/g) || []).map(Number);
  if (!n.length) return part;
  const mean = k => n.filter((_, i) => i % 2 === k).reduce((a, b) => a + b, 0) / (n.length / 2);
  const by = pull(mean(0), mean(1));
  let i = 0;
  return part.replace(/-?[\d.]+/g, v => +(Number(v) + by[i++ % 2]).toFixed(2));
}).join('');

// Eases apart symbols and labels that sit on one another, and moves them out from under the strongpoints.
const GAP = 10, REACH = 110;
function part(map) {
  const frame = map.getBoundingClientRect(), scale = frame.width / map.offsetWidth || 1;
  const box = (node, gap) => {
    const r = node.getBoundingClientRect();
    return r.width && { node, x: (r.left + r.width / 2 - frame.left) / scale, y: (r.top + r.height / 2 - frame.top) / scale,
      w: r.width / scale + gap, h: r.height / scale + gap, dx: 0, dy: 0 };
  };
  const fixed = [...map.querySelectorAll(':scope > [data-point], .hills text, .legend')].map(n => box(n, GAP)).filter(Boolean);
  const loose = [...map.querySelectorAll('div.deco, .axis, .place:not(.legend)')].map(n => box(n, GAP)).filter(Boolean);
  for (let round = 0; round < 40; round++) {
    let moved = false;
    loose.forEach((a, i) => {
      for (const b of [...fixed, ...loose.slice(i + 1)]) {
        const x = a.x + a.dx - b.x - (b.dx || 0), y = a.y + a.dy - b.y - (b.dy || 0);
        const ox = (a.w + b.w) / 2 - Math.abs(x), oy = (a.h + b.h) / 2 - Math.abs(y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const free = b.node.matches('[data-point], text, .legend'), share = free ? 1 : 0.5;
        // The shorter way out.
        const sx = ox < oy ? (x < 0 ? -ox : ox) : 0, sy = ox < oy ? 0 : (y < 0 ? -oy : oy);
        a.dx += sx * share; a.dy += sy * share;
        if (!free) { b.dx -= sx * share; b.dy -= sy * share; }
      }
      const far = Math.hypot(a.dx, a.dy);
      if (far > REACH) { a.dx *= REACH / far; a.dy *= REACH / far; }
    });
    if (!moved) break;
  }
  for (const { node, dx, dy } of loose) {
    if (!dx && !dy) continue;
    const [x = 0, y = 0] = node.style.translate.split(' ').map(parseFloat);
    node.style.translate = `${(x + dx).toFixed(1)}px ${(y + dy).toFixed(1)}px`;
  }
}

// Path data with every point moved. Relative steps are turned into absolute ones first.
const ARGS = { M: 2, L: 2, C: 6, S: 4, Q: 4, T: 2, H: 1, V: 1, Z: 0 };
export function bend(d, warp) {
  let x = 0, y = 0, sx = 0, sy = 0, out = '';
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*)/gi)) {
    const kind = letter.toUpperCase(), relative = letter !== kind, n = ARGS[kind];
    if (kind === 'Z') { out += 'Z'; x = sx; y = sy; continue; }
    const values = (rest.match(/-?(\d+\.?\d*|\.\d+)(e-?\d+)?/g) || []).map(Number);
    for (let i = 0; i + n <= values.length; i += n) {
      const a = values.slice(i, i + n);
      let points;
      if (kind === 'H') points = [[relative ? x + a[0] : a[0], y]];
      else if (kind === 'V') points = [[x, relative ? y + a[0] : a[0]]];
      else points = Array.from({ length: n / 2 }, (_, k) => [a[2 * k] + (relative ? x : 0), a[2 * k + 1] + (relative ? y : 0)]);
      [x, y] = points[points.length - 1];
      const moveTo = kind === 'M' && i === 0;
      if (moveTo) { sx = x; sy = y; }
      const command = kind === 'H' || kind === 'V' || (kind === 'M' && !moveTo) ? 'L' : kind;
      out += command + points.map(p => warp(...p).map(v => +v.toFixed(2)).join(' ')).join(' ');
    }
  }
  return out;
}

// Isabelle stands alone, so her wire and what was around it move with her as one piece rather than being bent.
const ALONE = [48.5, 86]; // the middle of her wire, as first drawn
const hers = (x, y) => x > 22 && x < 80 && y > 80 && y < 100;
function isabelle(map) {
  const lane = map.querySelector(':scope > [data-point="isabelle"]');
  // Measured from the card's top and width, so units arriving (which make it taller) don't drag the ground about.
  const by = lane ? [(lane.offsetLeft + lane.offsetWidth / 2) / map.offsetWidth * 100 - ALONE[0],
    (lane.offsetTop + lane.offsetWidth * 0.8) / map.offsetHeight * 100 - ALONE[1]] : [0, 0]; // 0.8 widths down is its middle when empty
  return (x, y) => [x + by[0], y + by[1]];
}

export function follow(map, ground) {
  if (!map.offsetWidth) return;
  const warp = warper(map, ground), w = map.offsetWidth, h = map.offsetHeight, pull = puller(map), own = isabelle(map);
  for (const path of map.querySelectorAll('.terrain path')) {
    path.dataset.d ||= path.getAttribute('d');
    // The perimeter is two closed lines: the main position, then Isabelle's.
    const bent = bend(path.dataset.d, path.matches('.perimeter ~ .perimeter') ? own : warp);
    path.setAttribute('d', path.classList.contains('strongline') ? draw(bent, pull) : bent);
  }
  // Symbols and labels keep their shape and are only shifted.
  for (const node of map.querySelectorAll('.deco, .axis, .place:not(.legend)')) {
    const x = node.style.left.endsWith('%') ? parseFloat(node.style.left) : node.offsetLeft / w * 100;
    const y = node.style.top.endsWith('%') ? parseFloat(node.style.top) : node.offsetTop / h * 100;
    if (Number.isNaN(x) || Number.isNaN(y)) continue;
    // Summits and movement arrows mark a spot on the ground, so they are not spread.
    let nx, ny;
    if (hers(x, y)) [nx, ny] = own(x, y);
    else {
      [nx, ny] = warp(...(node.matches('.peak, .move') ? [x, y] : spread(x, y)));
      if (node.matches(FRENCH)) {
        // A position's name sits above and left of its outline, and goes wherever the outline goes.
        const [px, py] = node.matches('.note') ? pull(nx + 3, ny + 3) : pull(nx, ny);
        nx += px; ny += py;
      }
    }
    node.style.translate = `${((nx - x) * w / 100).toFixed(1)}px ${((ny - y) * h / 100).toFixed(1)}px`;
  }
  cancelAnimationFrame(map.parting);
  // A frame later, when the hill names have been placed as well.
  map.parting = requestAnimationFrame(() => part(map));
  // Named places in the close-up layer.
  for (const node of map.querySelectorAll('.bits .named, .bits .bit-name')) {
    node.dataset.at ||= `${node.getAttribute('x')} ${node.getAttribute('y')}`;
    const [nx, ny] = warp(...node.dataset.at.split(' ').map(parseFloat));
    node.setAttribute('x', `${nx.toFixed(2)}%`);
    node.setAttribute('y', `${ny.toFixed(2)}%`);
  }
}
