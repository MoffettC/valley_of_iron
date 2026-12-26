// after: the point can be attacked once ANY of these has fallen (empty = outer line).
// x, y: position on a 900 x 640 map, north at the top (approximate, not to scale).
export const POINTS = [
  { id: 'gabrielle', name: 'Gabrielle', x: 450, y: 70,  hp: 3, sap: 3, def: 1, km: '≈4 km north', after: [] },
  { id: 'annemarie', name: 'Anne-Marie', x: 180, y: 130, hp: 1, sap: 3, def: 0, km: '≈2 km north-west', after: [] },
  { id: 'beatrice',  name: 'Béatrice',  x: 720, y: 130, hp: 1, sap: 3, def: 1, km: '≈2.5 km north-east', after: [] },
  { id: 'huguette',  name: 'Huguette',  x: 250, y: 290, hp: 2, sap: 4, def: 1, km: '≈1 km west', after: ['annemarie', 'gabrielle'] },
  { id: 'dominique', name: 'Dominique', x: 650, y: 270, hp: 2, sap: 3, def: 1, km: '≈1 km east', after: ['beatrice', 'gabrielle'] },
  { id: 'claudine',  name: 'Claudine',  x: 420, y: 390, hp: 2, sap: 3, def: 0, km: '≈500 m south-west', after: ['huguette', 'dominique', 'eliane'] },
  { id: 'eliane',    name: 'Éliane',    x: 680, y: 410, hp: 4, sap: 5, def: 2, km: '≈1 km south-east', after: ['beatrice', 'dominique'] },
  { id: 'isabelle',  name: 'Isabelle',  x: 440, y: 560, hp: 3, sap: 4, def: 1, km: '≈6 km south', after: [] },
];
export const RULES = { turns: 10, opening: 1, consolidate: 1, maxDef: 4, sapClose: 2, othersWithClaudine: 2, anyToWin: 7, ammoCap: 12, minAmmo: 1, moveCost: 1, moveEngaged: 1, moveLossF: 1, moveLossV: 1, sapCover: [3, 5], coverFloor: 0, shellContested: 1, frenchHand: 5, digCost: 1, sapOrderCost: 2, dropBase: 1, wireDef: 3, wireTrench: 1, salvageDef: 2, counterCost: 1, counterBonus: 1, counterPrep: 0, secondCost: 1, secondMax: 1, lossDraw: 1, burn: 1, burnF: 1, burnV: 2, burnCardsF: 1, burnRefill: 0, burnLow: 12, dropFloor: 0, shortAt: 4, shortBurn: 1, shortHand: 1, counterReserve: true, freshTurns: 2, engagedStun: false };
// The outer line: holding it keeps the drop zones open.
export const OUTER_LINE = ['gabrielle', 'annemarie', 'beatrice', 'isabelle'];
// Risk and reward orders: chances are out of 1.
// Smoke Screen takes this much off French fire. Assembly Trenches make room for this many Viet Minh units.
export const SMOKE = 3;
export const SMOKE_RUSH = 2;
export const PACKED = 4;
export const GAMBLE = {
  march: { stragglers: 1 / 3, damage: 2 },
  barrage: { cost: 2, F: { good: 0.65, miss: 0.25 }, V: { good: 0.5, miss: 0.3 }, damage: 2 },
  hold: { good: 0.65 },
  drop: { cost: 1, good: 0.5, lost: 0.25, ammo: 4, enemy: 3 },
  night: { cost: 2, surprise: 0.6, bonus: 2, flares: 3 },
  rush: { cost: 2, steps: 2, collapse: 0.35, collapseWet: 0.5, damage: 2 },
};
// No line on the map reaches these: once lost, the French can never retake them.
export const CUT_OFF = ['isabelle'];
// Tanks pay less to break away from a fight.
export const ARMOUR = ['chaffee'];
// Minor effects, active only while the French hold the strongpoint.
export const PERKS = {
  huguette: 'Airstrip: Airlift gives 1 more Ammo. If it falls the wounded cannot be flown out.',
  beatrice: 'High ground: Viet Minh shelling does 1 damage instead of 2.',
  isabelle: 'Gun batteries: Counter-Battery does 1 more damage.',
  eliane: 'The heights: French at Claudine fire back with 1 more attack.',
};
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
// What standing French trenches give the units in them.
export const TRENCH_BUFFS = [
  { need: 2, name: 'Cover', text: 'assaults on your units do 1 less damage' },
  { need: 3, name: 'Fire steps', text: 'French fire back with 1 more' },
  { need: 4, name: 'Dugouts', text: 'French here heal 1 each turn' },
];
// What the Viet Minh sap track gives their assaults. The full track is each strongpoint's own length.
export const SAP_BUFFS = [
  { need: p => RULES.sapClose, name: 'Close saps', text: `French fire −${RULES.sapCover[0]}, assault +1, Bo Doi +1 more, Underground Mine usable` },
  { need: p => p.maxSap, name: 'Saps at the wire', text: `French fire −${RULES.sapCover[1]} in all, assault +2 more` },
];
