// Explains who a unit fights and what is changing its numbers right now.
import { CARDS, GUNS } from '../data/cards.js';
import { RULES, ARMOUR, PERKS, TRENCH_BUFFS, groupOf } from '../data/strongpoints.js';
import { holds } from './state.js';
import { canTake, strike } from './combat.js';

const names = units => units.map(u => (u.hidden ? 'unknown card' : CARDS[u.id].name)).join(', ') || 'nobody';

// Effects from elsewhere that change what a card or unit does.
export function conditions(state, id) {
  const lines = [];
  if (id === 'airdrop' && holds(state, 'huguette')) lines.push('Huguette held: Airlift gives 1 more Ammo.');
  if (['barrage', 'howitzer'].includes(id) && holds(state, 'beatrice')) lines.push('Béatrice held: shelling does 1 damage instead of 2.');
  if (id === 'counterbty' && holds(state, 'isabelle')) lines.push('Isabelle held: Counter-Battery does 4 damage.');
  const flak = state.points.some(p => p.V.some(u => u.id === 'aa' && !u.hidden));
  if (id === 'airdrop' && state.weather === 'Monsoon') lines.push('Monsoon: Airlift gives 1 less Ammo.');
  if (id === 'airdrop' && flak) lines.push('37mm Flak on the board: Airlift gives 1 less Ammo.');
  if ((id === 'airdrop' || id === 'triage') && !holds(state, 'huguette')) lines.push('The airstrip is lost: the wounded cannot be flown out.');
  if (id === 'napalm' && state.weather === 'Monsoon') lines.push('Monsoon: Napalm cannot be played.');
  if (id === 'strafe' && state.weather === 'Monsoon') lines.push('Monsoon: the fighter-bombers cannot fly.');
  if (id === 'napalm' && flak) lines.push('37mm Flak on the board: Napalm does 1 damage instead of 2.');
  if (id === 'b26' && state.weather === 'Monsoon') lines.push('Monsoon: the bombers cannot fly.');
  if (id === 'b26' && flak) lines.push('37mm Flak on the board: the B-26 raid does 2 damage instead of 3.');
  if (id === 'packet' && flak) lines.push('37mm Flak on the board: the drop brings 1 less Ammo.');
  if (id === 'nightdig' && state.weather === 'Fog') lines.push('Fog: saps advance 3 instead of 2.');
  return lines;
}

export function matchupText(point, unit, state) {
  const perk = point.owner === 'F' && PERKS[groupOf(point.id)] ? `\n${PERKS[groupOf(point.id)]}` : '';
  const french = CARDS[unit.id].side === 'F';
  const enemies = french ? point.V : point.F;
  const front = (french ? point.V : point.F)[0];
  const lines = [''];
  if (unit.pending) lines.push('Ability ready: waiting for first contact.');
  if (unit.stun) lines.push('Pinned: does not fight in the turn it was pinned.');

  if (french) {
    const held = point.owner === 'F';
    lines.push(held ? `FIGHTS BACK against: ${names(enemies)}` : `COUNTER-ATTACKS: ${names(enemies)}`);
    if (held) lines.push('All French attack here is added together and hits the Viet Minh front unit first, spilling over.');
    lines.push(`Attacked by: ${names(point.V.filter(u => u.atk > 0))}`);
    if (!held && !GUNS.includes(unit.id) && strike(unit) < unit.atk) lines.push(`Wounded: counter-attacks with ${strike(unit)} instead of ${unit.atk}.`);
    if (ARMOUR.includes(unit.id)) lines.push('Armour: leaves a fight for 1 Ammo and 1 HP, and can still fight.');
    if (point.F[0] === unit) lines.push('Front unit: takes damage first.');
    if (unit.id === 'legion' && point.hp > 0) lines.push('Modifier: takes 1 less damage per hit (a trench is still standing).');
    if (unit.id === 'bigeard') lines.push('Modifier: French fire here does 1 more.');
    if (held) lines.push(...TRENCH_BUFFS.filter(b => point.hp >= b.need).map(b => `Trench buff, ${b.name}: ${b.text}.`));
    if (unit.id === 'bty105') lines.push('Fire order (1 Ammo, once a turn): 2 damage to one Viet Minh unit here or next door. Cannot capture.');
    if (unit.id === 'quad50') lines.push('Against 2 or more attacking infantry: 3 damage to them first.');
    if (unit.id === 'mortar') lines.push('Each turn: 1 damage to every Viet Minh unit here.');
    if (unit.id === 'engineer') lines.push(`Each new turn: +1 Defences here, up to ${RULES.maxDef}.`);
    if (unit.id === 'phantom') lines.push('At the next assault here, the strongest attacker hesitates.');
    if (point.V.some(u => u.id === 'hmg')) lines.push('Modifier: French counter-fire halved (Machine Gun).');
  } else {
    lines.push(point.owner === 'F' ? `ATTACKS: Defences first, then either the trenches or ${front ? names([front]) : 'no defender (point falls after a turn)'}` : `DEFENDS against: ${names(enemies)}`);
    if (!GUNS.includes(unit.id) && strike(unit) < unit.atk) lines.push(`Wounded: attacks with ${strike(unit)} instead of ${unit.atk}.`);
    if (GUNS.includes(unit.id)) lines.push('Gun: cannot capture, and takes French fire last.');
    if (unit.id === 'gun75') lines.push('Before each assault: 2 damage to the front French unit, past Defences.');
    if (unit.id === 'sniper') lines.push('Before each assault: 1 damage to the weakest French unit.');
    if (unit.id === 'howitzer') lines.push('Shells for 2 before each assault; adds no attack to the assault itself.');
    if (unit.id === 'bodoi' && point.sap >= RULES.sapClose) lines.push(`Modifier: +1 attack (saps at ${RULES.sapClose} or more).`);
    if (point.sap >= RULES.sapClose) lines.push(`Modifier: whole assault +${point.sap >= point.maxSap ? 3 : 1} (saps ${point.sap}/${point.maxSap}).`);
    if (point.sap >= RULES.sapClose) lines.push(`Approach trenches: French fire does ${point.sap >= point.maxSap ? RULES.sapCover[1] : RULES.sapCover[0]} less here.`);
    if (point.V.filter(canTake).length >= 3 && !point.wide) lines.push('Bunched together: French fire does 1 more.');
    if (point.hp === 0) lines.push('Modifier: whole assault +1 (no trenches left).');
    if (unit.id === 'aa') lines.push('While on the board: Airlift gives 1 less Ammo and Napalm does 1 less damage.');
    if (unit.id === 'sapper') lines.push('Saps here advance 2 steps a turn.');
    if (unit.id === 'rr') lines.push('Wrecks 1 extra Defence when attacking.');
  }
  return lines.join('\n') + perk;
}
