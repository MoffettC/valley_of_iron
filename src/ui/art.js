// Unit and card illustrations: silhouettes built from simple shapes (viewBox 64x40).
import { CARDS } from '../data/cards.js';

const P=d=>`<path d="${d}"/>`,Ln=(d,w=2,x='')=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" ${x}/>`,O1=(x,y,n)=>`<circle cx="${x}" cy="${y}" r="${n}"/>`;
const HAT={h:'M-5 11a5 5 0 0110 0z',p:'M-8 11q2-1 3-3q5-6 10 0q1 2 3 3z',b:'M-5 10q0-6 8-4q3 2 1 4z',k:'M-4 11V5h8v4l3 2z',f:'M-3 11l1-6h4l1 6z'};
const man=(x,hat,y=0)=>`<g transform="translate(${x} ${y})">${O1(0,13,3.5)}${P(HAT[hat])}${P('M-5 17h10l1 12h-3l1 10h-3l-1-8-1 8h-3l1-10h-3z')}${Ln('M-7 28L10 15',1.6)}</g>`;
const tank=x=>P('M8 27h46l-5 7H14zM20 18h20l4 9H18z')+Ln('M40 21h22',3)+[18,28,38,47].map(n=>O1(n,34,4)).join('')+(x||'');
const gun=P('M24 22h6v12h-6z')+Ln('M26 27L60 10',4)+Ln('M26 30L6 37',3)+O1(27,32,6);
const spade=x=>Ln(`M${x} 14l8 22`,2)+P(`M${x+5} 33l7-3 2 8-5 1z`);
const dash=b=>`<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2">${b}</g>`;
const ART={leg:()=>man(24,'k')+man(42,'k'),para:()=>P('M10 14a22 12 0 0144 0q-6-4-11 0q-6-4-11 0q-6-4-11 0q-5-4-11 0z')+Ln('M10 14l22 14 22-14M21 14l11 14 11-14',.8)+`<g transform="translate(16 15) scale(.65)">${man(25,'h')}</g>`,
tank:()=>tank(),mor:()=>man(16,'h')+Ln('M36 36L52 10',5)+Ln('M47 19l8 18M47 19l-4 18',1.5),alg:()=>man(24,'f')+man(42,'f'),eng:()=>man(24,'h')+spade(40),
big:()=>man(14,'b',2)+man(50,'b',2)+man(32,'b'),dummy:()=>dash(tank()),hollow:()=>P('M8 37V24q24-20 48 0v13H42v-8H22v8z')+Ln('M22 33h20',1,'stroke-dasharray="2 2"'),
phan:()=>`<g opacity=".45">${man(20,'h')}${man(34,'h')}${man(48,'h')}</g>`,
sap:()=>man(18,'p')+spade(28)+P('M38 38q0-18 11-18t11 18h-6q0-10-5-10t-5 10z'),bodoi:()=>man(22,'p')+man(42,'p'),
hmg:()=>man(14,'p')+Ln('M28 24h30',4)+Ln('M38 25l-8 13M38 25l8 13',2)+P('M30 20h10v7H30z'),how:()=>gun+man(10,'p'),
aa:()=>Ln('M28 30L50 6M36 32L58 8',3)+P('M20 30h24l6 8H14z'),rr:()=>man(12,'p')+Ln('M22 22l38-4',6)+Ln('M38 23l-7 15M38 23l9 15'),
pio:()=>man(22,'p')+P('M36 26h16v12H36z')+Ln('M44 26q2-10 12-12',1.5)+O1(57,13,3),d308:()=>man(14,'p',2)+man(32,'p',2)+Ln('M46 4v34',1.5)+P('M46 4h16l-4 5 4 5H46z'),
dac:()=>P('M50 5a8 8 0 100 14a10 10 0 010-14z')+P('M10 36l10-13 14-3 10 6-8 3 6 9h-6l-7-7-8 7z')+O1(38,18,4),
quak:()=>dash(gun)+Ln('M4 38V10M9 38V16',2.5),ftun:()=>P('M8 38q2-28 24-28t24 28H44q0-18-12-18T20 38z')+Ln('M27 26l10 10M37 26L27 36'),
obs:()=>man(24,'p')+O1(33,14,3)+O1(40,14,3)+Ln('M44 30l14-16',1,'stroke-dasharray="2 2"'),paper:()=>dash(man(18,'p')+man(32,'p')+man(46,'p')),
straw:()=>[18,34,50].map(x=>Ln(`M${x} 38V16M${x-8} 21h16M${x-5} 38l5-8 5 8`)+O1(x,12,4)).join('')};
const burst=(x,y,n)=>`<g transform="translate(${x} ${y}) scale(${n})">${P('M0-12L3-4l9-5-5 9 7 5-10 0 1 9-5-7-6 7 1-9-9 0 7-5-5-9 9 5z')}</g>`;
const plane=P('M8 12h38q10 1 10 4t-10 4H30L18 30h-6l6-10h-8l-4-8h4l4 5h10L18 6h6l12 11z');
Object.assign(ART,{reg:()=>man(32,'p'),vol:()=>man(32,'b'),air:()=>`<g transform="scale(.6) translate(4 0)">${plane}</g>`+P('M36 20a10 7 0 0120 0z')+Ln('M36 20l8 11M56 20l-8 11',.8)+P('M41 30h10v8H41z'),
sand:()=>[8,22,36,50].map(x=>P(`M${x} 30q6-5 13 0v7H${x}z`)).join('')+[15,29,43].map(x=>P(`M${x} 22q6-5 13 0v7H${x}z`)).join('')+Ln('M6 16q7-10 13 0t13 0 13 0 13 0',1),
cb:()=>gun+Ln('M8 20Q24-6 46 14',1,'stroke-dasharray="3 2"')+burst(52,26,.6),nap:()=>`<g transform="scale(.55) translate(2 0)">${plane}</g>`+P('M26 38q-2-12 7-18q0 7 5 8q0-12 9-16q-2 9 5 14t0 12z'),
sally:()=>man(18,'h')+man(34,'h')+Ln('M44 20h16m-6-6l6 6-6 6',3),flare:()=>Ln('M14 38Q18 14 34 10',1.5,'stroke-dasharray="2 2"')+burst(38,11,.8)+P('M10 34h8v5h-8z'),
gal:()=>P('M27 6h10v9h9v10h-9v9H27v-9h-9V15h9z'),mine:()=>Ln('M4 30h56M12 24l8 12M20 24l-8 12M44 24l8 12M52 24l-8 12',1.5)+burst(32,22,1),
scor:()=>P('M8 38V26l10-8 10 8v12z')+P('M34 38q-4-14 8-24q0 9 6 11q1-8 7-10q-3 10 3 15t-2 8z'),
feign:()=>man(32,'h')+Ln('M18 22H6m5-5l-5 5 5 5',2)+Ln('M42 8l18 28M60 8L42 36',1.5,'stroke-dasharray="3 2"'),
light:()=>P('M10 30l10-8 6 8-4 8H10z')+P('M22 22L62 2v26z'),
por:()=>man(12,'p')+O1(30,32,6)+O1(52,32,6)+Ln('M30 32l8-12h10l4 12M38 20l4 12M48 20v-6h5',2)+P('M34 10h14v9H34z'),
dig:()=>spade(14)+spade(30)+Ln('M4 30l10 8 10-8 10 8 10-8 10 8 8-6',2),
wave:()=>man(8,'p',4)+man(56,'p',4)+man(20,'p',1)+man(44,'p',1)+man(32,'p',-2),
kat:()=>P('M6 28h30v7H6zM36 24h12l6 8v3H36z')+O1(16,35,4)+O1(44,35,4)+Ln('M8 26L32 8M16 28L40 10M28 8L50 2M36 14L60 8',2),
und:()=>Ln('M2 20h60',2)+P('M26 19V9h14v10z')+Ln('M4 36h24',3,'stroke-dasharray="4 2"')+burst(34,29,.8),
prop:()=>[[8,8,-15],[28,4,10],[46,12,-8],[18,24,12],[38,26,-12]].map(([x,y,a])=>Ln(`M${x} ${y}h12v11H${x}zM${x+2} ${y+4}h8M${x+2} ${y+7}h8`,1,`transform="rotate(${a} ${x+6} ${y+5})"`)).join(''),
feint:()=>P('M44 4a9 9 0 100 0.1z')+dash(man(12,'p')+man(26,'p'))+Ln('M38 30h20m-6-6l6 6-6 6',2)});
export const ICON={fall:'M5 21V3h13l-3 4 3 4H7v10z',dead:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',fight:'M3 3l7 2 11 14-2 2L5 10zM21 3l-7 2-3 4 3 3 5-4zM3 19l5-6 3 3-6 5z',dig:'M14 2l8 8-3 1-3-3-6 6 3 3-4 5-7-7 5-4 3 3 6-6-3-3z',trap:'M12 2l10 19H2zM11 9v6h2V9zm0 8v2h2v-2z',hid:'M12 2a10 10 0 100 20 10 10 0 000-20zm1 17h-2v-2h2zm-2-4c0-4 3-3 3-6 0-3-4-2-4 0H8c0-6 8-5 8 0 0 3-3 3-3 6z',hurt:'M12 2l2 7 8-3-5 6 5 6-8-2-2 7-2-7-8 2 5-6-5-6 8 3z',card:'M5 3h14v18H5zM8 7v2h8V7zm0 4v2h8v-2z',info:'M12 3l9 9-9 9-9-9z'};

// card id -> drawing, where the names differ
const ALIAS = { legion: 'leg', tirail: 'alg', chaffee: 'tank', mortar: 'mor', engineer: 'eng', bigeard: 'big', wire: 'sand',
  triage: 'gal', airdrop: 'air', counterbty: 'cb', napalm: 'nap', searchlight: 'light', trap: 'mine', scorched: 'scor',
  regional: 'reg', sapper: 'sap', howitzer: 'how', pioneer: 'pio', barrage: 'cb', katyusha: 'kat', nightdig: 'dig',
  porters: 'por', mine: 'und', leaflet: 'prop' };

// Painted pictures in src/art. Everything else uses the silhouettes above.
const PAINTED = ['legion', 'para', 'tirail', 'chaffee', 'mortar', 'engineer',
  'bodoi', 'regional', 'sapper', 'hmg', 'howitzer'];
// New cards borrow an older silhouette.
Object.assign(ALIAS, { volunteers: 'vol', patrol: 'sally', salvage: 'sand', strafe: 'nap', phantom: 'phan', galard: 'gal', tunnel: 'ftun', observers: 'obs' });

// Pass id = null for a face-down card.
export function pic(id, side) {
  if (PAINTED.includes(id)) return `<img class="art" src="src/art/${id}.jpg" alt="${CARDS[id].name}">`;
  const draw = id && ART[ALIAS[id] || id];
  const body = draw ? draw() : '<text x="32" y="30" text-anchor="middle" font-size="28">?</text>';
  return `<svg class="art" viewBox="0 0 64 40" role="img" aria-label="${id ? CARDS[id].name : 'Unknown'}" `
    + `style="color:${side === 'F' ? '#27425f' : '#6e2a1b'}" fill="currentColor"><path d="M0 34q16-6 32-2t32-3v11H0z" opacity=".25"/>${body}</svg>`;
}

// The picture with its numbers gathered in one corner, so the drawing stays clear.
export function badged(id, side, stats, cost) {
  const c = id && CARDS[id];
  const kind = !c ? ['?', 'Unknown'] : c.hidden || c.trap ? ['◈', 'Face-down'] : c.type === 'unit' ? ['♟', 'Unit'] : ['★', 'Action'];
  const badge = (cls, text, label) => `<em class="ic ${cls}" title="${label}">${text}</em>`;
  return `<div class="pic">${pic(id, side)}<span class="corner">`
    + (cost === undefined ? '' : badge(`cost ${side}`, cost, 'Cost'))
    + (stats ? badge('atk', `⚔${stats.atk}`, 'Attack') + badge('hp', `♥${stats.hp}`, 'Hit points') : '')
    + badge('kind', kind[0], kind[1]) + '</span></div>';
}
