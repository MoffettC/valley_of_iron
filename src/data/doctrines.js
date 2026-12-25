// Card counters: each type beats the next one. Assault > Deception > Artillery > Fortify > Assault.
const GROUPS = {
  Assault: 'regional bodoi pioneer d308 wave para chaffee tirail bigeard sally scorched volunteers moroc bpvn shock',
  Artillery: 'mortar counterbty napalm strafe searchlight observers howitzer aa rr katyusha barrage bty105 gun75 vmortar b26 bangalore',
  Fortify: 'legion engineer wire airdrop galard triage salvage sapper hmg porters nightdig mine quad50 packet commissar zigzag assembly',
};
export const BEATS = { Assault: 'Deception', Deception: 'Artillery', Artillery: 'Fortify', Fortify: 'Assault' };
export const doctrine = id => Object.keys(GROUPS).find(k => GROUPS[k].split(' ').includes(id)) || 'Deception';

export const COUNTERS = {
  Assault: ['Overrun', 'reveals face-down units at that strongpoint'],
  Deception: ['Misdirection', 'the front enemy unit is pinned for this turn'],
  Artillery: ['Ranging shot', 'cracks 1 Defence, or 1 damage to the front enemy unit'],
  Fortify: ['Hold the line', '+1 Defences for the French, +1 HP to the front Viet Minh unit'],
};
