// The briefing before the first turn (owner, 2027-01-01 16:46): the numbers and the opening map, then a Start button.
// Shown whether or not the tutorial is on; nothing moves until it is closed.
import { RULES, TURNS, SIEGE, SIEGE_TURNS, UNITS, CAMPS } from '../data/rules.js';
import { POINTS } from '../data/strongpoints.js';

const nameOf = id => POINTS.find(p => p.id === id).name;
const count = list => list.reduce((n, p) => n + p.length, 0);
const held = (points, side) => points.filter(p => p[side].length);
const list = (points, side) => held(points, side).map(p => `${nameOf(p.id)} <b>${p[side].length}</b>`).join(' · ') || 'none';
const stagingNames = list => list.map(c => c.name.replace(/( forward)? staging/, '')).join(', ');
const stat = (value, label) => `<div class="stat-box"><b>${value}</b><small>${label}</small></div>`;

export function showBriefing(s, board, stance, done) {
  const F = s.me === 'F';
  const staging = Object.values(CAMPS);
  const d = Object.assign(document.createElement('dialog'), { className: 'gamblebox briefing' });
  d.setAttribute('aria-label', 'Briefing');
  d.innerHTML = `<small class="kicker">Briefing · turn 1 of ${TURNS} · you command the ${F ? 'French' : 'Viet Minh'}</small>
    <h3>${F ? `Hold Claudine to the end of turn ${TURNS}` : `Take both positions of Claudine by turn ${TURNS}`}</h3>
    <div class="stats">
      ${F ? stat(s.ammo, 'Ammo now') + stat(`+${RULES.drop}`, 'air drop a turn') + stat(`+${RULES.airstrip}`, 'while Huguette holds') : stat(s.supply, 'supply now') + stat(s.hands.V.length, 'cards in hand')}
      ${stat(count(held(board, 'F').map(p => p.F)), 'French units')}${stat(count(held(board, 'V').map(p => p.V)), 'Viet Minh units')}
    </div>
    <dl>
      <dt>French garrisons</dt><dd>${list(board, 'F')}</dd>
      <dt>Viet Minh at the wire of</dt><dd>${list(board, 'V')}</dd>
      <dt>Opens first</dt><dd>The three northern outposts and Isabelle. Inner strongpoints open once a neighbour loses a position.</dd>
      <dt>Staging</dt><dd>New Viet Minh units wait one turn. Open now: ${stagingNames(staging.filter(c => !c.opens))}. Later: ${stagingNames(staging.filter(c => c.opens))}.</dd>
      <dt>Siege</dt><dd>Rises on turns ${SIEGE_TURNS.join(', ')}. At ${SIEGE.artillery}: Viet Minh artillery +1. At ${SIEGE.air}: French air −1. At ${SIEGE.drop}: air drop −1.</dd>
      ${!F && stance ? `<dt>Intelligence</dt><dd>${stance}</dd>` : ''}
    </dl>
    <div class="row"><button type="button" data-start>${F ? 'Start: the Viet Minh move ▶' : 'Start your turn ▶'}</button></div>`;
  d.querySelector('[data-start]').onclick = () => d.close();
  d.addEventListener('close', () => { d.remove(); done(); });
  document.body.append(d);
  d.showModal();
}
