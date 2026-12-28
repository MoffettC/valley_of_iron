// Each map position. Big strongpoints are split into several positions taken one at a time; `group` is the
// strongpoint a position belongs to (its art, perk and story). The main position of a group keeps the group's id.
// after: the position can be attacked once ANY of these has fallen (empty = outer line).
// line: outer or inner. x, y: rough place on a 900 x 640 map, north at the top (not to scale).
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
export const neighbours = id => POINTS.filter(x => x.id !== id && (POINTS.find(p => p.id === id).after.includes(x.id) || x.after.includes(id))).map(x => x.id);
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
// The three drop zones of the northern outer line: every turn one is held banks the French a victory point.
export const DROP_ZONES = ['gabrielle', 'annemarie', 'beatrice'];
export const RULES = { turns: 14, opening: 1, consolidate: 1, maxDef: 4, sapClose: 2, othersWithClaudine: 2, anyToWin: 7, ammoCap: 12, minAmmo: 1, moveCost: 1, moveEngaged: 1, moveLossF: 1, moveLossV: 1, sapCover: [3, 5], coverFloor: 0, shellContested: 1, frenchHand: 5, digCost: 1, sapOrderCost: 2, dropBase: 2, dropOuter: 0, convoyEvery: 0, dropAirstrip: 0, wireDef: 3, wireTrench: 1, salvageDef: 2, counterCost: 1, counterBonus: 1, counterPrep: 0, secondCost: 1, secondMax: 1, lossDraw: 1, burn: 1, burnF: 1, burnV: 2, burnCardsF: 1, burnRefill: 0, burnLow: 0, dropFloor: 0, shortAt: 4, shortBurn: 1, shortHand: 1, counterReserve: true, freshTurns: 2, engagedStun: false,
  // Pace: damage taken is scaled (French and Viet Minh units), and every sap track is this much longer.
  hurtF: 0.75, hurtV: 1, sapExtra: 1,
  // Victory points, counted when the last turn ends with Claudine still held (see score.js).
  vpOuter: 2, vpInner: 3, vpFrenchUnit: 1, vpHeldTurn: 1, vpVietUnits: 2,
  // French upkeep: units out of contact heal; the Claudine hospital heals more.
  restHeal: 1, hospital: 2, zoneHeal: 1,
  // Draw and choose at the start of each French turn.
  offer: 3, keep: 2,
  // Orders that cost Ammo: gun fire, a feigned withdrawal.
  fireCost: 1, feignCost: 1, feignDamage: 2,
  // A main-effort read pays the winner's order back plus this much (yomi.js reveal).
  readAmmo: 1, readSupply: 2,
  // Viet Minh flak: raised by their cards and 37mm Flak units, up to flakMax; air strikes and drops weaken as it climbs.
  flakFrom: 99, flakMax: 6, flakStep: 1,
  // Viet Minh guns: the artillery track rises every gunsEvery turns from gunsFrom, to 5 (Cycle Porters add 1).
  // 2: shelling +1. 3: guns may shell French positions next to ground they hold. 4: a free Artillery Barrage each turn. 5: Counter-Battery halved.
  gunsFrom: 4, gunsEvery: 3, gunsMax: 5,
  // Viet Minh room at a position, and the general offensive (once a game, announced a turn ahead).
  roomV: 4, offensiveBonus: 1, offensiveFrom: 3,
  // Neighbouring French positions add covering fire, up to this much.
  coverFire: 2 };
// The outer line: holding it keeps the drop zones open.
export const OUTER_LINE = ['gabrielle', 'annemarie', 'beatrice', 'isabelle'];
// Risk and reward orders: chances are out of 1.
// Smoke Screen takes this much off French fire. Assembly Trenches make room for this many Viet Minh units.
export const SMOKE = 3;
export const SMOKE_RUSH = 2;
export const PACKED = 5;
export const GAMBLE = {
  march: { stragglers: 1 / 3, damage: 2 },
  barrage: { cost: 2, F: { good: 0.65, miss: 0.25 }, V: { good: 0.5, miss: 0.3 }, damage: 2 },
  hold: { good: 0.65 },
  drop: { cost: 1, good: 0.6, lost: 0.3, ammo: 2, enemy: 2 },
  night: { cost: 2, surprise: 0.6, bonus: 2, flares: 3 },
  rush: { cost: 2, steps: 2, collapse: 0.35, collapseWet: 0.5, damage: 2 },
};
// No line on the map reaches these: once lost, the French can never retake them.
export const CUT_OFF = ['isabelle', 'isabelle5'];
// Tanks pay less to break away from a fight.
export const ARMOUR = ['chaffee'];
// Minor effects, active only while the French hold the strongpoint.
// Keyed by strongpoint (group): on while the French hold any of its positions.
export const PERKS = {
  gabrielle: 'Northern drop zone: every air drop brings 1 more Ammo.',
  annemarie: 'Western drop zone: you see 1 more card when you draw and choose.',
  beatrice: 'High ground: Viet Minh shelling (Barrage, howitzers, their massed barrage) does 1 less damage here.',
  huguette: 'Airstrip: Airlift gives 1 more Ammo. If all of Huguette falls the wounded cannot be flown out.',
  dominique: 'Guns over open sights: gun fire orders from Dominique positions cost no Ammo.',
  eliane: 'The heights: French at Claudine positions fire back with 1 more.',
  claudine: 'Hospital: French units resting at Claudine positions heal 2 more each turn.',
  isabelle: 'Gun batteries: Counter-Battery does 1 more damage.',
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
  { need: 4, name: 'Dugouts', text: 'French here heal 1 each turn (not in monsoon or once the airstrip is lost)' },
];
// What the Viet Minh sap track gives their assaults. The full track is each strongpoint's own length.
export const SAP_BUFFS = [
  { need: p => RULES.sapClose, name: 'Close saps', text: `French fire −${RULES.sapCover[0]}, assault +1, Bo Doi +1 more, Underground Mine usable` },
  { need: p => p.maxSap, name: 'Saps at the wire', text: `French fire −${RULES.sapCover[1]} in all, assault +2 more` },
];
