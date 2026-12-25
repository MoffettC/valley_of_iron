// The kind of each card. Play styles (style.js) are read from these.
const GROUPS = {
  Assault: 'regional bodoi pioneer d308 wave para chaffee tirail bigeard sally scorched volunteers moroc bpvn shock',
  Artillery: 'mortar counterbty napalm strafe searchlight observers howitzer aa rr katyusha barrage bty105 gun75 vmortar b26 bangalore',
  Fortify: 'legion engineer wire airdrop galard triage salvage sapper hmg porters nightdig mine quad50 packet commissar zigzag assembly',
};
export const doctrine = id => Object.keys(GROUPS).find(k => GROUPS[k].split(' ').includes(id)) || 'Deception';
