// Draw and choose: at the start of each French turn the player sees a few cards and keeps some.
// The rest go to the bottom of the deck.
import { CARDS, STRATEGIES, strategyOf } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { SECONDS } from '../data/seconds.js';
import { badged } from './art.js';
import { emphasize } from './tooltip.js';

let box, picks = [], shownFor = '';

export function showOffer(app) {
  const s = app.state, offer = s.offer;
  const due = s.me === 'F' && offer?.length && app.replay === null && !s.over && !app.choosing && !app.reportOpen;
  if (!due) { if (box?.open) box.close(); shownFor = ''; return; }
  // Another pop-up first (the turn's results): the choice comes up when it closes.
  const other = [...document.querySelectorAll('dialog[open]')].find(d => d !== box);
  if (other) { other.addEventListener('close', () => showOffer(app), { once: true }); return; }
  const key = `${s.turn}:${offer.map(c => c.id).join(',')}`;
  if (shownFor !== key) { picks = []; shownFor = key; }
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox offer' });
    // Escape would leave the choice unmade: the first cards are kept for you at the end of the turn instead.
    box.addEventListener('cancel', e => e.preventDefault());
    document.body.append(box);
  }
  const want = Math.min(RULES.keep, offer.length);
  box.innerHTML = `<h3>Supply drop: keep ${want} of ${offer.length}</h3>
    <p class="cost">The others go back to the bottom of the deck.${s.points.some(p => p.id === 'annemarie' && p.owner === 'F') ? ' Anne-Marie\'s drop zone shows you one more card.' : ''}</p>
    <div class="offer-cards">${offer.map((card, i) => {
      const c = CARDS[card.id], kind = strategyOf(card.id), on = picks.includes(i);
      return `<button type="button" class="c ${c.type} F ${on ? 'sel' : ''}" data-i="${i}" aria-pressed="${on}">${badged(card.id, 'F', c.type === 'unit' ? c : null, c.cost)}
        <b class="cname">${c.name}</b><span class="unitno">${card.name.title || ''}</span>
        ${kind ? `<span class="strat ${kind}">${STRATEGIES[kind].icon} ${STRATEGIES[kind].name}</span>` : ''}
        ${c.text ? `<span class="rule">${emphasize(c.text)}</span>` : ''}
        ${SECONDS[card.id] ? `<span class="or"><b>Or ${SECONDS[card.id].name.replace(/!$/, '')}:</b> ${SECONDS[card.id].text}</span>` : ''}
        ${on ? '<em class="kept">✓ Keep</em>' : ''}</button>`;
    }).join('')}</div>
    <div class="row"><button data-keep ${picks.length === want ? '' : 'disabled'}>Keep ${picks.length}/${want}</button></div>`;
  box.querySelectorAll('[data-i]').forEach(b => {
    b.onclick = () => {
      const i = Number(b.dataset.i);
      picks = picks.includes(i) ? picks.filter(x => x !== i) : [...picks, i].slice(-want);
      showOffer(app);
    };
  });
  box.querySelector('[data-keep]').onclick = () => { const chosen = picks; picks = []; box.close(); app.keep(chosen); };
  if (!box.open) box.showModal();
}
