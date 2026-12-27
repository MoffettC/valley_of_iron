// id|name|kind|cost|attack|hp|copies|text
// kind: U unit, A action, C face-down decoy unit, T face-down trap action
const TABLE = {
  F: `legion|Foreign Legion|U|2|3|7|2|Takes 1 less damage per hit while this strongpoint has a trench left.
para|Colonial Paratroopers|U|3|4|5|2|First contact: 1 damage to the front Viet Minh unit and saps back 1.
tirail|Algerian Tirailleurs|U|1|2|5|3|Free to play at Isabelle.
chaffee|M24 Chaffee|U|4|5|8|1|First saps here: pushes them back 1. Armour: marches out of a fight cheaply.
mortar|120mm Mortars|U|2|2|4|2|Fire order, once a turn, 1 Ammo (free from Dominique): 1 damage to every Viet Minh unit here or next door.
engineer|Combat Engineers|U|2|1|5|2|Each new turn: +1 Defences here.
bigeard|Bigeard’s Battalion|U|4|4|6|1|French fire here +1. First saps here: pushes them back 1.
dummy|Dummy Tanks|C|1|0|3|1|Face-down. Wastes one enemy shelling or assault here; an assault wasted on it also gives +1 Ammo.
hollow|Hollow Bunker|C|1|0|3|1|Face-down. The next assault here hits nothing.
wire|Wire and Mines|A|1|0|0|3|+3 Defences (maximum 4) and repair 1 trench at one strongpoint.
triage|Triage|A|1|0|0|2|Restore 4 HP to every French unit here (3 once the airstrip is lost), draw 1.
airdrop|Airlift Supply Drop|A|0|0|0|3|+3 Ammo (+1 while Huguette holds, 1 less in monsoon) and heal units here by 2 (no healing once the airstrip is lost).
counterbty|155mm Counter-Battery|A|1|0|0|2|2 damage to the strongest Viet Minh unit here (3 while Isabelle holds; half once their guns reach 5). Any strongpoint.
napalm|Napalm Strike|A|2|0|0|2|2 damage to every Viet Minh unit here (1 at flak 2+) and saps back 1. Grounded by the monsoon. Any strongpoint.
sally|Sally Sortie|A|1|0|0|1|French units here strike now and push saps back 2.
flare|Star Shells|A|1|0|0|1|Reveals hidden units here, stops saps this turn, draw 1.
searchlight|Searchlight Sweep|A|1|0|0|1|Reveals every hidden Viet Minh unit, draw 1.
trap|Trip-Flares|T|1|0|0|1|Face-down. Next Viet Minh unit played here: 3 damage to all of them.
phantom|Phantom Sortie|C|1|0|1|2|Face-down. At the next assault here, the strongest Viet Minh unit hesitates and does not attack.
galard|Geneviève de Galard|A|1|0|0|1|Every French unit here returns to full HP, draw 1.
feign|Feigned Retreat|T|2|0|0|1|Face-down. Next assault: French take nothing, attackers take 3.
volunteers|Volunteer Jumpers|U|0|1|3|2|Costs no Ammo. Untried men who parachuted in to share the siege.
patrol|Night Patrol|A|0|0|0|1|Saps here are pushed back 1.
salvage|Salvage Party|A|1|0|0|1|+2 Defences here, draw 1.
strafe|Fighter-Bomber Strafe|A|1|0|0|3|1 damage to every Viet Minh unit here (none at flak 2+) and saps back 1, draw 1. Grounded by the monsoon. Any strongpoint.
bty105|105mm Battery|U|2|1|6|2|Fire order, once a turn, 1 Ammo (free from Dominique): 2 damage to one Viet Minh unit here or next door. Cannot capture.
moroc|Moroccan Tirailleurs|U|2|3|5|2|Counter-attacks with +1 attack.
bpvn|Vietnamese Paratroopers|U|3|3|5|2|First contact: reveals hidden units here and saps back 1.
b26|B-26 Marauder Raid|A|2|0|0|2|3 damage (1 less at flak 2+, 2 less at 4+), front Viet Minh unit first, saps back 1, and flak −1. Grounded by the monsoon. Any strongpoint.
packet|C-119 Air Drop|A|1|0|0|2|+2 Ammo, draw 1.
quad50|Quad .50s|U|0|1|5|2|When 2 or more infantry assault here: 3 damage to the front attackers first.
spotter|Spotter Planes|A|1|0|0|2|The next enemy shelling here misses. Reveals hidden units here.
flaksup|Flak Suppression|A|1|0|0|2|Fighter-bombers hunt the flak guns: Viet Minh flak −2. Grounded by the monsoon. Any strongpoint.
bayonet|Bayonet Charge|A|1|0|0|2|Needs Legion or Tirailleurs here. Your infantry here strike every Viet Minh unit here now, and take only half the reply.
reserve|Paratroop Reserve|A|1|0|0|2|Needs Paratroopers or Bigeard's next door. Up to 2 of them counter-attack here at once with +2.
tanksortie|Tank Sortie|A|1|0|0|1|Needs an M24 Chaffee here. 2 damage to every Viet Minh unit here and saps back 1. The tank takes 1.
standfast|Legion Stands Fast|A|0|0|0|2|Needs Foreign Legion here. This turn French units here take 1 less damage from each hit.
demolish|Demolition Charges|A|1|0|0|1|Needs Combat Engineers here. Saps back 2 and +1 Defences.`,
  V: `regional|Regional Infantry|U|1|4|5|12|Cheap, massed infantry.
bodoi|Bo Doi Infantry|U|2|5|6|8|+1 attack once saps reach 2.
sapper|Sapper Tunnelers|U|1|2|3|3|Saps here advance 2 steps a turn.
hmg|12.7mm Machine Gun|U|2|2|4|2|Halves French counter-fire here.
howitzer|105mm Howitzer|U|3|2|3|2|Shells for 2 before each assault (+1 once your guns reach 2), Defences first. Guns cannot capture. Contested strongpoints only.
rr|Recoilless Rifle|U|2|3|3|1|Its attack also wrecks 1 extra Defence.
pioneer|Shock Pioneers|U|3|2|3|1|First time it faces Defences: destroys them all.
d308|Division 308 Veterans|U|4|4|5|1|French cannot push saps back here.
dac|Night Commandos|U|2|2|2|1|If it breaks a French trench, the French discard a card.
quak|Bamboo Artillery|C|1|0|2|1|Face-down. Wastes a Counter-Battery or Napalm strike.
straw|Straw Garrison|C|1|0|2|1|Face-down. Wastes a Counter-Battery, Napalm or Sortie.
paper|Paper Battalion|C|1|0|3|1|Face-down decoy at the front. Soaks French fire.
aa|37mm Flak|U|2|1|4|1|While it stands: Viet Minh flak +2.
observers|Forward Observers|U|2|1|2|1|First contact: clears French traps here and does 1 damage to every French unit.
tunnel|False Sapper Tunnel|C|1|1|2|1|Face-down. A French sortie here collapses: 2 damage to every French unit.
column|Dummy Assault Column|C|1|0|2|2|Face-down. Wastes the next French air strike here (Napalm, Strafe or B-26).
shock|Shock Company|U|4|6|4|2|Picked assault troops from Regiment 174.
commissar|Political Commissars|A|1|0|0|2|This turn your units here fight at full attack despite their wounds.
zigzag|Zigzag Trenches|A|1|0|0|2|Saps advance 1 at every open strongpoint where you have infantry.
bangalore|Bangalore Teams|A|1|0|0|2|Saps 2+: wreck 2 trenches here.
barrage|Artillery Barrage|A|0|0|0|3|3 damage, +1 once your guns reach 2: Defences first, then the front unit. Cannot capture. Contested strongpoints only.
katyusha|Katyusha Rockets|A|3|0|0|2|2 damage to every French unit and 2 Defences here. Contested strongpoints only.
nightdig|Night Sapper Dig|A|1|0|0|2|Saps advance 2. Needs a Viet Minh unit here.
wave|Human Wave|A|2|0|0|1|Units here assault immediately, then again at assault time.
porters|Cycle Porters|A|0|0|0|2|+2 supply, draw 1, and your guns +1.
mine|Underground Mine|A|4|0|0|1|Saps 3+: 5 damage to French units, trenches lose 1.
leaflet|Leaflet Drop|A|1|0|0|1|French discard 2 cards and lose 2 Ammo.
gun75|75mm Mountain Gun|U|2|1|3|2|Before each assault: 2 damage to the front French unit, past Defences (+1 once your guns reach 2). Cannot capture. Contested strongpoints only.
vmortar|120mm Mortar Salvo|A|1|0|0|2|1 damage to every French unit here and 1 Defence. Contested strongpoints only.
sniper|Sniper Team|U|2|1|2|2|Before each assault: 1 damage to the weakest French unit here. Cannot capture.
smoke|Smoke Screen|A|1|0|0|3|Assault here this turn: French fire 3 less, +2 damage. Next turn the French can slip out of here without loss.
assembly|Assembly Trenches|A|1|0|0|2|Saps 1+: five Viet Minh units fit here without bunching, and the saps move up 1. Lasts until retaken.
flakpit|Flak Emplacement|A|1|0|0|3|Flak +1 for the rest of the battle. Any strongpoint.
flaktrap|Flak Trap|A|1|0|0|1|Flak +1, and the next French air card played here is shot down and does nothing.
shootdrop|Shoot Down the Drop|A|1|0|0|1|The next French air drop gives them half its Ammo; the rest lands in your lines as supply. Any strongpoint.
fakesap|Dummy Saps|A|0|0|0|2|The French see 2 more sap steps here than are dug. Their sap raids clear the dummies first.
probe|Probing Attack|A|0|0|0|2|Needs your infantry here. Reveals face-down French cards here; 1 damage to the front French unit, and your front unit takes 1.`,
};

export const CARDS = {};
for (const [side, rows] of Object.entries(TABLE)) {
  for (const row of rows.split('\n')) {
    const [id, name, kind, cost, atk, hp, copies, text] = row.split('|');
    CARDS[id] = {
      side, name, text, cost: +cost, atk: +atk, hp: +hp, copies: +copies,
      type: kind === 'U' || kind === 'C' ? 'unit' : 'action',
      hidden: kind === 'C', trap: kind === 'T', sap: id === 'sapper' ? 2 : 1,
    };
  }
}

// Aircraft and artillery reach any strongpoint, whoever holds it and however far behind the line.
export const RANGED = ['counterbty', 'napalm', 'strafe', 'b26', 'flaksup', 'flakpit', 'shootdrop', 'barrage', 'katyusha', 'vmortar', 'howitzer', 'gun75'];
// Viet Minh artillery is laid on for a fight in progress: it needs their infantry and French defenders together.
export const SHELLING = ['barrage', 'katyusha', 'vmortar', 'howitzer', 'gun75'];
export const contested = p => p.F.length > 0 && p.V.some(u => !GUNS.includes(u.id));
export const CONTESTED_ONLY = 'Viet Minh guns fire only on a contested strongpoint: your infantry and French defenders together.';
// Support weapons: they stand back, add nothing to an assault and cannot hold ground.
export const GUNS = ['howitzer', 'quak', 'bty105', 'gun75', 'sniper'];
// A detachment swaps a few generic cards for specialist ones; the deck stays the same size.
export const DETACHMENTS = {
  F: [
    { id: 'gunners', name: 'Gunners', note: '105mm Battery, Quad .50s, Spotter Planes',
      add: { bty105: 2, quad50: 2, spotter: 2 }, drop: { volunteers: 3, patrol: 2, salvage: 1 },
      resupply: { add: { bty105: 1, quad50: 1, spotter: 1 }, drop: { volunteers: 2, patrol: 1 } } },
    { id: 'colonial', name: 'Colonial infantry', note: 'Moroccan Tirailleurs, Vietnamese Paratroopers, more Algerians',
      add: { moroc: 2, bpvn: 2, tirail: 2 }, drop: { dummy: 1, hollow: 1, searchlight: 1, trap: 1, feign: 1, sally: 1 },
      resupply: { add: { moroc: 1, bpvn: 1 }, drop: { volunteers: 2 } } },
    { id: 'air', name: 'Air support', note: 'B-26 Raids, C-119 Air Drops, more Fighter-Bombers',
      add: { b26: 2, packet: 2, strafe: 2 }, drop: { patrol: 2, salvage: 1, triage: 1, flare: 1, sally: 1 },
      resupply: { add: { b26: 1, packet: 1 }, drop: { volunteers: 2 } } },
  ],
  V: [
    { id: 'heavy', name: 'Heavy weapons', note: '75mm Mountain Gun, 120mm Mortar Salvo, Sniper Team',
      add: { gun75: 2, vmortar: 2, sniper: 2 }, drop: { regional: 2, barrage: 1, column: 1, quak: 1, straw: 1 } },
    { id: 'assault', name: 'Assault regiments', note: 'Shock Companies, Political Commissars, more Bo Doi',
      add: { shock: 2, commissar: 2, bodoi: 1 }, drop: { regional: 2, column: 1, leaflet: 1, straw: 1 } },
    { id: 'siege', name: 'Siege engineers', note: 'Zigzag Trenches, Bangalore Teams, more Sapper Tunnelers',
      add: { zigzag: 2, bangalore: 2, sapper: 2 }, drop: { regional: 3, wave: 1, column: 1, porters: 1 } },
  ],
};
// Takes an id, or the place in the list counting from 1.
export const detachment = (side, pick) => DETACHMENTS[side].find((d, i) => d.id === pick || i + 1 === pick || (pick === true && !i));
// Cards that only a detachment brings.
const extras = new Set(['bty105', 'quad50', 'spotter', 'moroc', 'bpvn', 'gun75', 'vmortar', 'sniper', 'shock', 'commissar', 'zigzag', 'bangalore']);
const swap = (list, change) => {
  const out = { ...list };
  Object.entries(change?.add || {}).forEach(([id, n]) => { out[id] = (out[id] || 0) + n; });
  Object.entries(change?.drop || {}).forEach(([id, n]) => { out[id] = Math.max(0, (out[id] || 0) - n); });
  return out;
};
// Aircraft: weakened as Viet Minh flak builds up.
export const AIR = ['airdrop', 'packet', 'napalm', 'strafe', 'b26', 'flaksup', 'spotter'];
// Cards that work only with a certain unit: here, or (Paratroop Reserve) next door.
export const NEEDS = {
  bayonet: ['legion', 'tirail', 'moroc'], tanksortie: ['chaffee'], standfast: ['legion'], demolish: ['engineer'], reserve: ['para', 'bpvn', 'bigeard'],
};
// French strategies. Each card suits one; a second card of the same strategy in one turn earns that strategy's bonus.
export const STRATEGIES = {
  forward: { name: 'Forward defence', icon: '⛨', bonus: '+1 Defences where it is played', cards: 'wire salvage patrol flare trap quad50 airdrop packet engineer tirail volunteers spotter' },
  keep: { name: 'Inner keep', icon: '✚', bonus: 'French units where it is played heal 2', cards: 'triage galard legion mortar bty105 counterbty chaffee standfast demolish' },
  depth: { name: 'Defence in depth', icon: '↩', bonus: 'your next march this turn is free', cards: 'sally para bpvn searchlight moroc reserve' },
  point: { name: 'Point defence', icon: '◎', bonus: 'French fire +1 where it is played, this turn', cards: 'bigeard napalm strafe b26 flaksup tanksortie bayonet' },
};
export const strategyOf = id => Object.keys(STRATEGIES).find(k => STRATEGIES[k].cards.split(' ').includes(id)) || '';
// The end of a deck is drawn first: these arrive early for the French.
export const EARLY = ['legion', 'para', 'tirail', 'chaffee'];
export const DECKS = Object.fromEntries(['F', 'V'].map(side => [side,
  Object.fromEntries(Object.entries(CARDS).filter(([id, c]) => c.side === side && !extras.has(id)).map(([id, c]) => [id, c.copies]))]));
// Flown in once the first stocks of cards are used up.
export const RESUPPLY = { tirail: 2, para: 1, legion: 1, wire: 2, triage: 2, airdrop: 1, counterbty: 1, flare: 1, volunteers: 2, patrol: 2, salvage: 1, strafe: 1 };
export const deckFor = (side, pick) => swap(DECKS[side], detachment(side, pick));
export const resupplyFor = pick => swap(RESUPPLY, detachment('F', pick)?.resupply);
