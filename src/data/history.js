// History shown in the game (owner, 2026-12-29 17:25: no duplicate stories, historical units, history on the cards).
// None of this changes a rule.

// One story per position (positions of one strongpoint used to share their strongpoint's story).
export const POINT_STORIES = {
  gabrielle: 'The northern hill, the best-built position in the camp, held by the 5th Battalion of the 7th Algerian Tirailleurs. Division 308 took it on the night of 14–15 March; a counter-attack with tanks and Vietnamese paratroopers at dawn did not get through.',
  annemarie: 'Held by the 3rd Tai Battalion, far from home and watching Gabrielle and Béatrice burn. On 17 March most of the Tai slipped away, and Anne-Marie was given up without a fight.',
  beatrice: 'Three knolls held by the 3/13 Foreign Legion Demi-Brigade. On 13 March, the first night, Division 312 overran it in hours; the battalion commander and then the sector commander were killed by shellfire.',
  huguette: 'Huguette 6, at the northern end of the airstrip, was cut off by Viet Minh trenches across the runway. Water and ammunition went in by night convoys at heavy cost, until the garrison broke out on 18 April.',
  huguette1: 'Beside the airstrip, with the drop zone at its back. It fell on the night of 22–23 April; the next day the 2nd Foreign Parachutists counter-attacked across open ground and were cut down.',
  dominique: 'Dominique 2, the highest hill on the east bank, held by the 3/3 Algerian Tirailleurs. It fell on the first night of the second offensive, 30 March, and the guns on it looked down into the whole camp.',
  dominique1: 'Lost on 30 March with its neighbour. From Dominique the Viet Minh could watch the airstrip, the hospital and the command post.',
  dominique3: 'Above the river. On the night of 30 March, Lieutenant Brunbrouck’s African gunners nearby lowered their 105s and fired point-blank with fuses at zero, and the rush on the river line broke.',
  eliane1: 'Held by the 1/4 Moroccan Tirailleurs. Lost on 30 March, retaken by Bigeard’s paratroopers on 10 April, then fought over for three weeks until it fell for good on 1 May.',
  eliane: 'Éliane 2, which the French called Mont Mulet and the Viet Minh called A1. Fought over from 30 March to the end; Viet Minh sappers tunnelled under it, and on 6 May a mine blew the summit apart. The crater is still there.',
  eliane4: 'The last ground east of the river, where Bigeard and Langlais ran the paratroopers’ fight in the final weeks. It held until the morning of 7 May.',
  claudine5: 'The west face of the main position, held by the 1st Battalion of the 13th Demi-Brigade from the first night to the last.',
  claudine: 'Colonel de Castries’ command post, promoted to general during the siege. Close by were the underground hospital, the guns and the last tanks. In the late afternoon of 7 May the camp stopped firing.',
  isabelle5: 'Isabelle’s outer works east of the river, held by Algerian Tirailleurs and Tai partisans. Cut off from late March, short of water and shells, still firing its guns in support of the main camp.',
  isabelle: 'Six kilometres south, under Colonel Lalande with the 3/3 Foreign Infantry and a battalion of 105mm guns. It tried to break out on the night of 7–8 May; very few men got away.',
};

// The first units on each position (engine GARRISON order).
export const GARRISON_NAMES = {
  gabrielle: ['5/7 Algerian Tirailleurs, 1st & 2nd companies', '5/7 Algerian Tirailleurs, 3rd & 4th companies'],
  annemarie: ['3rd Tai Battalion (BT 3)'],
  beatrice: ['3/13 Foreign Legion Demi-Brigade', 'Tai auxiliary company, Béatrice'],
  huguette: ['2nd Tai Battalion (BT 2)'],
  huguette1: ['1/2 Foreign Infantry (1/2 REI)'],
  dominique: ['3/3 Algerian Tirailleurs'],
  dominique1: ['3/3 Algerian Tirailleurs, 2nd half'],
  dominique3: ['1st Foreign Legion Mortar Company'],
  eliane1: ['1/4 Moroccan Tirailleurs'],
  eliane: ['8th Assault Parachutists (8 BPC)'],
  eliane4: ['1/4 Moroccan Tirailleurs, reserve companies'],
  claudine5: ['1/13 Foreign Legion Demi-Brigade'],
  claudine: ['1st Foreign Parachutists (1 BEP)', '3rd Squadron, 1st Chasseurs (3/1 RCC)'],
  isabelle5: ['2/1 Algerian Tirailleurs', 'Tai partisans, Isabelle'],
  isabelle: ['3/3 Foreign Infantry (3/3 REI)'],
};

// Units that arrive later, in order. When a list runs out, the names come round again as a relief draft.
export const ROSTER = {
  legion: ['Legion volunteers, first jump', 'Legion volunteers, second jump', '1/2 Foreign Infantry, re-formed', 'Legion volunteers, last drop'],
  para: ['6th Colonial Parachutists (6 BPC)', '5th Vietnamese Parachutists (5 BPVN)', '2nd Foreign Parachutists (2 BEP)', '2/1 Chasseurs Parachutistes', '1st Colonial Parachutists (1 BPC)'],
  colonial: ['Moroccan Tirailleurs, relief draft', 'Algerian Tirailleurs, relief draft', '2nd Tai Battalion, re-formed', 'Tai auxiliary company'],
  chaffee: ['3/1 RCC, a rebuilt tank'],
  thai: ['Tai partisans of the GCMA', 'Tai partisans from the hills', 'Tai auxiliaries, Wieme’s men'],
  regional: ['353rd Bn, 9th Rgt', '375th Bn, 9th Rgt', '400th Bn, 9th Rgt', '265th Bn, 57th Rgt', '346th Bn, 57th Rgt',
    '418th Bn, 57th Rgt', '888th Bn, 176th Rgt', '910th Bn, 176th Rgt', '999th Bn, 176th Rgt', '251st Bn, 174th Rgt',
    '255th Bn, 174th Rgt', '439th Bn, 98th Rgt'],
  main: ['11th Bn, 141st Rgt', '16th Bn, 141st Rgt', '428th Bn, 141st Rgt', '115th Bn, 165th Rgt', '542nd Bn, 165th Rgt',
    '564th Bn, 165th Rgt', '130th Bn, 209th Rgt', '80th Bn, 36th Rgt', '322nd Bn, 88th Rgt', '18th Bn, 102nd Rgt'],
  sapper: ['84th Bn, 36th Rgt, sappers', '89th Bn, 36th Rgt, sappers', '166th Bn, 209th Rgt, sappers', '151st Engineer Rgt'],
  heavy: ['Heavy weapons, 351st Division', 'Recoilless rifles, 237th Rgt', '29th Bn, 88th Rgt, machine guns', 'Heavy mortars, 675th Rgt'],
};
export function formation(type, n) {
  const list = ROSTER[type];
  if (!list?.length) return '';
  const round = Math.floor(n / list.length);
  return list[n % list.length] + (round ? ` (relief draft ${round + 1})` : '');
}

// A line of history on every card (shown on the card and its hover card).
export const CARD_LINES = {
  legion: 'The Legion held Béatrice, Claudine, Huguette and Isabelle. Hundreds of legionnaires who had never jumped volunteered to parachute in.',
  paradrop: 'Six parachute battalions dropped into the valley, several after the siege began, knowing how few would be flown out.',
  colonial: 'Algerian, Moroccan and West African soldiers made up much of the garrison; many had fought in Italy and France ten years before.',
  chaffee: 'Ten M24 tanks were flown in as parts and rebuilt beside the airstrip. They fought as mobile pillboxes to the end.',
  thai: 'The Tai of the north-west hills fought on both sides. Some stayed to the end; many slipped away after the first nights.',
  napalm: 'French Navy and Air Force fighter-bombers dropped napalm on the trenches when the monsoon cloud allowed.',
  b26: 'B-26 Invaders flew from Hanoi and Haiphong; the flak around the valley grew thicker with every week.',
  guns105: 'The camp had two dozen 105mm guns in open pits, in full view of the hills where the Viet Minh had hidden theirs.',
  counterbty: 'Colonel Piroth had promised to silence the Viet Minh guns. When he could not, he took his own life on 15 March.',
  bearcat: 'F8F Bearcats strafed the trenches at low level, trying to buy a few hours for the men in them.',
  hold: 'Orders from the command post were to hold every position to the last; by April each one cost a battalion to keep.',
  wire: 'The plans called for far more barbed wire than ever arrived. Coils strung in the dry season rusted in the rain.',
  mines: 'Minefields were sown in front of the strongpoints and mapped in haste. Shellfire churned up the markers.',
  decoy: 'Empty dugouts were lit and manned by a handful of men to draw fire and fix the enemy in place.',
  feign: 'On the hills the paratroopers learned to give a trench, let the assault crowd in, then take it back with grenades.',
  oncall: 'Fighter-bombers waited on call over the valley, if the weather let them down through the cloud.',
  dugouts: 'The Viet Minh shells smashed bunkers roofed with logs and earth; the deeper dugouts were the ones that held.',
  bigeard: 'Major Marcel Bigeard, call sign “Bruno”, jumped back in on 16 March and led the counter-attacks that retook Éliane 1.',
  plan: 'On 28 March paratroopers and tanks struck west and wrecked the flak guns there, the garrison’s best day of the siege.',
  airlift: 'Once the airstrip fell under the guns, everything came by parachute, and much of it drifted to the Viet Minh.',
  medevac: 'Geneviève de Galard, the flight nurse stranded when her aircraft was wrecked, nursed in the underground hospital to the end.',
  nightdrop: 'C-119 Flying Boxcars, some flown by American civilian pilots, dropped supplies through the flak at night.',
  flight: 'Reinforcements came in by parachute almost every night, a company at a time.',
  forcepace: 'In January Giap called off a fast attack and chose “steady attack, steady advance”, which took two months to prepare.',
  regional: 'Regional troops guarded the roads, carried supplies and filled the gaps in the assault battalions.',
  main: 'Four divisions — 304, 308, 312 and 316 — and the heavy Division 351 ringed the valley.',
  sapper: 'Sappers dug about 100 km of trenches around the camp, closing in a few metres each night.',
  heavy: 'Machine guns and recoilless rifles were carried up the ridges in pieces and set to cover the drop zones.',
  levy: 'Behind the army came more than 200,000 porters and labourers, and fresh recruits to refill the battalions.',
  barrage: 'On 13 March the guns in the hills opened fire together. Dug into the slopes, the French counter-battery fire could not find them.',
  katyusha: 'Six-barrelled rocket launchers arrived late in the siege; their howl was new to the garrison.',
  mountain: '75mm mountain guns were taken apart and carried up the slopes, then fired from the mouths of tunnels.',
  flak: 'The 37mm flak guns, brought in from China, made every drop and every air strike more costly than the French had believed possible.',
  hidden: 'Guns were hidden in tunnels on the forward slopes and rolled out only to fire, with dummy positions to draw the replies.',
  commissar: 'Political officers held meetings in the trenches, heard complaints and read out letters before each assault.',
  zigzag: 'Trenches zig-zagged so a single shell could not run down their length; they reached the wire before the assaults.',
  dummy: 'Dummy guns and positions drew French shells and aircraft away from the real ones.',
  wavedoc: 'Assault waves went in behind the barrage, with bugles and whistles, often straight across open ground.',
  nightinf: 'Most assaults came at night: sappers cut the wire and blew the bunkers before the infantry went in.',
  porters: 'Bicycles carried up to 300 kg of rice or shells each, pushed along jungle tracks the French thought impassable.',
  column: 'Reinforcement columns marched for weeks from the Delta, moving by night under the trees.',
  shootdown: 'Over half of some drops fell outside the shrinking perimeter, straight into Viet Minh hands.',
  dumps: 'Supply dumps were hidden in the forest along the roads, so the guns never ran dry.',
};
