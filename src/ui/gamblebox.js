// Gambles are settled in a pop-up: the odds and the price before, what happened after.
import { GAMBLE, POINTS } from '../data/strongpoints.js';
import { ODDS } from '../game/gamble.js';
import { entries } from '../game/logger.js';
import { pic } from './art.js';

export const GAMBLES = {
  drop: { name: 'Night air drop', art: 'packet', cost: () => `${GAMBLE.drop.cost} Ammo` },
  barrage: { name: 'Massed barrage', art: 'barrage', cost: me => `${GAMBLE.barrage.cost} ${me === 'F' ? 'Ammo' : 'supply'}` },
  hold: { name: 'Hold to the wire', art: 'quad50', cost: () => 'Free' },
  night: { name: 'Night assault', art: 'flare', cost: () => `${GAMBLE.night.cost} supply` },
  rush: { name: 'Rush the saps', art: 'nightdig', cost: () => `${GAMBLE.rush.cost} supply` },
  march: { name: 'Forced march', art: 'patrol', cost: () => 'Free' },
};
// The odds line split at each chance, so they read as a list.
export const chances = (kind, state) => ODDS[kind](state).split(/(?<=\.) (?=\d+%)/);

let box;
function open(html) {
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox' });
    document.body.append(box);
  }
  box.innerHTML = html;
  if (!box.open) box.showModal();
  return box;
}

export function askGamble(app, kind, pointId, run) {
  const g = GAMBLES[kind], me = app.state.me;
  const where = POINTS.find(p => p.id === pointId)?.name;
  const head = `<h3>🎲 ${g.name}${where ? ` · ${where}` : ''}</h3>${pic(g.art, me)}`;
  const view = open(`${head}<p class="cost">Cost: ${g.cost(me)} · one gamble a turn</p><ul>${chances(kind, app.state).map(l => `<li>${l}</li>`).join('')}</ul>
    <div class="row"><button data-go>Take the gamble</button><button data-no class="plain">Cancel</button></div>`);
  view.querySelector('[data-no]').onclick = () => view.close();
  view.querySelector('[data-go]').onclick = () => {
    const from = entries.length;
    const error = run();
    const lines = error ? [error] : entries.slice(from).map(e => e.text).filter(t => !t.includes('→'));
    open(`${head}<div class="result">${lines.map(l => `<p>${l}</p>`).join('')}</div><div class="row"><button data-no>Continue</button></div>`)
      .querySelector('[data-no]').onclick = () => view.close();
  };
  view.querySelector('[data-go]').focus();
}
