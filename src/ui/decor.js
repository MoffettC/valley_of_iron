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

const OUTER_SIEGE = [
  [[99, 24], [108, 20], [118, 22], [130, 17]], [[1, 27], [-9, 24], [-20, 28], [-32, 25]], [[1, 57], [-10, 60], [-22, 56]],
  [[99, 74], [110, 78], [122, 75], [136, 80]], [[1, 74], [-12, 77], [-24, 73]], [[84, 1], [92, -8], [104, -12]],
  [[30, 2], [24, -10], [12, -15]], [[30, 99], [24, 110], [12, 114]], [[74, 99], [82, 111], [96, 114]],
];

// Lines stretched with the map.
const GRID = [20, 40, 60, 80].map(n => `M${n},0V100M0,${n}H100`).join('');

export const lines = () => line('grid', GRID) + line('flight', 'M100 74C86 80 70 82 52 76M100 90C84 92 68 80 58 62')
  + line('supply', 'M100 3C86 5 74 10 70 20S84 30 88 40') + SIEGE.map(p => line('siege', zigzag(p))).join('')
  + OUTER_SIEGE.map(p => line('siege', zigzag(p))).join('')
  + line('flight', 'M100 74C114 70 130 72 150 66M100 90C116 94 132 92 150 98')
  + line('supply', 'M100 3C112 1 128-8 150-12')
  + line('track', 'M100 16C114 18 130 12 150 14M0 62C-14 60-30 66-48 62')
  + COMMS.map(p => line('comms', zigzag(p, 0.5, 1.3))).join('')
  + line('paddy', PADDY)
  + line('barbed main-barbed', 'M16 33C18 24 34 24 44 27S73 28 81 36S85 61 78 68S58 75 43 74S22 68 18 55S14 41 16 33Z')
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
  [50, 46, 'f', '155mm'], [56, 62, 'f'], [38.8, 83, 'f', 'Gun pits'], [28, 93, 'f']].map(g => gun(...g)).join('');

const COMPASS = '<circle cx="32" cy="32" r="22"/><path d="M32 2L37 27L32 32L27 27zM62 32L37 37L32 32L37 27zM32 62L27 37L32 32L37 37zM2 32L27 27L32 32L27 37z"/>';

// Supply, air defence, high ground and the units of both sides.
const BIKE = [0, 26, 52].map(x => `<g transform="translate(${x} 0)"><circle cx="5" cy="17" r="4.5"/><circle cx="18" cy="17" r="4.5"/>`
  + '<path d="M5 17l5-8h7l1 8M10 9l3 8M15 6h4M7 7h9"/></g>').join('');
const porters = (x, y, label) => mark(x, y, 'porters line', 76, 24, BIKE, label);
const flak = (x, y, label = '') => mark(x, y, 'flak line', 58, 58, '<circle class="range" cx="29" cy="29" r="27"/><path d="M29 38V14M24 38l5-10 5 10M20 40h18M24 16l5-6 5 6"/>', label);
const peak = (x, y, name) => mark(x, y, 'peak', 20, 14, '<path d="M10 1l9 12H1z"/>', name);
const plane = (x, y, deg, label, cls = 'aircraft') => mark(x, y, cls, 36, 36,
  `<path transform="rotate(${deg} 18 18)" d="M17 2h2l2 12 13 7v3l-13-4-1 9 5 4v2l-7-2-7 2v-2l5-4-1-9-13 4v-3l13-7z"/>`, label);
const PLUS = '<path d="M10 2h8v8h8v8h-8v8h-8v-8H2v-8h8z"/>';
const TANK = '<path d="M4 14h30l-3 7H8zM11 8h13l3 6H9zM26 10h11v2H26z"/>';
const CRATES = '<path d="M2 12h11v10H2zM15 12h11v10H15zM8 2h11v10H8zM28 12h9v10h-9z"/>';
const CAVE = '<path d="M2 22Q18-4 34 22zM13 22q5-12 10 0z" fill-rule="evenodd"/>';
const ARM = {
  inf: '<path d="M4 10l24 14M28 10L4 24"/>',
  gun: '<circle cx="16" cy="17" r="3.5"/>',
  para: '<path d="M4 10l24 14M28 10L4 24M10 22q6-7 12 0"/>',
  tank: '<ellipse cx="16" cy="17" rx="8" ry="4.5"/>',
};
const SIZE = { XX: 'M9 1l5 6M14 1L9 7M18 1l5 6M23 1l-5 6', III: 'M11 1v6M16 1v6M21 1v6', II: 'M13 1v6M19 1v6' };
const unit = (x, y, name, size, arm = 'inf', side = '') => mark(x, y, `regiment line ${side}`, 32, 26,
  `<path d="M4 10h24v14H4z"/>${ARM[arm]}<path d="${SIZE[size]}"/>`, name);
// Viet Minh divisions and their regiments, then the French garrisons, placed about where they fought.
const UNITS = [
  [11, 31, '308 Div', 'XX'], [88, 7, '312 Div', 'XX'], [92, 51, '316 Div', 'XX'], [69, 93, '304 Div', 'XX'], [93, 35, '351 Heavy', 'XX', 'gun'],
  [38, 4, '88th', 'III'], [65, 4, '102nd', 'III'], [37, 17, '36th', 'III'], [67, 13, '165th', 'III'], [75, 8.5, '141st', 'III'], [93, 28, '209th', 'III'],
  [85, 55, '98th', 'III'], [87, 66, '174th', 'III'], [31, 80, '57th', 'III'], [8, 52, '888 Bn', 'II'],
];
const FRENCH = [
  [61, 10, 'V/7 RTA', 'II'], [89, 22.5, 'III/13 DBLE', 'II'], [36.5, 34, 'BT 3', 'II'], [19, 49, 'I/2 REI', 'II'],
  [32, 63, 'I/13 DBLE', 'II'], [53, 58, '1 BEP', 'II', 'para'], [53, 65.5, '8 BPC', 'II', 'para'], [55, 37, 'III/3 RTA', 'II'],
  [76, 38.5, 'BT 2', 'II'], [79, 59, 'I/4 RTM', 'II'], [57.5, 82.5, 'III/3 REI', 'II'], [57.5, 89.5, 'II/1 RTA', 'II'],
  [56, 47, '5 BPVN', 'II', 'para'], [61, 71, 'Chaffees', 'II', 'tank'],
];
const note = (x, y, cls, title, text) => `<div class="deco note ${cls}" style="left:${x}%;top:${y}%"><b>${title}</b>${text}</div>`;

const EXTRA = () => porters(66, 4.5, 'Porter columns from China') + porters(2, 29, 'Rice for 50,000')
  + flak(31.5, 3.5, '367th AA') + flak(84, 27) + flak(4, 63.5, 'Flak belt') + flak(86, 79)
  + peak(95, 17.5, 'Hill 633') + peak(66, 66.5, '464 · A1') + peak(74, 49.5, '468') + peak(61, 32.5, '490') + peak(80, 91.5, 'Hill 781') + peak(20, 87, 'Hill 506') + peak(2, 8, 'Hill 701')
  + UNITS.map(u => unit(...u)).join('') + FRENCH.map(([x, y, name, size, arm]) => unit(x, y, name, size, arm, 'f')).join('')
  + peak(75, 36, '505') + peak(80.5, 61, 'Mont Fictif') + peak(77, 69.5, 'Mont Chauve 486')
  + mark(57, 62.5, 'aid', 28, 28, PLUS, 'Aid post') + mark(38.8, 89.5, 'dump', 40, 24, CRATES, 'Ammunition')
  + mark(59, 75.5, 'tanks', 40, 24, CRATES, 'Quartermaster')
  + mark(86, 40.5, 'casemate', 36, 24, CAVE, 'Guns in casemates') + mark(94, 45, 'casemate', 36, 24, CAVE)
  + plane(44, 43, 118, 'Burnt-out Dakota', 'wreck') + plane(72, 82, 250, 'Air drop from Hanoi') + plane(79, 84, 250, '')
  + note(84, 33, 'v', 'Muong Phang →', 'General Giap’s headquarters')
  + note(3, 3.5, 'v', 'Phase I', '13–17 March: the northern hills')
  + note(2.5, 56.5, 'v', 'Phase II', '30 March: the battle of the five hills')
  + note(33, 76.5, 'v', 'Phase III', '1–7 May: the last assault')
  + note(2.5, 74, 'title', 'Vallée de Diên Biên Phu', 'Situation sketch · March–May 1954<br>Not to scale')
  + note(24, 88, 'f', 'G.M. Isabelle', 'Lalande’s detached garrison');

// Positions beyond the map, in the open country round it.
export const outerMarks = () => [
  village(-22, 12, 'Ban Na Loi'), village(118, 56, 'Ban Hong Lech'), village(24, -20, 'Ban Tau'), village(70, 119, 'Ban Pa Pet'), village(-18, 78, 'Ban Kho Lai'),
  gun(112, 18, 'v'), gun(116, 21, 'v'), gun(-15, 38, 'v'), gun(-18, 41, 'v'), gun(63, -12, 'v'),
  porters(-30, 4, 'Supply columns'), porters(112, -10, 'Trucks from Tuan Giao'), flak(122, 40), flak(-26, 56), flak(40, 118),
  unit(120, 82, 'Reserve regiment', 'III'), unit(-24, 96, 'Laos screen', 'III'), unit(46, -24, 'Lai Chau column', 'III'),
  peak(-28, 26, 'Hill 1145'), peak(128, 28, 'Hill 1188'), peak(86, -22, 'Hill 936'), peak(14, 122, 'Hill 812'), peak(116, 104, 'Hill 754'),
  move(-20, 20, 14, 'v', 96), move(112, 36, 176, 'v', 96), move(80, -14, 112, 'v', 80), move(-16, 66, -10, 'v', 90), move(114, 68, 190, 'v', 90),
].join('');

export const marks = () => MOVES + GUNS + EXTRA()
  + village(11, 26, 'Ban Keo') + village(89, 17.5, 'Him Lam') + village(61, 23, 'Ban Ten') + village(36, 71.5, 'Muong Thanh') + village(30, 92, 'Hong Cum')
  + village(41, 20, 'Ban Khe Phai') + village(8, 43, 'Ban Ong Pet') + village(14, 66, 'Ban Kho Lai') + village(24, 74.5, 'Ban Palech') + village(63, 79.5, 'Ban Som')
  + zone(30, 19, 'Drop zone Natasha') + zone(60, 74, 'Drop zone Simone')
  + craters(27, 21) + craters(72, 49) + craters(18, 69) + craters(46, 72) + craters(34, 78)
  + mark(55.5, 52, 'post', 30, 34, '<path d="M5 33V2h3v31zM9 3h19l-5 7 5 7H9z"/>', 'Headquarters')
  + mark(45.5, 74, 'bridge', 56, 22, '<path d="M2 6h52M2 16h52M10 6v10M22 6v10M34 6v10M46 6v10M2 2l5 4M54 2l-5 4M2 20l5-4M54 20l-5-4"/>', 'Bailey bridge')
  + mark(4, 93.5, 'compass', 64, 64, COMPASS)
  + note(20, 56.5, 'f', 'Françoise', '') + note(46, 68.8, 'f', 'Junon', '')
  // Positions made in April: Épervier out of Dominique 4, west of the river below the airstrip; Lily between Huguette and Claudine.
  + note(44, 49.3, 'f', 'Épervier', '') + note(25, 52.6, 'f', 'Lily', '')
  + '<span class="place laichau">To Lai Chau</span><span class="place road-name">To Tuan Giao</span><span class="place laos">To Laos</span>';
