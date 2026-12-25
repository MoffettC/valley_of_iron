// The ground, drawn like a staff map: contours, woods, the river, the French perimeter and the Viet Minh lines of attack.
// Simplified from the usual accounts of the siege; not to scale.
import { lines, marks, outerMarks } from './decor.js';
import { detail } from './detail.js';

const svg = (cls, box, body, stretch = 'xMidYMid meet') => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="${stretch}" aria-hidden="true">${body}</svg>`;

// Rings of uneven height lines around a hill.
function hill(x, y, rx, ry, rings, seed) {
  return Array.from({ length: rings }, (_, k) => {
    const f = 1 - k / (rings + 0.6);
    const points = Array.from({ length: 12 }, (_, i) => {
      const a = i / 12 * Math.PI * 2;
      const wobble = 1 + 0.16 * Math.sin(a * 3 + seed + k * 0.4) + 0.09 * Math.cos(a * 5 + seed * 2);
      return [x + Math.cos(a) * rx * f * wobble, y + Math.sin(a) * ry * f * wobble];
    });
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].map(n => n.toFixed(1));
    return `<path class="contour" d="M${mid(points[11], points[0])}${points.map((p, i) => `Q${p.map(n => n.toFixed(1))} ${mid(p, points[(i + 1) % 12])}`).join('')}Z"/>`;
  }).join('');
}

const CONTOURS = [[8, 8, 17, 9, 4, 1], [92, 7, 16, 9, 4, 4], [50, 2, 14, 6, 3, 2], [96, 38, 14, 14, 5, 6],
  [3, 48, 12, 13, 4, 3], [84, 62, 13, 8, 3, 5], [12, 88, 18, 9, 4, 7], [88, 92, 17, 10, 4, 8],
  [28, 4, 10, 6, 3, 9], [72, 6, 9, 6, 3, 10], [2, 22, 9, 10, 4, 11], [98, 72, 10, 12, 4, 12], [2, 74, 8, 9, 3, 13], [50, 98, 15, 6, 3, 14], [68, 97, 9, 5, 3, 15]].map(h => hill(...h)).join('');

// A clump of trees or scrub, placed in per cent of the map.
const CROWN = 'M0-7a5 5 0 0 1 5 5a4 4 0 0 1-2 7H1v3h-2V5h-2a4 4 0 0 1-2-7a5 5 0 0 1 5-5z';
const wood = (x, y, n = 7) => `<svg class="wood" style="left:${x}%;top:${y}%" width="92" height="54" viewBox="0 0 92 54" aria-hidden="true">${
  [[10, 16], [26, 9], [40, 20], [57, 10], [72, 19], [20, 34], [50, 38], [68, 40], [82, 33]].slice(0, n)
    .map(([a, b], i) => `<path transform="translate(${a} ${b}) scale(${i % 3 ? 1 : 1.3})" d="${CROWN}"/>`).join('')}</svg>`;

const WOODS = [[1, 1], [9, 6], [80, 1], [88, 8], [1, 44], [1, 68], [7, 80], [3, 92], [86, 70], [90, 86], [76, 93], [30, 95], [62, 96], [20, 1], [38, 3], [66, 2], [96, 22], [1, 20], [1, 56], [96, 52], [97, 86], [18, 96], [46, 97], [84, 97]]
  .map(([x, y], i) => wood(x, y, 9 - (i % 3))).join('');

// Country beyond the edges of the map, out to the edge of the window's scroll area. Positions run past 0-100.
// A jittered grid, so that it is evenly filled but never looks planted. The same every time.
const rand = n => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const ring = (step, seed) => {
  const spots = [];
  for (let y = -42, i = seed; y <= 142; y += step) {
    for (let x = -46; x <= 146; x += step, i += 3) {
      const px = x + (rand(i) - 0.5) * step * 0.8, py = y + (rand(i + 1) - 0.5) * step * 0.8;
      if (px < -3 || px > 103 || py < -3 || py > 103) spots.push([px, py, rand(i + 2), i]);
    }
  }
  return spots;
};
const OUTER_HILLS = ring(17, 1).map(([x, y, r, i]) => hill(x, y, 6 + r * 5, 4 + r * 4, r > 0.55 ? 4 : 3, i % 11)).join('');
const OUTER_WOODS = ring(13, 500).filter(([, , r]) => r > 0.3).map(([x, y, r]) => wood(x.toFixed(1), y.toFixed(1), 5 + Math.round(r * 4))).join('');
const OUTER_PATHS = '<path class="river" d="M55 0C60-7 50-12 56-22S50-36 55-48M58 100C64 107 54 113 60 122S52 138 58 150"/>'
  + '<path class="road" d="M30 0C28-7 20-11 18-22S8-36 6-48M42 100C40 108 30 112 28 122S18 138 16 150M100 13C110 9 118 6 126-2S142-8 150-14"/>';
const OUTER_NAMES = [[-13, 17, 'Upland forest'], [107, 30, 'Eastern heights'], [50, -9, 'To Lai Chau'], [-12, 92, 'Road to Laos']]
  .map(([x, y, name]) => `<span class="place" style="left:${x}%;top:${y}%">${name}</span>`).join('');

// An arrow of advance with the division that made it.
const attack = (x, y, turn, label, note) => `<div class="axis" style="left:${x}%;top:${y}">${
  svg('', '0 0 90 46', `<path d="M2 8C30 6 48 14 62 27L68 20L84 43L56 40L62 34C50 23 32 17 2 22Z" transform="${turn}"/>`)}<b>${label}</b><small>${note}</small></div>`;
const MIRROR = 'matrix(-1 0 0 1 90 0)';

export const terrain = () => svg('terrain', '0 0 100 100', `
    ${CONTOURS}${OUTER_HILLS}${OUTER_PATHS}
    <path class="river" d="M55 0C50 12 58 22 52 34S49 52 55 62S50 80 58 100"/>
    <path class="road" d="M30 0C34 14 46 24 45 40S41 66 48 76S46 90 42 100"/>
    <path class="perimeter" d="M22 36C34 25 66 24 80 34S88 58 74 65S38 71 24 62S12 45 22 36Z"/>
    <path class="perimeter" d="M36 80C44 74 60 74 66 82S62 97 50 97S30 88 36 80Z"/>
    <path class="strip-line" d="M36 27L46 66"/>
    ${lines()}`, 'none')
  + detail(hill)
  + WOODS + OUTER_WOODS + OUTER_NAMES + outerMarks()
  + marks()
  + attack(9, '132px', '', 'Div. 308', '14–17 March')
  + attack(80, '84px', MIRROR, 'Div. 312', '13 March')
  + attack(89, '44%', MIRROR, 'Div. 316', '30 March')
  + attack(17, '84%', '', 'Div. 304', 'cuts off Isabelle')
  + '<span class="place north">▲ North</span><span class="place airfield">Airstrip</span><span class="place stream">Nam Youm</span><span class="place wire">French perimeter</span>'
  + '<span class="legend"><i class="held"></i>Neighbours, both French<i class="open"></i>Neighbour taken<br>Isabelle is cut off: no neighbours</span>';
