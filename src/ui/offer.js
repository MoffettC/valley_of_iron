// Draw and choose: at the start of each French turn the player sees 3 cards and keeps 2.
// The rest go to the bottom of the deck.
import { CARDS, KINDS } from '../data/cards.js';
import { RULES, UNITS } from '../data/rules.js';
import { badged } from './art.js';
import { emphasize } from './tooltip.js';
import { deckLine } from './panel.js';

let box, picks = [], shownFor = '';

export function showOffer(app) {
  const s = app.state, offer = s.offer;
  const due = s.me === 'F' && offer?.length && app.replay === null && !s.over && !app.choosing && !app.tutorialOpen; // not over the tutorial
  if (!due) { if (box?.open) box.close(); shownFor = ''; return; }
  // Another pop-up first (the turn's results): the choice comes up when it closes.
  const other = [...document.querySelectorAll('dialog[open]')].find(d => d !== box);
  if (other) { other.addEventListener('close', () => showOffer(app), { once: true }); return; }
  const key = `${s.turn}:${offer.join(',')}`;
  if (shownFor !== key) { picks = []; shownFor = key; }
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox offer' });
    box.addEventListener('cancel', e => e.preventDefault());
    document.body.append(box);
  }
  const want = Math.min(RULES.keep, offer.length, Math.max(0, RULES.handF - s.hands.F.length));
  const html = `<h3>Supply drop: keep ${want} of ${offer.length}</h3>
    <p class="cost">${want ? 'The others go back to the bottom of the deck.' : `Your hand is full (${RULES.handF} cards): play or use some first. These go back to the bottom of the deck.`}</p>
    <div class="offer-cards">${offer.map((id, i) => {
      const c = CARDS[id], u = c.unit && UNITS[c.unit], on = picks.includes(i);
      return `<button type="button" class="c ${c.kind === 'unit' ? 'unit' : 'action'} F ${on ? 'sel' : ''}" data-i="${i}" aria-pressed="${on}">${badged(c.art, 'F', u ? { atk: u.str, hp: u.hp } : null, c.cost, c.kind === 'unit' ? ['♟', 'Unit'] : ['★', KINDS[c.kind]], c.name)}
        <b class="cname">${c.name}</b><span class="badge">${KINDS[c.kind]}</span>
        <span class="rule">${emphasize(c.text)}</span><span class="or"><b>Or:</b> +${RULES.orAmmo} Ammo</span>${deckLine(s, 'F', id)}
        ${on ? '<em class="kept">✓ Keep</em>' : ''}</button>`;
    }).join('')}</div>
    <div class="row"><button data-keep ${picks.length === want ? '' : 'disabled'}>${want ? `Keep ${picks.length}/${want}` : 'Continue'}</button></div>`;
  if (box.drawn !== html) box.innerHTML = box.drawn = html;
  box.querySelectorAll('[data-i]').forEach(b => {
    b.onclick = () => {
      const i = Number(b.dataset.i);
      if (!want) return;
      picks = picks.includes(i) ? picks.filter(x => x !== i) : [...picks, i].slice(-want);
      showOffer(app);
    };
  });
  box.querySelector('[data-keep]').onclick = () => { const chosen = picks; picks = []; box.close(); app.keep(chosen); };
  if (!box.open) box.showModal();
}
