// What the turn's gambles and main effort came to, shown once the turn has played out.
import { POINTS, RULES } from '../data/strongpoints.js';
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

// What the face-down card really was, and what falling for it cost.
const TRICKS = {
  straw: 'It was a Straw Garrison: no real soldiers. The French strike was spent on it, and nothing else there was touched.',
  quak: 'It was Bamboo Artillery: dummy guns. The French strike was spent on them, and nothing else there was touched.',
  tunnel: 'It was a False Sapper Tunnel. It caved in on the sortie: 2 damage to every French unit there.',
  feint: 'It was a Feint Attack at Dawn. The Viet Minh there slipped away to another strongpoint just before the French card landed.',
  column: 'It was a Dummy Assault Column: bamboo and straw. The air strike was spent on it.',
  flaktrap: 'The Viet Minh had set a flak trap over that position. The aircraft was shot down before it could do anything.',
  shootdrop: 'Viet Minh flak was waiting for the drop: half of it drifted into their lines and became their supply.',
  fakesap: 'Some of those saps were dummies: shallow scrapes dug for show. The raid spent itself clearing empty trenches.',
  paper: 'It was a Paper Battalion: lamps and noise, not soldiers. French fire was soaked up by it.',
  dummy: 'It was Dummy Tanks: no real armour. The Viet Minh attack on it was wasted, and the French gained 1 Ammo.',
  hollow: 'It was a Hollow Bunker: an empty position. The whole Viet Minh assault was spent on it.',
  phantom: 'It was a Phantom Sortie: nobody was really coming out. The strongest Viet Minh unit held back and did not attack.',
  feign: 'The retreat was feigned. The attackers walked into a crossfire: 3 damage to each of them, and the French took none.',
  trap: 'Hidden Trip-Flares lit up the approach: 3 damage to every Viet Minh unit there.',
  feignwd: `The French withdrawal was feigned. The garrison stayed in its trenches, and every attacker took ${RULES.feignDamage} damage in the crossfire before the assault.`,
};
// Face-down cards that fooled someone, not yet announced.
function tricked(list, me) {
  return list.filter(e => e.data.fooled && !e.data.told).map(e => {
    const { fooled, decoy, point } = e.data;
    e.data.told = true;
    return `<section class="${fooled === me ? 'bad' : 'good'}"><h4>🎭 ${fooled === me ? 'You were fooled' : 'Your decoy worked'} · ${place(point)}</h4>
      <small>${fooled === me ? `A ${WHO[fooled === 'F' ? 'V' : 'F']} trick` : `The ${WHO[fooled]} fell for it`}</small><p>${e.text}</p><p>${TRICKS[decoy]}</p></section>`;
  }).join('');
}

let box;
function open(title, html) {
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox results' });
    box.setAttribute('aria-label', 'Results of the turn');
    document.body.append(box);
  }
  box.innerHTML = `<h3>${title}</h3>${html}<div class="row"><button>Continue</button></div>`;
  box.querySelector('button').onclick = () => box.close();
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}

export function showResults(app, number) {
  const turn = entries.filter(e => e.turn === number), me = app.state.me;
  const html = tricked(turn, me) + effortResult(turn, me) + gambleResults(turn, me);
  if (html) open(`Turn ${number} results`, html);
}

// Walking into a decoy with your own move is announced at once.
export function showFooled(list, me) {
  const html = tricked(list.filter(e => e.data.fooled === me), me);
  if (html) open('A decoy!', html);
}
