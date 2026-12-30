// The far country around the valley, seen when zoomed out (2026-12-29 21:15: zoom out to 20%, "keep extending the
// map historically as necessary"). Positions are per cent of the map, like the rest of the ground: the camp map is
// 0–100 both ways, about 260 px a kilometre at 100% zoom; the headquarters sit near (55, 52).
// The near ring (-46…146 across, -42…142 down) is drawn in terrain.js and decor.js; this goes out to the edge of the
// scroll area, -130…230 across and -50…150 down. Shapes are drawn by PixiJS (pixi-map.js); names are page text.
// Simplified from the usual accounts of the siege; not to scale.
export const FAR = { x0: -130, x1: 230, y0: -50, y1: 150, near: { x0: -46, x1: 146, y0: -42, y1: 142 } };

// Hill masses: centre, radius across and down, and how many contour rings.
export const RIDGES = [
  // The eastern heights, where the Viet Minh guns were dug in on the forward slopes.
  [168, 8, 22, 16, 5], [185, 36, 26, 14, 6], [172, 64, 20, 14, 4], [196, 90, 24, 16, 5], [160, 118, 18, 12, 4], [210, 12, 18, 14, 4], [214, 128, 16, 12, 3],
  // The western hills along the way to Laos.
  [-72, 4, 24, 14, 5], [-96, 34, 22, 16, 5], [-64, 58, 18, 12, 4], [-100, 78, 22, 12, 4], [-70, 118, 26, 14, 5], [-112, 132, 14, 10, 3],
  // North and south, where the valley closes in.
  [-10, -46, 26, 6, 3], [120, -47, 24, 5, 3], [20, 147, 22, 5, 3], [110, 147, 26, 5, 3],
];

// Roads and rivers: points in per cent of the map. They start inside the near ring so they join what is drawn there.
export const ROADS = [
  { kind: 'road', points: [[150, -14], [170, -22], [186, -24], [204, -34], [230, -42]] },          // RP 41 north-east to Tuan Giao
  { kind: 'road', points: [[12, -48], [-10, -49], [-40, -50]] },                                   // the Pavie Track to Lai Chau
  { kind: 'road', points: [[0, 81], [-30, 84], [-58, 90], [-84, 88], [-108, 95], [-130, 98]] },    // west to Laos over the Tay Trang pass
  { kind: 'road', points: [[60, 150], [62, 150]] },
  { kind: 'road', points: [[146, 30], [170, 28], [196, 24], [230, 22]] },                          // the track east to Muong Phang
  { kind: 'river', points: [[44, 142], [40, 146], [44, 150]] },
  { kind: 'river', points: [[53, -42], [50, -46], [54, -50]] },
  { kind: 'stream', points: [[146, 50], [166, 52], [190, 46], [230, 50]] },
  { kind: 'stream', points: [[-46, 40], [-70, 44], [-96, 52], [-130, 50]] },
];

// Gun pits and flak, by side; the Viet Minh 105s of Division 351 on the eastern and northern slopes.
export const GUNS = [[158, 16], [164, 22], [172, 18], [160, 40], [166, 46], [176, 44], [158, 70], [166, 74], [-60, -8], [-56, -2], [96, -46], [104, -45]];
export const FLAK = [[-58, 32], [-66, 42], [-54, 52], [154, 96], [176, 102], [40, 146], [-20, -47]];
// Assembly areas: [x, y, width, height] in per cent, drawn as a dotted ring.
export const AREAS = [[-92, -18, 40, 22], [170, -40, 44, 18], [186, 48, 34, 26], [140, 120, 50, 22]];

// Names (page text, so they stay sharp). [x, y, text, kind]: big for regions, small for notes.
export const FAR_NAMES = [
  [-118, -36, 'To Lai Chau by the Pavie Track: evacuated in December 1953 (Operation Pollux)', 'note'],
  [178, -43, 'RP 41 to Tuan Giao, about 80 km: the Viet Minh supply road', 'note'],
  [-126, 104, 'To Laos over the Tay Trang pass, about 35 km', 'note'],
  [180, 108, 'Hanoi about 300 km east by air: the airlift flew from Gia Lam, Bach Mai and Cat Bi', 'note'],
  // Giap's command post, in the hills about 15 km east, at the end of the track (moved out here 2026-12-29 21:46: it sat
  // beside Béatrice, under the near 'Eastern heights' name).
  [192, 16, 'Muong Phang, General Giap’s headquarters, about 15 km east →', 'unit'],
  [-86, -16, 'Division 308 (the Vanguard): assembly', 'unit'],
  [176, -38, 'Division 312: assembly', 'unit'],
  [190, 52, 'Division 316: assembly', 'unit'],
  [144, 124, 'Division 304, 57th Regiment', 'unit'],
  [172, 28, 'Division 351 (heavy): 105mm howitzers dug into the forward slopes', 'note'],
  [-80, 28, '37mm flak west of the airstrip, raided on 28 March', 'note'],
  [-100, 64, 'Western hills', 'region'],
  [30, -48, 'Upper valley', 'region'],
  [30, 148, 'The Nam Youm runs south towards Laos', 'note'],
  [-118, 140, 'Porters’ trails through the hills', 'note'],
  [178, 140, 'Roads cut by French bombers, repaired every night', 'note'],
];
export const farNames = () => FAR_NAMES.map(([x, y, text, kind]) => `<span class="place far ${kind}" style="left:${x}%;top:${y}%">${text}</span>`).join('');
