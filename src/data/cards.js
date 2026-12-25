// id|name|kind|cost|attack|hp|copies|text
// kind: U unit, A action, C face-down decoy unit, T face-down trap action
const TABLE = {
  F: `legion|Foreign Legion|U|2|3|7|2|Takes 1 less damage per hit while this strongpoint has a trench left.
para|Colonial Paratroopers|U|3|4|5|2|Arrives: 1 damage to the front Viet Minh unit and pushes saps back 1.
tirail|Algerian Tirailleurs|U|1|2|5|3|Free to play at Isabelle.
chaffee|M24 Chaffee|U|4|5|8|1|Arrives: pushes saps back 1.
mortar|120mm Mortars|U|2|2|4|2|End of your turn: 1 damage to every Viet Minh unit here.
engineer|Combat Engineers|U|2|1|5|2|Each new turn: +1 Defences here.
bigeard|Bigeard’s Battalion|U|4|4|6|1|French fire here +1. Arrives: pushes saps back 2.
dummy|Dummy Tanks|C|1|0|3|1|Face-down. Wastes one enemy barrage or assault here.
hollow|Hollow Bunker|C|1|0|3|1|Face-down. The next assault here hits nothing.
wire|Wire and Mines|A|1|0|0|3|+3 Defences at one strongpoint (maximum 4).
triage|Triage|A|1|0|0|3|Restore 3 HP to every French unit here.
airdrop|Airlift Supply Drop|A|0|0|0|2|+3 Ammo and heal units here by 2.
counterbty|155mm Counter-Battery|A|1|0|0|3|3 damage to the strongest Viet Minh unit here. Any strongpoint.
napalm|Napalm Strike|A|3|0|0|1|2 damage to every Viet Minh unit here and saps back 1. Any strongpoint.
sally|Sally Sortie|A|2|0|0|1|French units here strike now and push saps back 2.
flare|Star Shells|A|1|0|0|1|Reveals hidden units here, stops saps this turn, draw 1.
searchlight|Searchlight Sweep|A|1|0|0|1|Reveals every hidden Viet Minh unit, draw 1.
trap|Trip-Flares|T|1|0|0|1|Face-down. Next Viet Minh unit played here: 3 damage to all of them.
phantom|Phantom Sortie|C|1|0|1|2|Face-down. At the next assault here, the strongest Viet Minh unit hesitates and does not attack.
galard|Geneviève de Galard|A|2|0|0|1|Every French unit here returns to full HP.
feign|Feigned Retreat|T|2|0|0|1|Face-down. Next assault: French take nothing, attackers take 3.
scorched|Scorched Earth|A|1|0|0|1|From turn 5: give up a point with 1 trench or less. +3 Ammo, 3 damage to attackers.
volunteers|Volunteer Jumpers|U|0|1|3|3|Costs no Ammo. Untried men who parachuted in to share the siege.
patrol|Night Patrol|A|0|0|0|2|Saps here are pushed back 1.
salvage|Salvage Party|A|1|0|0|2|+1 Defences here, draw 1.
strafe|Fighter-Bomber Strafe|A|1|0|0|2|1 damage to every Viet Minh unit here. Grounded by the monsoon. Any strongpoint.
bty105|105mm Battery|U|2|1|4|2|End of your turn: 2 damage to the front Viet Minh unit here. Cannot capture.
quad50|Quad .50s|U|2|1|4|2|When 2 or more infantry assault here: 3 damage to the front attackers first.
spotter|Spotter Planes|A|1|0|0|2|The next enemy shelling here misses. Reveals hidden units here.`,
  V: `regional|Regional Infantry|U|1|4|4|10|Cheap, massed infantry.
bodoi|Bo Doi Infantry|U|2|5|6|7|+1 attack once saps reach 2.
sapper|Sapper Tunnelers|U|1|2|3|3|Saps here advance 2 steps a turn.
hmg|12.7mm Machine Gun|U|2|2|4|2|Halves French counter-fire here.
howitzer|105mm Howitzer|U|3|2|3|2|Shells before each assault. Guns cannot capture. Any strongpoint (1 damage behind the line).
rr|Recoilless Rifle|U|2|3|3|1|Its attack also wrecks 1 extra Defence.
pioneer|Shock Pioneers|U|3|2|3|1|Arrives: destroys all Defences here.
d308|Division 308 Veterans|U|4|4|5|1|French cannot push saps back here.
dac|Night Commandos|U|2|2|2|1|If it breaks a French trench, the French discard a card.
quak|Bamboo Artillery|C|1|0|2|1|Face-down. Wastes a Counter-Battery or Napalm strike.
straw|Straw Garrison|C|1|0|2|1|Face-down. Wastes a Counter-Battery, Napalm or Sortie.
paper|Paper Battalion|C|1|0|3|1|Face-down decoy at the front. Soaks French fire.
aa|37mm Flak|U|2|1|4|1|While on the board: Airlift gives 1 less Ammo and Napalm does 1 less damage.
observers|Forward Observers|U|2|1|2|1|Arrives: clears French face-down traps here and does 1 damage to every French unit here.
tunnel|False Sapper Tunnel|C|1|1|2|1|Face-down. A French sortie here collapses: 2 damage to every French unit.
feint|Feint Attack at Dawn|T|1|0|0|1|Face-down. When the French next play a card here, the Viet Minh units slip to another open strongpoint.
barrage|Artillery Barrage|A|2|0|0|3|2 damage: Defences first, then the front unit. Cannot capture. Any strongpoint.
katyusha|Katyusha Rockets|A|3|0|0|2|2 damage to every French unit and 2 Defences here. Any strongpoint.
nightdig|Night Sapper Dig|A|1|0|0|2|Saps advance 2. Needs a Viet Minh unit here.
wave|Human Wave|A|2|0|0|1|Units here assault immediately, then again at assault time.
porters|Cycle Porters|A|0|0|0|2|+2 supply, draw 1.
mine|Underground Mine|A|4|0|0|1|Saps 3+: 5 damage to French units, trenches lose 1.
leaflet|Leaflet Drop|A|2|0|0|1|Wounded units or no Defences here: French discard a card.
gun75|75mm Mountain Gun|U|2|1|3|2|Before each assault: 2 damage to the front French unit, past Defences. Cannot capture. Any strongpoint (1 damage behind the line).
vmortar|120mm Mortar Salvo|A|1|0|0|2|1 damage to every French unit here and 1 Defence. Any strongpoint.
sniper|Sniper Team|U|2|1|2|2|Before each assault: 1 damage to the weakest French unit here. Cannot capture.`,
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
export const RANGED = ['counterbty', 'napalm', 'strafe', 'barrage', 'katyusha', 'vmortar', 'howitzer', 'gun75'];
// Support weapons: they stand back, add nothing to an assault and cannot hold ground.
export const GUNS = ['howitzer', 'quak', 'bty105', 'gun75', 'sniper'];
// A detachment swaps a few generic cards for specialist ones; the deck stays the same size.
export const DETACHMENTS = {
  F: { id: 'gunners', name: 'Gunners', note: '105mm Battery, Quad .50s, Spotter Planes',
    add: { bty105: 2, quad50: 2, spotter: 2 }, drop: { volunteers: 3, triage: 1, patrol: 1, salvage: 1 },
    resupply: { add: { bty105: 1, quad50: 1, spotter: 1 }, drop: { volunteers: 2, patrol: 1 } } },
  V: { id: 'heavy', name: 'Heavy weapons', note: '75mm Mountain Gun, 120mm Mortar Salvo, Sniper Team',
    add: { gun75: 2, vmortar: 2, sniper: 2 }, drop: { regional: 2, barrage: 1, feint: 1, quak: 1, straw: 1 } },
};
const extras = new Set(Object.values(DETACHMENTS).flatMap(d => Object.keys(d.add)));
const swap = (list, change) => {
  const out = { ...list };
  Object.entries(change?.add || {}).forEach(([id, n]) => { out[id] = (out[id] || 0) + n; });
  Object.entries(change?.drop || {}).forEach(([id, n]) => { out[id] -= n; });
  return out;
};
// The end of a deck is drawn first: these arrive early for the French.
export const EARLY = ['legion', 'para', 'tirail', 'chaffee'];
export const DECKS = Object.fromEntries(['F', 'V'].map(side => [side,
  Object.fromEntries(Object.entries(CARDS).filter(([id, c]) => c.side === side && !extras.has(id)).map(([id, c]) => [id, c.copies]))]));
// Flown in once the first stocks of cards are used up.
export const RESUPPLY = { tirail: 2, para: 1, legion: 1, wire: 2, triage: 2, airdrop: 1, counterbty: 1, flare: 1, volunteers: 2, patrol: 2, salvage: 1, strafe: 1 };
export const deckFor = (side, detached) => swap(DECKS[side], detached && DETACHMENTS[side]);
export const resupplyFor = detached => swap(RESUPPLY, detached && DETACHMENTS.F.resupply);
