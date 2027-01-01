// The battle report, once the battle is over: who won, how, and what it cost.
import { FRONTS, TURNS, RULES } from '../data/rules.js';
import { name, trackText } from '../game/engine.js';
import { entries } from '../game/logger.js';

export function renderReport(app) {
  const box = document.getElementById('report'), s = app.state;
  box.hidden = !app.reportOpen || !s.over;
  document.body.classList.toggle('reporting', !box.hidden);
  if (box.hidden) return;
  const o = s.over, mine = o.winner === s.me;
  const falls = entries.filter(e => e.data.fx === 'capture');
  const why = o.how === 'claudine' ? 'Both Claudine positions fell: the command post is taken.'
    : o.how === 'track' ? 'The track reached 12 spaces on the Viet Minh side.'
      : RULES.claudineOnly ? `Claudine still held after turn ${TURNS}.` : `After turn ${TURNS} the marker stood at ${trackText(s.track)}.`;
  box.innerHTML = `<div class="sheet"><h2>${o.winner === 'F' ? 'The French hold Dien Bien Phu' : 'Dien Bien Phu falls'}</h2>
    <p class="note">${mine ? 'Victory' : 'Defeat'} on turn ${o.turn}. ${why}</p>
    <table><tr><th></th><th>French</th><th>Viet Minh</th></tr>
    <tr><td>Units destroyed</td><td>${s.kills.F}</td><td>${s.kills.V}</td></tr>
    <tr><td>Positions won back · attacks cut off</td><td>${s.stats?.retakes || 0} · ${s.stats?.cutOffs || 0}</td><td>Rear guards left: ${s.stats?.rearGuards || 0}</td></tr>
    <tr><td>Positions held at the end</td><td>${s.points.filter(p => p.owner === 'F').length}</td><td>${s.points.filter(p => p.owner === 'V').length}</td></tr>
    <tr><td>Main assaults read right</td><td>${s.orders.filter(x => ({ wave: { stand: 1 }, bombard: { counter: 1 }, infil: { cover: 1 } })[x.v][x.f]).length}</td><td>${s.orders.filter(x => ({ wave: { cover: 1 }, bombard: { stand: 1 }, infil: { counter: 1 } })[x.v][x.f]).length}</td></tr></table>
    <h3>Ground changing hands</h3>${falls.length ? `<ul>${falls.map(e => `<li>Turn ${e.turn}: ${e.text}</li>`).join('')}</ul>` : '<p>None: every position held.</p>'}
    <h3>Fronts</h3><ul>${Object.entries(FRONTS).map(([f, x]) => `<li>${x.name}: ${x.pos.map(id => `${name(id)} ${s.points.find(p => p.id === id).owner === 'F' ? 'held' : 'lost'}`).join(', ')}</li>`).join('')}</ul>
    <div class="bar"><button type="button" data-close>Close</button></div></div>`;
  box.querySelector('[data-close]').onclick = () => app.report(false);
}
