// Each map position. Big strongpoints are split into several positions taken one at a time; `group` is the
// strongpoint a position belongs to (its art, perk and story). The main position of a group keeps the group's id.
// after: the position can be attacked once ANY of these has fallen (empty = outer line).
// line: outer or inner. x, y: rough place on a 900 x 640 map, north at the top (not to scale).
// hp, sap, def: the old rules' trench, sap and Defence lengths, no longer used (the rebuild has one Works value).
export const POINTS = [
  { id: 'gabrielle', group: 'gabrielle', line: 'outer', name: 'Gabrielle', x: 450, y: 70, hp: 3, sap: 3, def: 1, km: '≈4 km north', after: [] },
  { id: 'annemarie', group: 'annemarie', line: 'outer', name: 'Anne-Marie', x: 180, y: 130, hp: 1, sap: 3, def: 0, km: '≈2 km north-west', after: [] },
  { id: 'beatrice', group: 'beatrice', line: 'outer', name: 'Béatrice', x: 720, y: 130, hp: 1, sap: 3, def: 1, km: '≈2.5 km north-east', after: [] },
  { id: 'huguette', group: 'huguette', line: 'inner', name: 'Huguette 6', x: 250, y: 260, hp: 2, sap: 4, def: 1, km: '≈1.5 km north-west, at the end of the airstrip', after: ['annemarie', 'gabrielle'] },
  { id: 'huguette1', group: 'huguette', line: 'inner', name: 'Huguette 1', x: 270, y: 330, hp: 2, sap: 3, def: 1, km: '≈1 km west, beside the airstrip', after: ['huguette'] },
  { id: 'dominique', group: 'dominique', line: 'inner', name: 'Dominique 2', x: 680, y: 240, hp: 2, sap: 3, def: 1, km: '≈1.3 km east, the highest hill', after: ['beatrice', 'gabrielle'] },
  { id: 'dominique1', group: 'dominique', line: 'inner', name: 'Dominique 1', x: 620, y: 290, hp: 2, sap: 3, def: 1, km: '≈1 km east', after: ['dominique'] },
  { id: 'dominique3', group: 'dominique', line: 'inner', name: 'Dominique 3', x: 560, y: 330, hp: 2, sap: 3, def: 1, km: '≈700 m east, above the river', after: ['dominique1'] },
  { id: 'eliane1', group: 'eliane', line: 'inner', name: 'Éliane 1', x: 730, y: 360, hp: 3, sap: 4, def: 1, km: '≈1.3 km south-east', after: ['beatrice', 'dominique1'] },
  { id: 'eliane', group: 'eliane', line: 'inner', name: 'Éliane 2', x: 690, y: 420, hp: 4, sap: 5, def: 2, km: '≈1.1 km south-east, the hill the French called Mont Mulet', after: ['eliane1'] },
  { id: 'eliane4', group: 'eliane', line: 'inner', name: 'Éliane 4', x: 620, y: 420, hp: 3, sap: 4, def: 1, km: '≈800 m south-east', after: ['eliane', 'dominique3'] },
  { id: 'claudine5', group: 'claudine', line: 'inner', name: 'Claudine 5', x: 390, y: 360, hp: 2, sap: 3, def: 1, km: '≈600 m west', after: ['huguette1', 'dominique3', 'eliane4'] },
  { id: 'claudine', group: 'claudine', line: 'inner', name: 'Claudine 1', x: 420, y: 400, hp: 2, sap: 3, def: 0, km: '≈500 m south-west: the command post', after: ['claudine5'] },
  { id: 'isabelle5', group: 'isabelle', line: 'outer', name: 'Isabelle 5', x: 500, y: 560, hp: 2, sap: 3, def: 1, km: '≈6 km south, east of the river', after: [] },
  { id: 'isabelle', group: 'isabelle', line: 'outer', name: 'Isabelle 1', x: 440, y: 580, hp: 3, sap: 4, def: 1, km: '≈6 km south', after: ['isabelle5'] },
];
// The strongpoint (group) a position belongs to, and helpers built on it.
export const groupOf = id => POINTS.find(p => p.id === id)?.group || id;
export const GROUPS = [...new Set(POINTS.map(p => p.group))];
export const GROUP_NAMES = { gabrielle: 'Gabrielle', annemarie: 'Anne-Marie', beatrice: 'Béatrice', huguette: 'Huguette', dominique: 'Dominique', eliane: 'Éliane', claudine: 'Claudine', isabelle: 'Isabelle' };
// The command post and the position in front of it.
export const isHQ = id => groupOf(id) === 'claudine';
export const isOuter = id => POINTS.find(p => p.id === id)?.line === 'outer';
// Positions joined by a line on the map: where units march, and where help can come from.
// LINKS.extra: extra lines set at the start of a battle from RULES.crossLinks. 'ring' closes each hill strongpoint into a
// triangle (Dominique 2 to Dominique 3, Éliane 1 to Éliane 4), so a position can be reached from behind; 'all' joins every
// Dominique position to every Éliane position (tested 2026-12-28, not used).
export const LINKS = { extra: [] };
export const RING = [['dominique', 'dominique3'], ['eliane1', 'eliane4']];
// Lines under test (RULES.moreLinks): Huguette 6 to Dominique 2 ('h6d2'), Huguette 1 to Dominique 3 ('h1d3'), or 'both'.
export const MORE = { h6d2: [['huguette', 'dominique']], h1d3: [['huguette1', 'dominique3']], both: [['huguette', 'dominique'], ['huguette1', 'dominique3']] };
export const CROSS = ['dominique', 'dominique1', 'dominique3'].flatMap(d => ['eliane1', 'eliane', 'eliane4'].map(e => [d, e]));
export const neighbours = id => POINTS.filter(x => x.id !== id && (POINTS.find(p => p.id === id).after.includes(x.id) || x.after.includes(id)
  || LINKS.extra.some(([a, b]) => (a === id && b === x.id) || (b === id && a === x.id)))).map(x => x.id);
// Whether `to` lies behind `from`, nearer the command post: a march that way is a retreat.
export const behind = (from, to) => POINTS.find(p => p.id === to).after.includes(from);
// Steps from each position to the command post along the lines (cut-off positions have no way there).
export const DIST = (() => {
  const out = { claudine: 0 }, queue = ['claudine'];
  while (queue.length) {
    const at = queue.shift();
    for (const n of neighbours(at)) if (!(n in out)) { out[n] = out[at] + 1; queue.push(n); }
  }
  POINTS.forEach(p => { if (!(p.id in out)) out[p.id] = 9; });
  return out;
})();
// No line on the map reaches these: once lost, the French can never retake them.
export const CUT_OFF = ['isabelle', 'isabelle5'];
// Shown on each strongpoint.
export const STORIES = {
  gabrielle: 'The best-built position, on the northern hill, held by Algerian riflemen. Two regiments of Division 308 took it on the night of 14–15 March, and the counter-attack failed.',
  annemarie: 'Held by Tai troops in the north-west. Shaken by the fall of its neighbours, most left their posts, and the French pulled back on 17 March.',
  beatrice: 'Held by the 3/13 Foreign Legion. Division 312 overran it on 13 March, the first night of the siege, and the shock ran through the whole camp.',
  huguette: 'Guarded the western side of the airstrip and was sapped trench by trench. When Huguette 1 fell on 22 April, supply drops became desperately hard.',
  dominique: 'The eastern hills above the river. Two fell on 30 March, but gunners firing over open sights helped stop the rush on headquarters.',
  claudine: 'South-west of headquarters, shielding the command post and its guns. It was among the last ground to give way, on 7 May.',
  eliane: 'The hills east of the river. Éliane 2 was fought over for weeks until a mine blew its summit apart on 6 May. The crater is still there.',
  isabelle: 'Six kilometres south, with its own guns and a reserve airstrip. Cut off from late March, it ran short of water and shells and held until 7 May.',
};
// Numbered positions that made up each strongpoint.
export const POSITIONS = {
  gabrielle: 'one long hill', annemarie: '1–4', beatrice: '1–3', huguette: '1–7',
  dominique: '1–5', claudine: '1–5', eliane: '1–4, 10–12', isabelle: '1–5',
};
