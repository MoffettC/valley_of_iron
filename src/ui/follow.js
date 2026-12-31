import { neighbours } from '../data/strongpoints.js';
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
      (lane.offsetTop + lane.offsetHeight / 2) / map.offsetHeight * 100 - my, mx, my]; // a card's middle: cards sit centred in rows of fixed height (styles.css .viewport .map), so it stays put as the card grows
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
  const loose = [...map.querySelectorAll('div.deco, .axis, .place:not(.legend):not(.far)')].map(n => box(n, GAP)).filter(Boolean);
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
    (lane.offsetTop + lane.offsetHeight / 2) / map.offsetHeight * 100 - ALONE[1]] : [0, 0]; // its middle, which stays put (rows of fixed height)
  return (x, y) => [x + by[0], y + by[1]];
}

// The landmarks the strongpoints were built round are drawn from where the strongpoints stand now, so they still
// make sense however far the positions are dragged (2026-12-27): the wire round the main position and round
// Isabelle, the main airstrip between the Huguette and Dominique positions, the reserve strip by Isabelle, and the
// Nam Youm running between the airstrip and the eastern hills, then between Claudine and Éliane, then past Isabelle.
const MAIN = ['huguette', 'claudine', 'dominique', 'eliane'];
const GROUP_OF = { huguette1: 'huguette', dominique1: 'dominique', dominique3: 'dominique', eliane1: 'eliane', eliane4: 'eliane', claudine5: 'claudine', isabelle5: 'isabelle' };
const groupOf = id => GROUP_OF[id] || id;

function hullOf(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => list.reduce((h, p) => { while (h.length >= 2 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); return h; }, []);
  return [...half(s).slice(0, -1), ...half([...s].reverse()).slice(0, -1)];
}
// A smooth curve through the points (Catmull-Rom turned into Béziers), in per cent of the map.
function smooth(pts, closed, w, h) {
  const p = pts.map(([x, y]) => [x / w * 100, y / h * 100]), n = p.length, at = i => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const f = v => +v.toFixed(2);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return closed ? d + 'Z' : d;
}
// A wire round the boxes, PAD pixels clear of them, with its corners rounded off.
function wire(boxes, pad, w, h) {
  const corners = boxes.flatMap(b => [[b.x - pad, b.y - pad], [b.x + b.w + pad, b.y - pad], [b.x + b.w + pad, b.y + b.h + pad], [b.x - pad, b.y + b.h + pad]]);
  const ring = hullOf(corners);
  // More points along the long sides keep the curve close to the outline.
  const dense = ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.round(len / 260)); return Array.from({ length: k }, (_, j) => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); });
  return smooth(dense, true, w, h);
}
// How far the Viet Minh approach trench to each position has been dug, 0 (none) to 1 (to the wire, with its side
// branch), from the state of the battle (board.js trenchProgress; 2026-12-29 21:27). Unset: all dug, as before.
let dug = null; // { progress: { id: 0…1 }, fallen: [ids] }
export const setTrenches = trenches => { dug = trenches; };

function landmarks(map) {
  const w = map.offsetWidth, h = map.offsetHeight;
  const boxes = {};
  for (const lane of map.querySelectorAll(':scope > [data-point]')) {
    const id = lane.dataset.point, b = { id, x: lane.offsetLeft, y: lane.offsetTop + lane.offsetHeight / 2 - lane.offsetWidth * 0.8, w: lane.offsetWidth, h: lane.offsetWidth * 0.8 }; // the top of a usual card (1.6 widths tall) round its middle, which stays put
    (boxes[groupOf(id)] ||= []).push(b);
  }
  if (!MAIN.every(g => boxes[g]) || !boxes.isabelle) return null;
  const mid = list => [list.reduce((s, b) => s + b.x + b.w / 2, 0) / list.length, list.reduce((s, b) => s + b.y + b.h / 2, 0) / list.length];
  const top = list => Math.min(...list.map(b => b.y)), bottom = list => Math.max(...list.map(b => b.y + b.h));
  const left = list => Math.min(...list.map(b => b.x)), right = list => Math.max(...list.map(b => b.x + b.w));
  const [hug, dom, cla, eli, isa] = ['huguette', 'dominique', 'claudine', 'eliane', 'isabelle'].map(g => boxes[g]);
  // The airstrip: halfway between the Huguette and Dominique positions, from their northern ends down to Claudine.
  const hx = mid(hug)[0], dx = mid(dom)[0], gapX = (right(hug) + left(dom)) / 2;
  const sx = Math.min(Math.max(hx, gapX), dx), sTop = Math.min(top(hug), top(dom)) - 40, sBot = Math.max(top(cla) - 70, sTop + 300);
  const tilt = (mid(cla)[0] - mid(hug)[0]) * 0.15;
  const strip = [[sx - tilt, sTop], [sx + tilt, sBot]];
  // The river: east of the airstrip, west of the Dominique hills, between Claudine and Éliane, past Isabelle.
  const domEdge = left(dom), cuts = [];
  const r1 = Math.max(sx + 60, (sx + domEdge) / 2);
  cuts.push([r1, top(dom) - 220], [r1 + 10, mid(dom)[1]]);
  cuts.push([(right(cla) + left(eli)) / 2, (mid(cla)[1] + mid(eli)[1]) / 2]);
  const ib = isa.map(b => [b.x + b.w / 2, b.y + b.h / 2]);
  const ix = ib.length > 1 ? (ib[0][0] + ib[1][0]) / 2 : ib[0][0] + 110, iy = ib.reduce((s, p) => s + p[1], 0) / ib.length;
  cuts.push([ix, top(isa) - 160], [ix - 10, iy], [ix - 40, bottom(isa) + 260]);
  cuts.sort((a, b) => a[1] - b[1]);
  // It meets the river drawn beyond the map's edges (terrain.js) at 53% across the top and 42% across the bottom.
  const tail = cuts.at(-1)[0];
  const river = [[0.53 * w, 0], ...cuts, [tail - 20, h]];
  // On south past the map's edge, carrying on from wherever the river leaves it.
  const south = [[tail - 20, h], [tail - 60, h * 1.08], [tail + 10, h * 1.2], [tail - 30, h * 1.35], [tail, h * 1.5]];
  // The reserve strip, just north of Isabelle and clear of the river.
  const iTop = top(isa), rx = left(isa) - 90;
  const reserve = [[rx, iTop - 260], [rx + 12, iTop - 60]];
  const all = MAIN.flatMap(g => boxes[g]);
  // The wire sits close round the cards (owner, 2026-12-31 10:22: a bit smaller). Rounded, so a card that grows by a
  // few pixels does not redraw it.
  const held = map.wireMid ||= {};
  const near = list => list.map(b => {
    const key = `${b.id},${b.w},${w},${h}`, now = b.y + b.h;
    if (!(Math.abs(now - held[key]) < 6)) held[key] = now;
    return { ...b, y: held[key] - b.w * 0.6, h: b.w * 1.05 };
  });
  // Viet Minh approach trenches dug in toward each position from outside the wire, zigzagging so no stretch can be
  // fired along. A trench that would run through another position is left out.
  const every = Object.values(boxes).flat();
  const through = (a, b, own) => every.some(o => o !== own && [0.2, 0.35, 0.5, 0.65, 0.8].some(t => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return x > o.x - 20 && x < o.x + o.w + 20 && y > o.y - 20 && y < o.y + o.h + 20;
  }));
  const sieges = [];
  const progress = dug?.progress, fallen = new Set(dug?.fallen || []);
  const done = id => (progress ? progress[id] || 0 : 1);
  const partly = (a, b, f) => [a, [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]];
  const turn = ([x, y], deg) => { const r = deg * Math.PI / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
  // Approach trenches dug from the hills towards each position's wire (2026-12-29 22:39: several to each, fanned out,
  // each starting later and growing as the siege closes in; only the part dug so far is drawn). The outposts too.
  const FAN = [[0, 1, 0], [-28, 0.85, 0.3], [26, 0.75, 0.55]]; // [angle off the straight line, reach, progress it starts at]
  const outposts = ['gabrielle', 'annemarie', 'beatrice'].flatMap(g => boxes[g] || []);
  for (const [list, centre, reach] of [[[...all, ...outposts], mid(all), 330], [isa, mid(isa), 260]]) {
    for (const b of list) {
      // A taken position keeps the trenches dug to it, all the way (owner, 2026-12-29 23:21).
      const p = fallen.has(b.id) ? 1 : done(b.id);
      if (p <= 0) continue;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      let dx = cx - centre[0], dy = cy - centre[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      FAN.forEach(([deg, far, from], i) => {
        if (p <= from) return;
        const [ux, uy] = turn([dx, dy], deg);
        const t = Math.min(b.w / 2 / Math.abs(ux || 1e-6), b.h / 2 / Math.abs(uy || 1e-6));
        const end = [cx + ux * (t + 26), cy + uy * (t + 26)], start = [end[0] + ux * reach * far, end[1] + uy * reach * far];
        if (through(start, end, b)) return;
        const f = Math.min(1, (p - from) / (1 - from));
        sieges.push(partly(start, end, f));
        // Once a trench is close, a side branch: the parallel trench the assault forms up in.
        if (i === 0 && p >= 0.7) sieges.push([[end[0] + ux * reach * 0.45, end[1] + uy * reach * 0.45], [end[0] + ux * reach * 0.45 - uy * 90, end[1] + uy * reach * 0.45 + ux * 90]]);
      });
    }
  }
  // As the Viet Minh take ground, their trenches run on from the positions they hold towards the next ones still
  // French: a short stub at once, dug further as the next position comes under threat.
  const byId = Object.fromEntries(every.map(x => [x.id, x]));
  for (const id of fallen) {
    const a = byId[id];
    if (!a) continue;
    for (const n of neighbours(id)) {
      const b = byId[n];
      if (!b || fallen.has(n)) continue;
      const ac = [a.x + a.w / 2, a.y + a.h / 2], bc = [b.x + b.w / 2, b.y + b.h / 2];
      let dx = bc[0] - ac[0], dy = bc[1] - ac[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const ta = Math.min(a.w / 2 / Math.abs(dx || 1e-6), a.h / 2 / Math.abs(dy || 1e-6)) + 20;
      const tb = Math.min(b.w / 2 / Math.abs(dx || 1e-6), b.h / 2 / Math.abs(dy || 1e-6)) + 26;
      const start = [ac[0] + dx * ta, ac[1] + dy * ta], end = [bc[0] - dx * tb, bc[1] - dy * tb];
      if (Math.hypot(end[0] - start[0], end[1] - start[1]) < 40) continue;
      sieges.push(partly(start, end, Math.max(0.25, done(n))));
    }
  }
  const zig = ([a, b]) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 34)), nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
    return 'M' + Array.from({ length: n + 1 }, (_, k) => {
      const f = k / n, off = k && k < n ? (k % 2 ? 12 : -12) : 0;
      return `${((a[0] + (b[0] - a[0]) * f + nx / nl * off) / w * 100).toFixed(2)} ${((a[1] + (b[1] - a[1]) * f + ny / nl * off) / h * 100).toFixed(2)}`;
    }).join('L');
  };
  return {
    siege: sieges.map(zig).join(''),
    river: smooth(river, false, w, h), south: smooth(south, false, w, h),
    mainWire: wire(near(all), 45, w, h), barbed: wire(near(all), 70, w, h), isaWire: wire(near(isa), 40, w, h),
    strip: smooth(strip, false, w, h), reserve: smooth(reserve, false, w, h),
    labels: { airfield: [sx + 30, (sTop + sBot) / 2 - 40], reserve: [rx + 30, iTop - 200], stream: [ix + 50, bottom(isa) + 120],
      wire: [left(all) - 230, mid(all)[1]] },
    // The small April positions, placed from their neighbours: Françoise west of Huguette, Lily between Huguette and
    // Claudine on the west side, Junon south-east of Claudine by the river, Épervier below the airstrip's south end.
    notes: { 'Françoise': [left(hug) - 190, mid(hug)[1] - 10], Lily: [Math.min(left(hug), left(cla)) - 150, (bottom(hug) + top(cla)) / 2 - 10],
      Junon: [right(cla) + 24, bottom(cla) - 20], 'Épervier': [sx + 34, (sBot + top(cla)) / 2 + 10] },
  };
}
// French units, guns and stores drawn beside the position they belonged to: [position, across, down], in card widths
// from the card's top-left corner (so they keep their place at every zoom and wherever the card is dragged).
const FRENCH_HOME = {
  'V/7 RTA': ['gabrielle', 1.12, 0.1], 'III/13 DBLE': ['beatrice', 1.12, 0.2], 'BT 3': ['annemarie', -0.42, 0.15],
  'BT 2': ['huguette', -0.42, 0.1], 'I/2 REI': ['huguette1', -0.42, 0.3], 'I/13 DBLE': ['claudine5', -0.42, 0.2],
  'Chaffees': ['claudine', -0.42, 0.5], 'III/3 RTA': ['dominique', 1.12, 0.1], '8 BPC': ['dominique1', 1.12, 0.3],
  'I/4 RTM': ['eliane1', 1.12, 0.1], '1 BEP': ['eliane', 1.12, 0.2], '5 BPVN': ['eliane4', -0.42, 0.2],
  'III/3 REI': ['isabelle', -0.42, 0.1], 'II/1 RTA': ['isabelle5', 1.12, 0.1],
  '155mm': ['claudine5', 1.08, 0.75], 'Gun pits': ['isabelle', 1.08, 0.75], 'Aid post': ['claudine', 1.08, 0.75],
  'Ammunition': ['isabelle', -0.5, 0.75], Headquarters: ['claudine', 1.1, 0.05], 'Quartermaster': ['claudine5', -0.55, 0.85], 'G.M. Isabelle': ['isabelle', -0.1, 1.15],
};
// Other landmarks kept beside the positions they belong with, the same way (2026-12-29 21:27 map pass): placed by
// per cent of the map they had drifted far from where they were (the Bailey bridge and Muong Thanh by Isabelle, the
// five-hills note on the west side). Keyed by their name.
const ANCHOR = {
  'Muong Thanh': ['claudine5', 1.2, 0.3],            // the village the camp was built round, by the river and the command post
  'Bailey bridge': ['claudine', 1.6, 0.12],         // across the Nam Youm between Claudine and Éliane
  'Phase I': ['gabrielle', 1.2, 0.6],                // 13–17 March: the northern outposts
  'Phase II': ['dominique1', 1.6, 0.25],              // 30 March: the battle of the five hills, east of the river
  'Phase III': ['eliane', 1.3, 1.05],                // 1–7 May: the last assault, on Éliane and the centre
};
const OWN = { 'main-river': 'river', 'main-wire': 'mainWire', 'isa-wire': 'isaWire', 'main-strip': 'strip', 'reserve-strip': 'reserve', 'main-barbed': 'barbed', 'inner-siege': 'siege', 'south-river': 'south' };

export function follow(map, ground) {
  if (!map.offsetWidth) return;
  // Nothing to bend again if no strongpoint moved or changed size and no trench was dug further (most refreshes:
  // selecting or playing a card). Bending rewrote ~250 paths and labels each time and made the ground be copied again.
  const key = JSON.stringify([map.offsetWidth, map.offsetHeight, ground, dug,
    [...map.querySelectorAll(':scope > [data-point]')].map(l => `${l.offsetLeft},${Math.round((l.offsetTop + l.offsetHeight / 2) / 4)},${l.offsetWidth},${l.style.getPropertyValue('--dx')},${l.style.getPropertyValue('--dy')}`)]);
  if (key === map.bentFor) return;
  map.bentFor = key;
  const warp = warper(map, ground), w = map.offsetWidth, h = map.offsetHeight, pull = puller(map), own = isabelle(map);
  const land = landmarks(map);
  for (const path of map.querySelectorAll('.terrain path')) {
    path.dataset.d ||= path.getAttribute('d');
    const mine = land && Object.keys(OWN).find(c => path.classList.contains(c));
    if (mine) { path.setAttribute('d', land[OWN[mine]]); continue; }
    // The perimeter is two closed lines: the main position, then Isabelle's.
    const bent = bend(path.dataset.d, path.matches('.perimeter ~ .perimeter') ? own : warp);
    path.setAttribute('d', path.classList.contains('strongline') ? draw(bent, pull) : bent);
  }
  // Symbols and labels keep their shape and are only shifted.
  for (const node of map.querySelectorAll('.deco, .axis, .place:not(.legend):not(.far)')) {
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
  // The names of the landmarks go with them.
  if (land) for (const [cls, [tx, ty]] of Object.entries(land.labels)) {
    const node = map.querySelector(cls === 'reserve' ? '.place.airfield.reserve' : `.place.${cls}:not(.reserve)`);
    if (node) node.style.translate = `${(tx - node.offsetLeft).toFixed(1)}px ${(ty - node.offsetTop).toFixed(1)}px`;
  }
  for (const node of map.querySelectorAll('div.deco.regiment.f, div.deco.gun.f, div.deco.aid, div.deco.dump, div.deco.tanks, div.deco.post, div.deco.note.f')) {
    const key = (node.querySelector('small') || node.querySelector('b'))?.textContent.trim();
    const home = FRENCH_HOME[key], lane = home && map.querySelector(`:scope > [data-point="${home[0]}"]`);
    if (!lane) continue;
    const tx = lane.offsetLeft + lane.offsetWidth * home[1], ty = lane.offsetTop + lane.offsetWidth * home[2];
    node.style.translate = `${(tx - node.offsetLeft).toFixed(1)}px ${(ty - node.offsetTop).toFixed(1)}px`;
  }
  for (const node of map.querySelectorAll('div.deco.village, div.deco.bridge, div.deco.note.v')) {
    const key = (node.querySelector('small') || node.querySelector('b'))?.textContent.trim(), home = ANCHOR[key];
    const lane = home && map.querySelector(`:scope > [data-point="${home[0]}"]`);
    if (!lane) continue;
    const tx = lane.offsetLeft + lane.offsetWidth * home[1], ty = lane.offsetTop + lane.offsetWidth * home[2];
    node.style.translate = `${(tx - node.offsetLeft).toFixed(1)}px ${(ty - node.offsetTop).toFixed(1)}px`;
  }
  if (land) for (const node of map.querySelectorAll('div.deco.note.f')) {
    const at = land.notes[node.textContent.trim()];
    if (at) node.style.translate = `${(at[0] - node.offsetLeft).toFixed(1)}px ${(at[1] - node.offsetTop).toFixed(1)}px`;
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
