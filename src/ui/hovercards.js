// Hover cards for every plain tooltip (owner, 2026-12-29 14:50). Any element with a title attribute shows its text as a
// small card in the game's own style instead of the browser's grey box; the card is as wide as its text needs. The title
// moves to data-hover on first hover, so the browser's own tooltip never shows; pages built later get the same.
import { emphasize } from './tooltip.js';

const WAIT = 150;
let card, timer, over = null;

const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const width = n => (n < 45 ? 'xs' : n < 140 ? 's' : n < 320 ? 'm' : 'l');

function make() {
  card = document.createElement('div');
  card.className = 'hovercard';
  card.setAttribute('role', 'tooltip');
  card.hidden = true;
  document.body.append(card);
}

function show(target, x, y) {
  const text = target.dataset.hover;
  if (!text) return;
  if (!card) make();
  card.className = `hovercard ${width(text.length)}`;
  card.innerHTML = text.split(/\n{2,}/).map(p => `<p>${emphasize(esc(p)).replace(/\n/g, '<br>')}</p>`).join('');
  card.hidden = false;
  const w = card.offsetWidth, h = card.offsetHeight;
  card.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - w - 8))}px`;
  card.style.top = `${y + 18 + h > innerHeight - 8 ? Math.max(8, y - h - 12) : y + 18}px`;
}

export function hideHover() { clearTimeout(timer); over = null; if (card) card.hidden = true; }

document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return;
  const target = e.target.closest?.('[title], [data-hover]');
  if (!target || target.closest('#tip, .hovercard') || target instanceof SVGElement) return;
  if (target.hasAttribute('title')) {
    const t = target.getAttribute('title');
    target.removeAttribute('title');
    if (t) target.dataset.hover = t;
  }
  if (target === over) return;
  hideHover();
  over = target;
  const { clientX: x, clientY: y } = e;
  timer = setTimeout(() => { if (over === target && target.isConnected) show(target, x, y); }, WAIT);
}, true);
document.addEventListener('pointerout', e => { if (over && !over.contains(e.relatedTarget)) hideHover(); }, true);
document.addEventListener('pointerdown', hideHover, true);
addEventListener('scroll', hideHover, true);
addEventListener('blur', hideHover);
