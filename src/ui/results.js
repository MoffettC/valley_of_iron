// What a turn came to, shown once it has been fought: the main assault, every fight's two sums, and the track.
import { FRONTS, ORDERS, UNITS, winner, RULES, TURNS } from '../data/rules.js';
import { name, SIDE, trackText } from '../game/engine.js';
import { outcome } from './orders.js';
import { entries } from '../game/logger.js';

const sum = parts => parts.filter(([, n]) => n).map(([label, n]) => `${label} ${n}`).join(' + ') || '0';

function effort(last, me) {
  const o = last.order;
  if (!o) return '<section><h4>⚑ Main assault</h4><p>No main assault this turn: the Viet Minh placed no Assault card.</p></section>';
  const win = winner(o.v, o.f);
  const verdict = !win ? ['', 'An even exchange'] : win === me ? ['good', 'You read it right'] : ['bad', `The ${SIDE[win]} read you`];
  return `<section class="${verdict[0]}"><h4>⚑ Main assault · ${FRONTS[o.front].name}</h4>
    <p class="versus"><span>Viet Minh<b>${ORDERS.V[o.v].name}</b></span><i>against</i><span>French<b>${ORDERS.F[o.f].name}</b></span></p>
    <p class="verdict">${verdict[1]}</p><p>${outcome(o.v, o.f, o.boost)}.</p></section>`;
}

function fight(r, me) {
  const atk = r.atk, def = r.def, won = atk > def ? 'V' : def > atk ? 'F' : null;
  const cls = !won ? '' : won === me ? 'good' : 'bad';
  return `<section class="${cls}"><h4>${r.main ? '⚑ ' : ''}${FRONTS[r.front].name} · ${name(r.pos)} ${r.card === 0 ? '<span class="tag feint">🎭 Feint</span>' : r.card !== undefined ? `<span class="tag real">⚔ Real +${r.card}</span>` : ''}</h4>
    <small>Attack ${atk} against Defence ${def}</small>
    ${r.before ? `<p>Attackers: ${r.before.V}.<br>Defenders: ${r.before.F}.</p>` : ''}
    <p>Attack: ${sum(r.a)}${r.card === 0 ? ' (the Assault card was a feint)' : ''}.</p>
    <p>Defence: ${sum(r.d)}${r.mobile ? ` (the Mobile reserve brought ${r.mobile})` : ''}.</p>
    ${r.wasted ? `<p><b>Dummy garrison:</b> the Assault card (+${r.wasted}) was wasted on it.</p>` : ''}
    ${r.even ? '<p>The orders were even: both front units took 1 first.</p>' : ''}
    <p>${outcomeText(r)}</p>${r.hits ? `<p><small>Hit: ${r.hits}.</small></p>` : ''}
    ${r.fell ? `<p><b>${name(r.pos)} fell.</b></p>` : ''}</section>`;
}

// Who won the sums, by how much, and what it cost each side (damage stops once a side has no units left to take it).
function outcomeText(r) {
  const gone = (n, side) => (n ? ` ${n} ${side} unit${n === 1 ? '' : 's'} destroyed.` : '');
  const fire = !r.fire && r.digging ? 'No defensive fire: the defenders were digging.' : !r.fire && r.works === 0 ? 'No defensive fire: the Works here were gone.' : `Defensive fire${r.traps ? ', wire and feint' : ''}: ${r.fire} more damage to the attackers.`;
  const wiped = r.toV < r.lossV + r.fire ? ' The attackers ran out of units before all of it landed.' : '';
  if (r.atk > r.def) return `<b>Attack wins by ${r.lossF}:</b> the defenders take ${r.lossF} damage.${gone(r.deadF, 'French')} ${fire}${gone(r.deadV, 'Viet Minh')}`;
  if (r.def > r.atk) return `<b>Defence wins by ${r.def - r.atk}:</b> the attackers take ${r.lossV} damage${r.lossV > r.def - r.atk ? ' (with the barbed wire)' : ''}, plus ${r.fire} from defensive fire${r.traps ? ', wire and feint' : ''}.${wiped}${gone(r.deadV, 'Viet Minh')}`;
  return `<b>Equal sums:</b> no damage either way from the fight itself. ${fire}${wiped}${gone(r.deadV, 'Viet Minh')}`;
}

let box;
export function showResults(app) {
  const s = app.state, last = s.last, me = s.me;
  if (!last) return;
  const spent = me === 'F' ? Object.entries(last.reserve).filter(([f]) => last.assault[f] === undefined) : [];
  const fell = last.lost.filter(id => !last.fights.some(r => r.fell && r.pos === id));
  // Every card played this turn, by both sides, with what it hit: damage taken before the fights counts in them.
  const played = entries.filter(e => e.turn === last.turn && e.data.card && e.phase === 'Plan');
  const cards = played.length ? `<section><h4>Cards played this turn</h4><ul>${played.map(e => `<li>${e.text}</li>`).join('')}</ul></section>` : '';
  const html = cards + effort(last, me) + last.fights.map(r => fight(r, me)).join('')
    + (spent.length ? `<section><h4>🛡 Reserve cards spent with no assault</h4><p>${spent.map(([f, v]) => `${FRONTS[f].name} (${v === 'mobile' ? 'Mobile reserve' : v})`).join(', ')}: the Assault card there was a dummy, or there was none.</p></section>` : '')
    + (fell.length ? `<section class="${me === 'V' ? 'good' : 'bad'}"><h4>Taken without a fight</h4><p>${fell.map(id => `${name(id)}: ${last.lostHow?.[id] === 'abandoned' ? 'abandoned (the French left it this turn)' : last.lostHow?.[id] === 'shelled' ? 'shelled out (its last defenders were killed by Viet Minh fire, and the attackers went straight in)' : 'found empty (no defenders were left)'}`).join('<br>')}.</p></section>` : '')
    + (RULES.claudineOnly ? `<section><h4>The command post</h4><p>The Viet Minh win only by taking both Claudine positions. If Claudine still holds after turn ${TURNS}, the French win.</p></section>`
      : `<section><h4>The track</h4><p>${trackText(last.from)} → ${trackText(last.to)}. The Viet Minh win at once 12 spaces on their side; otherwise the side the marker is on after turn ${TURNS} wins (level goes to the French).</p></section>`);
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox results' });
    box.setAttribute('aria-label', 'Results of the turn');
    document.body.append(box);
  }
  box.innerHTML = `<h3>Turn ${last.turn}: the reveal</h3>${html}<div class="row"><button>Continue</button></div>`;
  box.querySelector('button').onclick = () => box.close();
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
export const unitName = type => UNITS[type].name;
