// After a position is taken the attackers all advance. The player on the Viet Minh side then says which of them stay
// behind as a rear guard (owner, 2026-12-30 17:18). The computer decides for itself (ai.js).
import { FRONTS, UNITS } from '../data/rules.js';
import * as E from '../game/engine.js';

let box;

// The captures not yet asked about: last turn's, and any taken during this Plan step (shelled out).
function next(s) {
  const taken = [...(s.last?.lost || []).map(id => [s.last.turn, id]), ...(s.lostNow || []).map(id => [s.turn, id])];
  for (const [turn, id] of taken) {
    const key = `${turn}:${id}`;
    if (s.asked?.includes(key)) continue;
    const f = E.point(s, id).front, t = E.target(s, f);
    // Nothing to choose once the whole front is taken, or with no attackers left.
    if (t && t.V.length && !E.canRearGuard(s, f, 0, id)) return { key, id, f, t };
  }
  return null;
}

export function showGarrison(app) {
  const s = app.state;
  const due = s.me === 'V' && !s.over && s.step === 'plan' && app.replay === null && !app.afterPlay && !app.tutorialOpen && next(s);
  if (!due) { if (box?.open) box.close(); return; }
  // Another pop-up first (the turn's results): this one comes up when it closes.
  const other = [...document.querySelectorAll('dialog[open]')].find(d => d !== box);
  if (other) { other.addEventListener('close', () => showGarrison(app), { once: true }); return; }
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox garrison' });
    box.addEventListener('cancel', e => e.preventDefault());
    document.body.append(box);
  }
  if (box.open && box.dataset.key === due.key) return;
  const { key, id, f, t } = due;
  box.dataset.key = key;
  box.innerHTML = `<h3>${E.name(id)} is taken</h3>
    <p class="cost">Your units on ${FRONTS[f].name} move on to ${E.name(t.id)}. Tick any that stay here as a rear guard. A guard does not attack, but stops the French retaking the position and cutting off your attack.</p>
    <div class="stay">${t.V.map((u, i) => `<label><input type="checkbox" value="${i}"> ${UNITS[u.type].name} <small>Attack ${UNITS[u.type].str}, ${u.hp}/${UNITS[u.type].hp} HP</small></label>`).join('')}</div>
    <div class="row"><button data-go>All advance</button></div>`;
  const go = box.querySelector('[data-go]'), ticks = [...box.querySelectorAll('input')];
  ticks.forEach(c => { c.onchange = () => { const n = ticks.filter(x => x.checked).length; go.textContent = n ? `Leave ${n} behind` : 'All advance'; }; });
  go.onclick = () => {
    // Highest index first, so the others keep their places.
    const stay = ticks.filter(c => c.checked).map(c => Number(c.value)).sort((a, b) => b - a);
    const mark = st => (st.asked ||= []).push(key);
    box.close();
    // Marked inside the step, so Undo brings the choice back.
    if (stay.length) app.run(st => { mark(st); stay.forEach(i => E.rearGuard(st, f, i, id)); return ''; });
    else { mark(app.state); app.refresh(); }
  };
  if (!box.open) box.showModal();
}
