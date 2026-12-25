// Extra staff-map detail that sits behind the strongpoints: siege trenches, wire, guns, villages,
// drop zones and movement arrows. Simplified and not to scale. Positions are per cent of the map.

// A zigzag through the given points, the way a trench is dug.
function zigzag(points, amp = 0.7, step = 1.6) {
  let d = `M${points[0]}`, flip = 1;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / step));
    for (let k = 1; k <= n; k++, flip = -flip) {
      const f = k / n, off = k === n ? 0 : amp * flip;
      d += `L${(ax + (bx - ax) * f - (by - ay) / len * off).toFixed(2)},${(ay + (by - ay) * f + (bx - ax) / len * off * 0.45).toFixed(2)}`;
    }
  }
  return d;
}
const line = (cls, d) => `<path class="${cls}" d="${d}"/>`;

const SIEGE = [
  [[99, 24], [90, 28], [82, 34]], [[84, 1], [74, 6], [66, 12], [64, 22]], [[1, 27], [8, 29], [20, 33]],
  [[1, 57], [8, 55], [17, 58], [22, 62]], [[1, 74], [14, 73], [28, 70], [34, 66]], [[99, 74], [88, 72], [76, 67], [70, 62]],
  [[30, 99], [36, 90], [40, 83]], [[74, 99], [66, 93], [62, 86]], [[30, 2], [36, 8], [38, 18]],
];
const COMMS = [[[50, 63], [47, 72], [50, 80]], [[36, 50], [42, 42], [40, 33], [46, 25]], [[50, 58], [58, 55], [68, 56]]];
const PADDY = [[33, 71], [57, 73], [36, 40], [62, 26], [12, 66]].map(([x, y]) =>
  [0, 1, 2, 3].map(i => `M${x + i * 1.5},${y}l-2.2,2.4`).join('') + `M${x - 3},${y + 2.8}h7.5`).join('');

// Lines stretched with the map.
export const lines = () => SIEGE.map(p => line('siege', zigzag(p))).join('')
  + COMMS.map(p => line('comms', zigzag(p, 0.5, 1.3))).join('')
  + line('paddy', PADDY)
  + line('barbed', 'M20 36C32 22 68 21 83 33S91 60 76 68S36 75 21 65S9 46 20 36Z')
  + line('road', 'M46 46C58 44 66 30 78 24S92 14 100 13')
  + line('track', 'M100 16C90 18 86 26 84 33M0 62C10 64 14 70 24 71');

// Small drawings keep their shape, whatever the size of the map.
const mark = (x, y, cls, w, h, body, label = '') => `<div class="deco ${cls}" style="left:${x}%;top:${y}%">`
  + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>${label && `<small>${label}</small>`}</div>`;

const GUN = '<path d="M3 17l19-10 3 4-15 9z"/><circle cx="11" cy="18" r="5"/><path d="M11 18L2 23M22 8l7-4" stroke="currentColor" stroke-width="2.5"/>';
const gun = (x, y, side, label) => mark(x, y, `gun ${side}`, 30, 24, side === 'f' ? GUN : `<g transform="matrix(-1 0 0 1 30 0)">${GUN}</g>`, label);
const HOUSES = '<path d="M1 14l7-7 7 7v8H1zM17 11l8-7 8 7v9H17zM34 16l6-6 6 6v7H34z"/>';
const village = (x, y, name) => mark(x, y, 'village', 48, 24, HOUSES, name);
const zone = (x, y, name) => mark(x, y, 'zone', 56, 56, '<circle cx="28" cy="28" r="26"/><path d="M14 26a14 12 0 0 1 28 0zM14 26l14 16 14-16M28 26v16M25 42h6v6h-6z"/>', name);
const CRATER = [[6, 8, 4], [22, 4, 2.5], [34, 16, 5], [14, 24, 3], [48, 8, 3], [52, 26, 2], [30, 32, 2.5]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const craters = (x, y) => mark(x, y, 'craters', 58, 38, CRATER);

// A curved arrow of movement; 0 degrees points east, 90 south.
const move = (x, y, deg, side, len = 76) => `<svg class="deco move ${side}" style="left:${x}%;top:${y}%;transform:rotate(${deg}deg)" `
  + `width="${len}" height="30" viewBox="0 0 76 30" preserveAspectRatio="none" aria-hidden="true">`
  + '<path class="shaft" d="M3 22Q34 2 66 14"/><path d="M62 5L75 18L57 20Z"/></svg>';

const MOVES = [
  [24, 6, 62, 'v'], [29, 14, 20, 'v'], [68, 3, 122, 'v'], [59, 22, 205, 'v', 60],
  [85, 31, 165, 'v'], [86, 37, 185, 'v', 58], [2, 30, 12, 'v', 58], [4, 57, -8, 'v'], [8, 71, -28, 'v', 90],
  [22, 75, -48, 'v'], [72, 71, 222, 'v', 90], [88, 75, 196, 'v'], [30, 86, -12, 'v'], [64, 88, 192, 'v'], [44, 75, 92, 'v', 56],
  // French counter-attacks, out from the centre.
  [43, 23, -84, 'f'], [37, 37, 196, 'f', 58], [60, 52, -18, 'f', 62], [54, 71, 98, 'f'], [39, 71, 150, 'f', 56],
].map(m => move(...m)).join('');

const GUNS = [[92, 28, 'v', 'Div. 351 guns'], [95, 32, 'v'], [93, 57, 'v'], [95, 60.5, 'v'], [3, 23, 'v'], [72, 2.5, 'v'], [3, 62, 'v'],
  [40, 45, 'f', '155mm'], [55, 61, 'f'], [70, 85, 'f', 'Gun pits'], [28, 93, 'f']].map(g => gun(...g)).join('');

const COMPASS = '<circle cx="32" cy="32" r="22"/><path d="M32 2L37 27L32 32L27 27zM62 32L37 37L32 32L37 27zM32 62L27 37L32 32L37 37zM2 32L27 27L32 32L27 37z"/>';

export const marks = () => MOVES + GUNS
  + village(18, 3, 'Ban Keo') + village(66.5, 1.5, 'Him Lam') + village(56, 24, 'Ban Ten') + village(55, 65, 'Muong Thanh') + village(20, 95, 'Hong Cum')
  + zone(37, 21, 'Drop zone Natasha') + zone(60, 74, 'Drop zone Simone')
  + craters(27, 21) + craters(72, 49) + craters(18, 69) + craters(46, 72) + craters(34, 78)
  + mark(54.5, 55, 'post', 30, 34, '<path d="M5 33V2h3v31zM9 3h19l-5 7 5 7H9z"/>', 'Headquarters')
  + mark(47.5, 66.5, 'bridge', 56, 22, '<path d="M2 6h52M2 16h52M10 6v10M22 6v10M34 6v10M46 6v10M2 2l5 4M54 2l-5 4M2 20l5-4M54 20l-5-4"/>', 'Bailey bridge')
  + mark(4, 93.5, 'compass', 64, 64, COMPASS)
  + '<span class="place road-name">To Tuan Giao</span><span class="place laos">To Laos</span>';
