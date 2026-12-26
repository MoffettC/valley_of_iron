// What the turn's gambles and main effort came to, shown once the turn has played out.
import { POINTS } from '../data/strongpoints.js';
import { ORDERS } from '../game/yomi.js';
import { entries } from '../game/logger.js';
import { GAMBLES } from './gamblebox.js';

const WHO = { F: 'French', V: 'Viet Minh' };
const place = id => POINTS.find(p => p.id === id)?.name;
const lines = list => list.map(e => e.text).filter(t => !t.includes('→')).map(t => `<p>${t}</p>`).join('');

function effortResult(turn, me) {
  const seen = turn.find(e => e.data.orders);
  const unused = turn.find(e => e.phase === 'Orders' && !e.data.orders && e.text.startsWith('No assault reaches'));
  if (!seen) return unused ? `<section><h4>⚑ Main effort · ${place(unused.data.point)}</h4>${lines([unused])}</section>` : '';
  const { v, f, win } = seen.data.orders;
  const verdict = !win ? ['even', 'An even exchange'] : win === me ? ['good', 'You read it right'] : ['bad', `The ${WHO[win]} read you`];
  const after = turn.filter(e => e.phase === 'Orders' && e !== seen && e.data.point === seen.data.point);
  return `<section class="${verdict[0]}"><h4>⚑ Main effort · ${place(seen.data.point)}</h4>
    <p class="versus"><span>Viet Minh<b>${ORDERS.V[v].name}</b></span><i>against</i><span>French<b>${ORDERS.F[f].name}</b></span></p>
    <p class="verdict">${verdict[1]}</p><p>${seen.data.effect}</p>${lines(after)}</section>`;
}

function gambleResults(turn, me) {
  return turn.map((e, i) => {
    const { gamble: kind, side, point } = e.data;
    if (!kind) return '';
    let after;
    if (kind === 'hold' || kind === 'night') {
      // Settled in the fight that follows.
      after = turn.filter(x => x.data.outcome === kind && x.data.point === point);
      if (!after.length) after = [{ text: 'No assault came, so it made no difference.' }];
    } else {
      after = [];
      if (kind === 'march' && !e.text.includes('Stragglers')) after.push({ text: 'They arrive without losses.' });
      for (const x of turn.slice(i + 1)) {
        if (x.data.point !== point || x.data.gamble || x.data.card) break;
        // Lines from other parts of the turn (the saps moving, say) are passed over.
        if (x.phase === e.phase) after.push(x);
      }
    }
    return `<section class="${side === me ? 'mine' : 'theirs'}"><h4>🎲 ${GAMBLES[kind].name}${point ? ` · ${place(point)}` : ''}</h4>
      <small>${side === me ? 'Your gamble' : `${WHO[side]} gamble`}</small>${lines([e, ...after])}</section>`;
  }).join('');
}

let box;
export function showResults(app, number) {
  const turn = entries.filter(e => e.turn === number), me = app.state.me;
  const html = effortResult(turn, me) + gambleResults(turn, me);
  if (!html) return;
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox results' });
    box.setAttribute('aria-label', 'Results of the turn');
    document.body.append(box);
  }
  box.innerHTML = `<h3>Turn ${number} results</h3>${html}<div class="row"><button>Continue</button></div>`;
  box.querySelector('button').onclick = () => box.close();
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
