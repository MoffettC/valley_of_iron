// Every card's second ability: play the card for its printed text, or for this instead.
// id|name|effects (kind:amount, joined by +). The wording is built from the effects, so it cannot drift from the rules.
const TABLE = `legion|Shore the trenches|shore:1+works:1
para|Raid the saps|raid:2
tirail|Work party|shore:1+raid:1
chaffee|Armoured sortie|shot:3
mortar|Stonk|volley:1
engineer|Revet|works:2
bigeard|Counter-raid|raid:2+shot:1
dummy|Decoy lamps|draw:1
hollow|Spare sandbags|works:2
wire|Clear fields of fire|shot:2
triage|Stretcher bearers|march
airdrop|Ration crates|draw:2
counterbty|Harassing fire|volley:1
napalm|Burn off the cover|raid:3
sally|Fighting withdrawal|withdraw
flare|Night watch|works:1
searchlight|Spot the diggers|raid:1
trap|Booby-trap the saps|raid:2
phantom|False orders|draw:1
galard|Night nursing|draw:2
feign|Fall back in order|march
volunteers|Carry ammunition|pool:2
patrol|Listening post|draw:1
salvage|Scrounge shells|pool:3
strafe|Low pass|shot:2
bty105|Fire mission|shot:3
moroc|Night raid|raid:1+shot:1
bpvn|Slip into the saps|raid:2
b26|Bomb the approaches|raid:2+shot:2
packet|Drop reinforcements|draw:2
quad50|Sweep the wire|shot:1
spotter|Correct the guns|shot:2
flaksup|Recon pass|draw:1
bayonet|Trench raid|raid:2+shot:2
reserve|Call up the reserve|callup
tanksortie|Hull-down gun|shot:2+works:1
standfast|Sandbag the line|works:2+shore:1
demolish|Blow the approaches|raid:2+volley:1
regional|Diggers|dig:2
bodoi|Storm the parapet|wreck:2+breach:1
sapper|Gallery charge|wreck:1+dig:1
hmg|Rake the parapet|shot:3
howitzer|Level the earthworks|breach:2+wreck:1
rr|Blast the bunker|breach:2+wreck:1
pioneer|Pole charges|breach:2+wreck:1
d308|Veteran diggers|dig:2
dac|Cut the wire|breach:2+draw:1
quak|Porter detail|pool:3
straw|Scouts|draw:1+dig:1
paper|Noise and lamps|draw:1+dig:1
aa|Cut the air bridge|drain:3
observers|Spot for the guns|shot:2
tunnel|A real tunnel|dig:1
column|Porter column|pool:2
shock|Assault drill|wreck:2+breach:1
commissar|Forward!|march+dig:1
zigzag|Deepen the zigzags|dig:2
bangalore|Breach the wire|breach:2+dig:1
barrage|Shell the trenches|wreck:2+breach:1
katyusha|Flatten the works|breach:3+wreck:1
nightdig|Night march|march+draw:1
wave|Second line|breach:1+wreck:1
porters|Dig for the front|dig:2
mine|Countermine|dig:2
leaflet|Propaganda teams|draw:2
gun75|Direct fire|shot:3
vmortar|Plunging fire|breach:1+shot:2
sniper|Pick off officers|shot:3
smoke|Creep forward|dig:2
assembly|Form up|march+dig:1
flakpit|Haul up shells|pool:2
flaktrap|Camouflage the guns|dig:1
shootdrop|Scavenge the drop|pool:2
fakesap|Dig for real|dig:1
probe|Feel for the wire|breach:1+draw:1`;

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const SAY = {
  raid: n => `Push saps here back ${n}.`,
  works: n => `+${plural(n, 'Defence')} here.`,
  shore: n => `Repair ${n === 1 ? '1 trench' : `${n} trenches`} here.`,
  heal: n => `Your units here recover ${n} HP.`,
  shot: (n, side) => `${n} damage to the front ${side === 'F' ? 'Viet Minh' : 'French'} unit.`,
  volley: (n, side) => `${n} damage to every ${side === 'F' ? 'Viet Minh' : 'French'} unit here.`,
  dig: n => `Saps here advance ${n}.`,
  breach: n => `Wreck ${plural(n, 'Defence')} here.`,
  wreck: n => `Wreck ${n === 1 ? '1 trench' : `${n} trenches`} here.`,
  draw: n => `Draw ${plural(n, 'card')}.`,
  pool: (n, side) => `+${n} ${side === 'F' ? 'Ammo' : 'supply'}.`,
  drain: n => `The French lose ${n} Ammo.`,
  march: (n, side) => `Your units here may march${side === 'V' ? ' forward' : ''}, even if they just arrived or already moved.`,
  withdraw: () => 'This turn your units here may march out free and with no HP loss, even if they just arrived or already moved.',
  callup: () => 'The strongest unit at a Claudine position marches here at once, free.',
};

const F_CARDS = new Set(TABLE.split('\n').slice(0, TABLE.split('\n').findIndex(r => r.startsWith('regional|'))).map(r => r.split('|')[0]));
export const SECONDS = Object.fromEntries(TABLE.split('\n').map(r => r.split('|')).filter(([, name]) => name).map(([id, name, list]) => {
  const effects = list.split('+').map(x => { const [kind, n] = x.split(':'); return { kind, n: +n || 1 }; });
  const side = F_CARDS.has(id) ? 'F' : 'V';
  return [id, { name, effects, text: effects.map(e => SAY[e.kind](e.n, side)).join(' ') }];
}));
