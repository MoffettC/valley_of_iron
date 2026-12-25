// Finer staff-map detail that appears as the player zooms in: the near layer from 100%, the close layer from 140%.
// Positions are per cent of the map and run past 0-100 into the open country. Not to scale.
const rand = n => { const x = Math.sin(n * 57.3 + 4.7) * 24634.6345; return x - Math.floor(x); };

// An even but unplanted scatter over the whole ground. The same every time.
function scatter(step, seed) {
  const spots = [];
  for (let y = -40, i = seed; y <= 140; y += step) {
    for (let x = -44; x <= 144; x += step, i += 3) {
      spots.push([+(x + (rand(i) - 0.5) * step).toFixed(1), +(y + (rand(i + 1) - 0.5) * step).toFixed(1), rand(i + 2)]);
    }
  }
  return spots;
}

const icon = (x, y, w, h, body, label = '', cls = '') => `<div class="bit ${cls}" style="left:${x}%;top:${y}%">`
  + `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>${label && `<small>${label}</small>`}</div>`;

// Near: what grows and is farmed there.
const SCRUB = (x, y) => icon(x, y, 26, 14, '<circle cx="4" cy="9" r="3"/><circle cx="11" cy="5" r="2.5"/><circle cx="14" cy="11" r="2"/><circle cx="22" cy="7" r="3"/>', '', 'green');
const GRASS = (x, y) => icon(x, y, 26, 10, '<path class="ink" d="M2 9l2-6M5 9V2M8 9l2-6M16 9l2-6M19 9V3M22 9l2-6"/>', '', 'green');
const PADDY = (x, y) => icon(x, y, 46, 26, '<path class="ink" d="M2 4h20v9H2zM22 4h22v9H22zM6 13h24v11H6zM30 13h12v11H30z"/>');

// Close: what the armies dug and left.
const HUT = '<path d="M1 9l8-7 8 7v8H1z"/>';
const FOXHOLES = '<path class="ink" d="M2 8a4 4 0 0 0 8 0M14 12a4 4 0 0 0 8 0M27 6a4 4 0 0 0 8 0M38 13a4 4 0 0 0 8 0"/>';
const STAKES = '<path class="ink" d="M2 3l6 8M8 3l-6 8M16 3l6 8M22 3l-6 8M30 3l6 8M36 3l-6 8M5 7h28"/>';
const PIT = '<circle class="ink" cx="11" cy="11" r="9"/><path class="ink" d="M7 15l8-8M13 7h3v3"/>';
const DUGOUT = '<path class="ink" d="M2 14V6h24v8M7 6V2h14v4M11 14v-4h6v4"/>';

const PLACES = [
  [33, 12, 'Listening post'], [67, 15, 'Outpost wire'], [17, 27, 'Sunken track'], [79, 38, 'Forward observers'], [30, 45, 'Ford'],
  [57, 42, 'Water point'], [27, 58, 'Mortar pits'], [72, 58, 'Fuel dump'], [45, 88, 'Field kitchen'], [63, 80, 'Footbridge'],
  [12, 40, 'Abandoned rice barns'], [88, 66, 'Gun track'], [48, 33, 'Signals cable'], [34, 67, 'Parachute recovery'],
  [-14, 45, 'Ravine'], [114, 80, 'Charcoal kilns'], [70, -16, 'Mule track'], [20, 117, 'Ferry crossing'],
];
const WORKS = [HUT, FOXHOLES, STAKES, PIT, DUGOUT];
const SIZES = [[18, 18], [48, 18], [40, 14], [22, 22], [28, 16]];

const STREAMS = 'M52 18C44 16 40 22 32 20S22 12 14 14M53 37C62 40 66 34 76 38S90 46 102 42M50 58C40 60 36 68 26 66S12 72 -6 68'
  + 'M55 72C64 74 70 82 82 80S98 86 112 84M8 -20C14-10 26-8 30 0M112 2C104 12 108 22 100 30';
const PATHS = 'M14 -6C20 6 30 10 34 24S24 46 12 52S-6 70 -20 74M70 -8C66 8 80 16 76 30S90 52 104 58S126 68 138 66'
  + 'M24 108C32 96 46 94 56 100S80 106 96 98M38 44C48 48 56 46 66 40';
const sheet = body => `<svg class="terrain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;

let cache;
export function detail(hill) {
  if (cache) return cache;
  // Extra height lines between the main hills.
  const minor = scatter(31, 900).map(([x, y, r], i) => hill(x, y, 4 + r * 3, 3 + r * 2.5, 5, i % 13)).join('');
  const near = sheet(`${minor}<path class="brook" d="${STREAMS}"/><path class="footpath" d="${PATHS}"/>`)
    + scatter(6.5, 40).filter(([, , r]) => r > 0.4).map(([x, y, r]) => (r > 0.72 ? SCRUB : GRASS)(x, y)).join('')
    + scatter(19, 300).filter(([, , r]) => r > 0.4).map(([x, y]) => PADDY(x, y)).join('');
  const close = scatter(7.5, 700).filter(([, , r]) => r > 0.5).map(([x, y, r], i) => {
    const kind = i % WORKS.length;
    return icon(x, y, ...SIZES[kind], WORKS[kind], '', r > 0.8 ? 'red' : '');
  }).join('') + PLACES.map(([x, y, name]) => icon(x, y, 12, 12, '<circle cx="6" cy="6" r="2.5"/><circle class="ink" cx="6" cy="6" r="5"/>', name)).join('');
  return (cache = `<div class="lod near" aria-hidden="true">${near}</div><div class="lod close" aria-hidden="true">${close}</div>`);
}
