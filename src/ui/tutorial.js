// The optional tutorial at the start of a battle (owner, 2026-12-30 12:07): a few short steps that say what is about to
// happen and how to play, each pointing at the part of the screen it talks about. It opens before the computer's opening
// moves play out, and they start once it is closed. The title screen has a tick box for it; it starts ticked until the
// first tutorial has been seen (localStorage 'voi-tutorial-seen').

import { RULES, TRACK } from '../data/rules.js';

const KEY = 'voi-tutorial-seen';
export const tutorialWanted = () => { try { return localStorage.getItem(KEY) !== '1'; } catch { return true; } };
const seen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private window */ } };

// Each step: a heading, its words, and what to point at (a selector, or none).
const STEPS = {
  F: [
    { h: 'You hold the valley', at: '#board', t: `You are the French garrison of Dien Bien Phu. Your strongpoints are the cards on the map. Each holds units (Attack and HP) behind Works, its dug-in defences. The Viet Minh hold the hills around you.` },
    { h: 'What happens first', at: '#board', t: `The Viet Minh move first every turn. You will watch them bring units to the wire of your outer positions, fire their artillery, and put Assault cards face down on the fronts they mean to attack. Some are feints. One is marked as the main assault.` },
    { h: 'Your turn: spend Ammo', at: '.stat.ammo', t: `Then it is your turn. Ammo pays for everything: cards from your hand (bottom), digging in (Works +${RULES.digGain}, but no defensive fire there that turn; ${RULES.digCost} Ammo where an Assault card is down, ${RULES.digCostQuiet ?? RULES.digCost} elsewhere), and Reserve cards. Click a strongpoint to see what you can do there.` },
    { h: 'Reserve cards and orders', at: '#board', t: `Put a Reserve card on a front you think is real: it adds to your Defence there, and if the defence holds the attackers take 1 more damage. A front left without one suffers 1 more if they get through. At the main assault you also pick an order, Stand to, Under cover or Counter-attack, against theirs. Each beats one, loses to one and is even against the third.` },
    { h: 'End the turn', at: '#hud', t: `Press End turn. The cards turn over and every front with an Assault card fights: Attack against Defence (units, Works, Reserve card). The loser takes the difference as damage. A position with no defenders left falls.` },
    { h: 'How you win', at: '.trackbar', t: `The bar at the top is the battle. It starts at ${TRACK.start}. It moves towards the Viet Minh for each position they take and towards you for each of their units destroyed. Hold out for twelve turns with it on your side of the line, and keep Claudine, your headquarters. The Viet Minh win at ${TRACK.win}, or by taking Claudine.` },
  ],
  V: [
    { h: 'You besiege the valley', at: '#board', t: `You are the Viet Minh. The French garrison holds the strongpoints on the map. Each has units (Attack and HP) behind Works, its dug-in defences. Your units gather in the hills at the wire of their outer positions.` },
    { h: 'Your turn: spend supply', at: '.stat.ammo', t: `You move first every turn. Supply pays for unit cards (which cannot be cashed) and recruits, artillery (Works down, or damage to the defenders), saps that take 1 Works at the fight (a position at Works 0 has no defensive fire), and your Assault cards. Click a front to see what you can do there.` },
    { h: 'Assault cards and bluffs', at: '#board', t: `Put Assault cards face down on the fronts you attack. A 0 is a feint: it costs 1 supply and brings no fight, but your sappers take 1 Works behind it. The French can catch them with a Reserve card, which costs them Ammo. One front is your main assault, where you also pick an order, Human wave, Bombard or Infiltrate, against theirs.` },
    { h: 'Then the French', at: '#board', t: `Press End turn. The French answer: reinforcements, air strikes, digging in, Reserve cards. You will see it play out. Then the cards turn over and every front with an Assault card fights: Attack against Defence. The loser takes the difference as damage.` },
    { h: 'How you win', at: '.trackbar', t: `The bar at the top is the battle. It starts at ${TRACK.start}. It moves towards you for each position you take and towards the French for each of your units destroyed. Reach ${TRACK.win}, take Claudine, their headquarters, or end the twelve turns on your side of the line.` },
  ],
};

export function showTutorial(side, done) {
  const steps = STEPS[side] || STEPS.F;
  let i = 0;
  const box = document.createElement('div');
  box.id = 'tutorial';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'How to play');
  document.body.append(box);
  const close = () => { box.remove(); document.querySelectorAll('.tut-spot').forEach(n => n.classList.remove('tut-spot')); seen(); removeEventListener('keydown', key); done?.(); };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'Enter') go(1); else if (e.key === 'ArrowLeft') go(-1); };
  const go = d => { i += d; if (i >= steps.length) return close(); i = Math.max(0, i); draw(); };
  function draw() {
    const st = steps[i];
    document.querySelectorAll('.tut-spot').forEach(n => n.classList.remove('tut-spot'));
    const at = st.at && document.querySelector(st.at);
    if (at && st.at !== '#board') at.classList.add('tut-spot');
    box.innerHTML = `<div class="tut-card">
      <small class="tut-step">How to play · ${i + 1} of ${steps.length}</small>
      <h2>${st.h}</h2>
      <p>${st.t}</p>
      <div class="tut-buttons">
        <button type="button" data-skip>Skip</button>
        <span></span>
        ${i ? '<button type="button" data-back>◀ Back</button>' : ''}
        <button type="button" class="primary" data-next>${i === steps.length - 1 ? (side === 'F' ? 'Watch them move ▶' : 'Start ▶') : 'Next ▶'}</button>
      </div></div>`;
    box.querySelector('[data-skip]').onclick = close;
    box.querySelector('[data-next]').onclick = () => go(1);
    const back = box.querySelector('[data-back]'); if (back) back.onclick = () => go(-1);
    box.querySelector('[data-next]').focus();
  }
  addEventListener('keydown', key);
  draw();
}
