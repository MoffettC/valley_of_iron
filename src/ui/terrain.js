// The ground, drawn like a staff map (the contours are in relief.js): woods, the river, the French perimeter and the Viet Minh lines of attack.
// Simplified from the usual accounts of the siege; not to scale.
import { lines, marks, outerMarks } from './decor.js';
import { detail } from './detail.js';
import { farNames } from './far.js';

const svg = (cls, box, body, stretch = 'xMidYMid meet') => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="${stretch}" aria-hidden="true">${body}</svg>`;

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
const OUTER_WOODS = ring(13, 500).filter(([, , r]) => r > 0.3).map(([x, y, r]) => wood(x.toFixed(1), y.toFixed(1), 5 + Math.round(r * 4))).join('');
const OUTER_PATHS = '<path class="river" d="M53 0C58-7 48-12 54-22S48-36 53-48"/><path class="river south-river" d="M42 100C38 108 48 114 42 122S48 138 44 150"/>'
  + '<path class="road" d="M42 0C40-7 30-11 28-22S14-36 12-48M53 100C52 108 58 114 56 122S62 138 60 150M100 12C109 8 118 6 126-2S142-8 150-14"/>';
const OUTER_NAMES = [[-13, 17, 'Upland forest'], [107, 30, 'Eastern heights'], [-12, 92, 'Road to Laos']]
  .map(([x, y, name]) => `<span class="place" style="left:${x}%;top:${y}%">${name}</span>`).join('');

// An arrow of advance with the division that made it.
const attack = (x, y, turn, label, note) => `<div class="axis" style="left:${x}%;top:${y}">${
  svg('', '0 0 90 46', `<path d="M2 8C30 6 48 14 62 27L68 20L84 43L56 40L62 34C50 23 32 17 2 22Z" transform="${turn}"/>`)}<b>${label}</b><small>${note}</small></div>`;
const MIRROR = 'matrix(-1 0 0 1 90 0)';

export const terrain = () => svg('terrain', '0 0 100 100', `
    ${OUTER_PATHS}
    <path class="river main-river" d="M53 0C54 7 58 13 58 19S53 30 52 34S49 44 49 50S53 61 53 64C53 68 48 71 44 74S41 79 43 80S51 84 50 86S47 90 46 92S43 97 42 100"/>
    <path class="stream-line" d="M100 17C92 16 90 20 84 19S74 22 68 21S61 23 57 22"/>
    <path class="road west-road" d="M42 0C41 6 37 9 38 14S36 23 37 26S37 32 38 35S39 42 40 44S45 53 45 56S47 60 46 62C43 67 39 67 36 68S29 72 30 74S30 79 31 80L38 84"/>
    <path class="road" d="M100 12L88 20C85 23 83 27 80 29S73 34 70 35S64 38 62 40S59 46 59 49S60 55 59 58S55 63 55 66S52 70 53 72S55 77 55 80S54 83 54 86S53 95 53 100"/>
    <path class="perimeter main-wire" d="M18 33C20 26 34 26 44 29S72 30 79 37S83 60 76 66S58 73 44 72S24 66 20 54S16 40 18 33Z"/>
    <path class="perimeter isa-wire" d="M36 84C38 78 58 77 61 83S58 94 48 94S34 90 36 84Z"/>
    <path class="siege inner-siege" d="M0 0"/>
    <path class="strip-line main-strip" d="M40 31L47 51"/>
    <path class="strip-line reserve-strip" d="M50.5 72L52 78"/>
    <path class="strongline" d="M18 60c0-3 10-3 10 0s-10 3-10 0zM44 71.5c0-3 10-3 10 0s-10 3-10 0zM23.6 55.4c0-2.8 9.2-2.8 9.2 0s-9.2 2.8-9.2 0zM43.2 52.4c0-2.4 6-2.4 6 0s-6 2.4-6 0z"/>
    ${lines()}`, 'none')
  + detail()
  + WOODS + OUTER_WOODS + OUTER_NAMES + outerMarks() + farNames()
  + marks()
  + attack(26, '8%', '', 'Div. 308', '14–15 March')
  + attack(87, '11.5%', MIRROR, 'Div. 312', '13 March')
  + attack(85, '46%', MIRROR, 'Div. 316', '30 March')
  + attack(74, '87.5%', MIRROR, 'Div. 304', 'cuts off Isabelle')
  + '<span class="place north">▲ North</span><span class="place airfield">Main airstrip</span><span class="place airfield reserve">Reserve strip</span><span class="place stream">Nam Youm</span><span class="place wire">French perimeter</span>'
  + '<span class="legend"><i class="held"></i>French march line<i class="open"></i>Attack route open<i class="trench"></i>Trench inside a strongpoint<br>› the way the attack runs · ⬡ a strongpoint\'s perimeter · Isabelle is cut off from the rest</span>';
