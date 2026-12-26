// The drawn ground goes where the strongpoints are dragged. Everything on the map was first placed round the
// stylesheet's positions, so each detail moves as its nearest strongpoints moved; far from all of them it stays put.
// Hills are not bent this way: each moves whole with its own strongpoint (hills.js).

// How far a strongpoint has been dragged, in per cent of the map. ground is screen pixels to a map unit.
export function shift(map, lane, ground) {
  return [(Number(lane.style.getPropertyValue('--dx')) || 0) * ground / map.offsetWidth * 100,
    (Number(lane.style.getPropertyValue('--dy')) || 0) * ground / map.offsetHeight * 100];
}

// A function from a place (per cent of the map) to where it belongs now.
function warper(map, ground) {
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

export function follow(map, ground) {
  if (!map.offsetWidth) return;
  const warp = warper(map, ground), w = map.offsetWidth, h = map.offsetHeight;
  for (const path of map.querySelectorAll('.terrain path')) {
    path.dataset.d ||= path.getAttribute('d');
    path.setAttribute('d', bend(path.dataset.d, warp));
  }
  // Symbols and labels keep their shape and are only shifted.
  for (const node of map.querySelectorAll('.deco, .axis, .place:not(.legend)')) {
    const x = node.style.left.endsWith('%') ? parseFloat(node.style.left) : node.offsetLeft / w * 100;
    const y = node.style.top.endsWith('%') ? parseFloat(node.style.top) : node.offsetTop / h * 100;
    if (Number.isNaN(x) || Number.isNaN(y)) continue;
    const [nx, ny] = warp(x, y);
    node.style.translate = `${((nx - x) * w / 100).toFixed(1)}px ${((ny - y) * h / 100).toFixed(1)}px`;
  }
  // Named places in the close-up layer.
  for (const node of map.querySelectorAll('.bits .named, .bits .bit-name')) {
    node.dataset.at ||= `${node.getAttribute('x')} ${node.getAttribute('y')}`;
    const [nx, ny] = warp(...node.dataset.at.split(' ').map(parseFloat));
    node.setAttribute('x', `${nx.toFixed(2)}%`);
    node.setAttribute('y', `${ny.toFixed(2)}%`);
  }
}
