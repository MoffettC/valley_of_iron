
// ---- the fifteen positions: one look each, from what is known of the ground ----
let SITE=null;
const dome=(cx,cz,rx,rz,h,rings=[[.78,1],[.54,2],[.3,4]])=>({cx,cz,rx,rz,h,rings});
const domeD=(D,x,z)=>Math.hypot((x-D.cx)/D.rx,(z-D.cz)/D.rz);
const domeH=(x,z)=>{let best=0;for(const D of SITE.domes){const d=domeD(D,x,z);if(d>=1)continue;const s=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  let h=D.h*.62*s((1-d)/.75);for(const[r]of D.rings)h+=D.h*.38/D.rings.length*s((r-.02-d)/.09);best=Math.max(best,h)}return best};
const F=1;
const SITES={
 gabrielle:{name:'Gabrielle',note:'One long hill in the north, the best-built position. Algerian riflemen, two belts of wire.',style:'hill',flag:[96,50],
  domes:[dome(70,60,330,80,36,[[.82,1],[.6,2],[.34,3]])],
  marks:a=>{a.wire(268,1);a.wire(322,1,5);a.wire(348,0,4);a.bunker(120,48,.7);a.bunker(196,70,.62);a.gun(60,92)}},
 annemarie:{name:'Anne-Marie',note:'A low rise held by the 3rd Tai Battalion: bamboo palisade and stilt huts, lightly dug.',style:'hill',flag:[70,44],
  domes:[dome(80,56,250,90,18,[[.8,1],[.5,3]])],
  marks:a=>{a.hut(52,30,1);a.hut(128,86,.9);a.hut(40,92,.85);a.palisade(236,4,116);a.wire(282,0,4)}},
 beatrice:{name:'Béatrice',note:'Three knolls in a triangle, held by the 3/13 Foreign Legion. Log blockhouses on each.',style:'hill',flag:[52,78],
  domes:[dome(62,88,150,52,34),dome(196,36,120,44,26),dome(20,18,120,44,28)],
  marks:a=>{a.bunker(60,88,.9);a.bunker(184,36,.75);a.bunker(30,20,.62);a.wire(300,1,5);a.wire(332,0,4)}},
 huguette:{name:'Huguette 6',note:'Flat ground at the north end of the airstrip, cut off by trenches. Wire on every side, a wrecked Dakota.',style:'trench',flag:[64,40],
  ground:a=>a.airstrip(-45,900,2,34),
  marks:a=>{a.dakota(286,17);a.wire(196,1);a.wire(306,1,5);for(const[x,z]of[[236,26],[352,14],[420,28],[196,10]])a.crater(x,z,9)}},
 huguette1:{name:'Huguette 1',note:'Beside the airstrip with the drop zone behind: collapsed parachutes and the knocked-out tank Mulhouse.',style:'trench',flag:[70,52],
  ground:a=>a.airstrip(-45,900,2,26),
  marks:a=>{a.tank(232,40);for(const[x,z,c]of[[40,24,0],[96,12,1],[182,20,2],[262,14,0],[340,22,1],[60,64,2]])a.chute(x,z,c);for(const[x,z]of[[48,30],[190,26],[268,20]])a.stores(x,z)}},
 dominique:{name:'Dominique 2',note:'The highest hill on the east bank, bare and steep. 3/3 Algerian Tirailleurs.',style:'hill',flag:[104,72],
  domes:[dome(44,60,286,82,58,[[.8,1],[.56,2],[.3,3]])],
  marks:a=>{a.bunker(56,54,.8);a.gun(108,86);a.wire(284,0,4);a.wire(316,1,5)}},
 dominique1:{name:'Dominique 1',note:'A lower twin of Dominique 2, joined to it by a saddle, overlooking the airstrip.',style:'hill',flag:[110,58],
  domes:[dome(120,66,200,66,38),dome(0,30,150,52,30,[[.6,2]])],
  marks:a=>{a.bunker(128,62,.7);a.wire(316,0,4);for(const[x,z]of[[60,92],[206,40],[250,90]])a.crater(x,z,9)}},
 dominique3:{name:'Dominique 3',note:'Low ground above the Nam Yum river. Legion mortars, and 105 guns firing with barrels levelled.',style:'bunker',flag:[54,46],
  ground:a=>a.river([[-45,30],[90,16],[230,12],[420,26],[620,8],[900,20]],13),
  marks:a=>{a.gun(196,58);a.gun(214,96);a.mortar(96,50);a.mortar(78,92);a.stores(132,84);a.stores(60,66)}},
 eliane1:{name:'Éliane 1',note:'A bare hill fought over for three weeks and changing hands. No cover left, shell holes everywhere.',style:'hill',flag:[80,54],bare:1,
  domes:[dome(84,60,236,70,42,[[.76,1],[.48,2]])],
  marks:a=>{for(let i=0;i<34;i++)a.crater(-10+a.r(i,1)*330,8+a.r(i,2)*104,4+a.r(i,3)*8);for(const[x,z]of[[50,40],[150,80],[96,96],[210,46],[20,70]])a.stump(x,z);a.wire(296,2,3)}},
 eliane:{name:'Éliane 2 (A1)',note:'The Governor’s house ruin and its cellar on top, a knocked-out tank, and the crater from the 6 May mine.',style:'hill',flag:[96,72],
  domes:[dome(84,62,250,82,46,[[.82,1],[.6,2],[.38,4]])],
  marks:a=>{a.ruin(128,42);a.mineCrater(184,84,23);a.tank(244,42);a.wire(302,1,5);a.wire(328,2,3)}},
 eliane4:{name:'Éliane 4',note:'The last ground east of the river, a broad low hill where the paratroop command ran the fight.',style:'hill',flag:[62,60],
  domes:[dome(66,58,270,88,24,[[.8,1],[.5,2]])],
  marks:a=>{a.hq(112,56,.75);a.mast(168,46);a.mortar(150,92);a.stores(40,90);a.stores(190,38);a.wire(276,0,5)}},
 claudine5:{name:'Claudine 5',note:'The west face of the main position, held by the 1/13 Legion throughout: dense flat trenches and blockhouses.',style:'trench',flag:[58,50],
  marks:a=>{a.bunker(62,22,.8);a.bunker(48,80,.9);a.bunker(112,104,.7);a.gun(92,58);a.wire(200,1);a.wire(262,1,5);a.stores(34,48);a.stores(98,32)}},
 claudine:{name:'Claudine 1 (command post)',note:'De Castries’ arched command bunker, the underground hospital, the guns and the last tanks.',style:'bunker',flag:[118,40],
  marks:a=>{a.hq(72,26,1.15);a.hq(58,82,.95);a.cross(216,58);a.gun(196,22);a.gun(214,104);a.tank(182,86,1);a.mast(140,14)}},
 isabelle5:{name:'Isabelle 5',note:'Outer works east of the river, Algerian Tirailleurs and Tai partisans, cut off from late March.',style:'bunker',flag:[96,56],
  ground:a=>a.river([[30,-4],[6,30],[-8,66],[-40,120]],17),
  marks:a=>{a.hut(70,24,.85);a.hut(84,100,.8);a.palisade(212,30,96);a.stores(130,44);a.wire(284,0,4)}},
 isabelle:{name:'Isabelle 1',note:'The isolated southern base: 105mm gun pits, a reserve airstrip and the river. Colonel Lalande’s legionnaires.',style:'bunker',flag:[110,48],
  ground:a=>{a.airstrip(-45,900,2,22);a.river([[-45,44],[60,32],[190,40],[330,30],[520,38],[900,30]],9)},
  marks:a=>{a.gun(184,42);a.gun(204,76);a.gun(172,108);a.gun(92,86);a.stores(130,56);a.stores(70,40);a.hq(98,30,.7);a.wire(262,1,5)}},
};
