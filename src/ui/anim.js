// Punchy animations (2026-12-29 22:05): a played card flies to where it is played and lands; playback events get
// shells arcing in, screen shake, damage numbers, count-ups, flags, flips and planes. GSAP drives everything
// (MotionPath for curved flights, CustomEase/CustomWiggle for landings and shakes); sparks and smoke are PixiJS
// bursts (pixi-map.js). All of it is drawn on one fixed layer over the page (#fx-layer), so nothing on the map is
// laid out again. Speeds follow the playback speed; with reduced motion there is no shake and only short fades.
import { burst } from './pixi-map.js';
import { CARDS } from '../data/cards.js';
import { FRONTS } from '../data/rules.js';
import { POINTS } from '../data/strongpoints.js';

const gsap = globalThis.gsap;
export const ok = !!gsap;
if (ok) {
  const plugins = ['MotionPathPlugin', 'CustomEase', 'CustomWiggle', 'Physics2DPlugin', 'Flip', 'PixiPlugin'].map(n => globalThis[n]).filter(Boolean);
  gsap.registerPlugin(...plugins);
  if (globalThis.CustomWiggle) globalThis.CustomWiggle.create('shake', { wiggles: 9, type: 'easeOut' });
  if (globalThis.CustomEase) globalThis.CustomEase.create('land', 'M0,0 C0.18,0 0.3,1.18 0.52,1.08 0.7,0.98 0.82,1 1,1');
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let speed = 1;
export const setSpeed = x => { speed = x || 1; };

// The fixed layer everything is drawn on.
let layer = null;
function stage() {
  if (!layer?.isConnected) {
    layer = Object.assign(document.createElement('div'), { id: 'fx-layer' });
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
  }
  return layer;
}
const piece = (cls, html = '', style = {}) => {
  const el = Object.assign(document.createElement('div'), { className: `fxp ${cls}`, innerHTML: html });
  Object.assign(el.style, style);
  stage().append(el);
  return el;
};
const centre = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const timeline = vars => gsap.timeline({ ...vars, onComplete: () => vars?.done?.() }).timeScale(speed);
const gone = els => () => [els].flat().forEach(e => e?.remove());
// Performance budget (v0.10): extras (sparks, smoke, debris) are drawn only while the fx layer is not crowded, and the
// number of pieces in each effect is scaled down when it is. The essentials (numbers, cards, stamps) are always drawn.
const MAX_LIVE = 70;
const room = n => stage().childElementCount + n <= MAX_LIVE;
const rand = (a, b) => a + Math.random() * (b - a);

// Sparks: short bright streaks thrown from a point (physics, no layout work: transforms only).
function sparks(x, y, colour = '#ffd98a', n = 8, speedFrom = 220, speedTo = 520, spread = [-180, 0]) {
  if (calm() || !globalThis.Physics2DPlugin) return;
  n = Math.min(n, Math.max(0, MAX_LIVE - stage().childElementCount));
  for (let i = 0; i < n; i++) {
    const el = piece('spark', '', { left: `${x}px`, top: `${y}px`, background: colour, boxShadow: `0 0 8px ${colour}` });
    timeline({ done: gone(el) }).to(el, { physics2D: { velocity: rand(speedFrom, speedTo), angle: rand(spread[0], spread[1]), gravity: 700 }, scaleX: 0.3, opacity: 0, duration: rand(0.35, 0.7), ease: 'power1.in' });
  }
}
// Smoke: a soft dark puff that swells and drifts up.
function smoke(x, y, size = 70, delay = 0) {
  if (calm() || !room(1)) return;
  const el = piece('smoke', '', { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  timeline({ delay, done: gone(el) }).fromTo(el, { scale: 0.3, opacity: 0.55, xPercent: -50, yPercent: -50 }, { scale: 1.5, y: -size * 0.7, opacity: 0, duration: 1.1, ease: 'power1.out' });
}
// A scorch mark that stays a moment where a shell landed, then fades.
function scorch(x, y, size = 60) {
  if (!room(1)) return;
  const el = piece('scorch', '', { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size * 0.6}px` });
  timeline({ done: gone(el) }).fromTo(el, { scale: 0.4, opacity: 0.8, xPercent: -50, yPercent: -50 }, { scale: 1, duration: 0.15 }).to(el, { opacity: 0, duration: 0.9 }, '+=0.7');
}
// The map jolts towards the blow and settles: a camera punch (one transform on the map window).
function punch(strength = 1) {
  if (!ok || calm()) return;
  const wrap = document.querySelector('.mapwrap');
  if (!wrap) return;
  gsap.fromTo(wrap, { scale: 1 + 0.012 * strength, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.35 / speed, ease: 'power3.out', clearProps: 'transform', overwrite: 'auto' });
}
// A white flash over a strongpoint for an impact.
function flashLane(lane, colour = '#fff', opacity = 0.55) {
  const r = lane.getBoundingClientRect();
  const el = piece('wash', '', { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: colour });
  timeline({ done: gone(el) }).fromTo(el, { opacity }, { opacity: 0, duration: 0.28, ease: 'power2.out' });
}

// The map window shakes (its ground and the world layer shake with it).
export function shake(strength = 6) {
  if (!ok || calm()) return;
  const wrap = document.querySelector('.mapwrap');
  if (!wrap) return;
  gsap.killTweensOf(wrap);
  gsap.fromTo(wrap, { x: 0, y: 0 }, { x: strength, y: strength * 0.6, duration: 0.55 / speed, ease: 'shake', clearProps: 'transform' });
}

// A number or word that pops up and floats off.
export function pop(x, y, html, cls = '', delay = 0) {
  if (!ok) return;
  const el = piece(`pop ${cls}`, html, { left: `${x}px`, top: `${y}px` });
  timeline({ delay, done: gone(el) })
    .fromTo(el, { scale: 0.2, opacity: 0, xPercent: -50, yPercent: -50 }, { scale: 1.25, opacity: 1, duration: 0.22, ease: 'back.out(3)' })
    .to(el, { scale: 1, duration: 0.15 })
    .to(el, { y: -46, opacity: 0, duration: calm() ? 0.3 : 0.8, ease: 'power2.in' }, '+=0.9');
}

// A ring of light that spreads from a point.
function ring(x, y, colour, size = 160) {
  const el = piece('ring', '', { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, borderColor: colour });
  timeline({ done: gone(el) }).fromTo(el, { scale: 0.1, opacity: 1, xPercent: -50, yPercent: -50 }, { scale: 1, opacity: 0, duration: 0.6, ease: 'power2.out' });
}

// The card's landing: the strongpoint card squashes and springs back.
function thump(lane, amount = 0.05) {
  if (!lane || calm()) return;
  gsap.fromTo(lane, { scaleX: 1 + amount, scaleY: 1 - amount }, { scaleX: 1, scaleY: 1, duration: 0.7 / speed, ease: 'elastic.out(1.1, 0.35)', clearProps: 'transform' });
}

const COLOUR = { F: '#7fb2e5', V: '#ff8a6a' };
const KIND_HIT = { unit: 'assault', support: 'shell', tactics: 'card', logistics: 'card' };

// A little card, for cards that come from no hand on screen (the computer's, in playback).
const mini = id => {
  const c = CARDS[id];
  return c ? `<div class="mini ${c.side === 'V' ? 'v' : 'f'}">${c.art ? `<img src="src/art/${c.art}.webp" alt="">` : ''}<b>${c.name}</b></div>` : '';
};

// A card flies from `from` (a rect on screen) along a curve to `to` (an element), turning and shrinking, then lands.
// html: what the flying card looks like (a copy of the hand card, or a little card).
export function flyCard({ from, html, to, id, side }) {
  if (!ok || !to) return;
  const target = to.getBoundingClientRect();
  if (!target.width) return;
  const a = from ? centre(from) : { x: innerWidth / 2, y: side === 'V' ? -120 : innerHeight + 120 };
  const b = centre(target);
  const w = from?.width || 150;
  const el = piece('fly', html || mini(id), { left: `${a.x}px`, top: `${a.y}px`, width: `${w}px` });
  const c = CARDS[id] || {};
  if (calm()) {
    timeline({ done: gone(el) }).fromTo(el, { xPercent: -50, yPercent: -50, opacity: 1 }, { opacity: 0, duration: 0.3 });
    return land(to, c, side);
  }
  // The curve bows up and towards the middle of the screen.
  const mid = { x: (a.x + b.x) / 2 + (b.x < a.x ? -80 : 80), y: Math.min(a.y, b.y) - 160 };
  timeline({ done: gone(el) })
    .set(el, { xPercent: -50, yPercent: -50, transformOrigin: '50% 50%' })
    .to(el, { y: -30, scale: 1.08, rotation: -4, duration: 0.14, ease: 'power2.out' })
    .to(el, {
      motionPath: { path: [{ x: 0, y: -30 }, { x: mid.x - a.x, y: mid.y - a.y }, { x: b.x - a.x, y: b.y - a.y }], curviness: 1.4 },
      scale: Math.min(0.5, 120 / w), rotation: b.x < a.x ? -14 : 14, duration: 0.55, ease: 'power2.in',
    })
    .add(() => land(to, c, side))
    .to(el, { scale: Math.min(0.75, 180 / w), opacity: 0, rotation: 0, duration: 0.25, ease: 'power1.out' });
}
function land(to, c, side) {
  const r = to.getBoundingClientRect(), p = centre(r);
  ring(p.x, p.y, COLOUR[side] || '#e8b84a', Math.max(140, r.width * 1.2));
  thump(to.closest?.('.lane') || to, 0.06);
  const lane = to.closest?.('.lane');
  if (lane) burst(lane, c.air ? 'fire' : KIND_HIT[c.kind] || 'hit', side);
  if (c.kind === 'unit') pop(p.x, r.top - 24, '＋ unit', `side-${side}`, 0.05);
  if (c.air || c.artillery) shake(c.air ? 4 : 6);
}

// Shells arcing in from the hills (Viet Minh) or from the guns by the command post (French).
function shells(lane, side, count = 3) {
  const r = lane.getBoundingClientRect(), p = centre(r);
  const guns = side === 'F' ? document.querySelector('.viewport [data-point="claudine"]')?.getBoundingClientRect() : null;
  for (let i = 0; i < count; i++) {
    const start = guns ? centre(guns) : { x: p.x + 380 + i * 40, y: p.y - 520 };
    const end = { x: p.x + (i - (count - 1) / 2) * r.width * 0.28, y: p.y + (i % 2 ? 1 : -1) * r.height * 0.12 };
    const el = piece('shell');
    const peak = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - 220 };
    timeline({ delay: i * 0.16, done: gone(el) })
      .set(el, { left: start.x, top: start.y, xPercent: -50, yPercent: -50 })
      .to(el, { motionPath: { path: [{ x: 0, y: 0 }, { x: peak.x - start.x, y: peak.y - start.y }, { x: end.x - start.x, y: end.y - start.y }], curviness: 1.2, autoRotate: true }, duration: 0.6, ease: 'power1.in' })
      .add(() => { boom(end.x, end.y); scorch(end.x, end.y, 54); if (i === count - 1) { shake(5 + count); punch(count / 3); } })
      .to(el, { opacity: 0, duration: 0.05 });
  }
}
// One explosion: a flash, a ring and flying debris.
function boom(x, y) {
  const flash = piece('flash', '', { left: `${x}px`, top: `${y}px` });
  timeline({ done: gone(flash) }).fromTo(flash, { scale: 0.2, opacity: 1, xPercent: -50, yPercent: -50 }, { scale: 1.6, opacity: 0, duration: 0.45, ease: 'power2.out' });
  smoke(x, y - 8, 64, 0.08);
  sparks(x, y, '#ffd98a', 6, 260, 560);
  if (calm() || !globalThis.Physics2DPlugin) return;
  for (let i = 0; i < (room(7) ? 7 : 2); i++) {
    const bit = piece('debris', '', { left: `${x}px`, top: `${y}px` });
    timeline({ done: gone(bit) }).to(bit, { physics2D: { velocity: 180 + Math.random() * 220, angle: -160 + Math.random() * 140, gravity: 900 }, rotation: Math.random() * 720, opacity: 0, duration: 0.9, ease: 'none' });
  }
}

// Tracers from the defenders up into the attackers.
function tracers(lane, colour = '#ffe7a0') {
  const r = lane.getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const x = r.left + r.width * (0.12 + Math.random() * 0.76), y = r.top + r.height * (0.7 + Math.random() * 0.2);
    const el = piece('tracer', '', { left: `${x}px`, top: `${y}px`, background: `linear-gradient(${colour}, transparent)` });
    timeline({ delay: (i % 5) * 0.07, done: gone(el) }).fromTo(el, { y: 0, opacity: 1, scaleY: 0.4 }, { y: -r.height * 0.55, scaleY: 1, opacity: 0, duration: 0.35, ease: 'power1.in' });
  }
}

// The attackers' stack lunges at the defenders.
function lunge(lane, side) {
  const top = lane.querySelector('.top');
  if (top && !calm()) gsap.fromTo(top, { y: 0 }, { y: lane.offsetHeight * 0.06, duration: 0.12 / speed, yoyo: true, repeat: 3, ease: 'power2.inOut', clearProps: 'transform' });
  const r = lane.getBoundingClientRect();
  const wash = piece('wash', '', { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: side === 'F' ? '#46709c' : '#b4492f' });
  timeline({ done: gone(wash) }).fromTo(wash, { opacity: 0.5 }, { opacity: 0, duration: 0.6, ease: 'power2.out' });
}

// The fight: Attack and Defence count up side by side, the winner grows and the losses fly off.
function fight(lane, f) {
  const r = lane.getBoundingClientRect(), p = centre(r);
  // With the fight shown in the middle (spotlight.js), its sums count up there (owner, 2026-12-29 22:38: the badge
  // over the strongpoint sat off to the right); the losses still fly off the strongpoint.
  const shown = document.querySelector('.spotlight .spot-versus');
  if (shown) { fightScene(shown, lane, f); return; }
  const el = piece('versus', `<span class="atk">0</span><i>vs</i><span class="def">0</span>`, { left: `${p.x}px`, top: `${r.top - 44}px` }); // on top of the strongpoint, not over it
  const atk = el.querySelector('.atk'), def = el.querySelector('.def'), n = { a: 0, d: 0 };
  const won = f.atk > f.def ? atk : f.def > f.atk ? def : null;
  const tl = timeline({ done: gone(el) })
    .fromTo(el, { xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2.5)' })
    .to(n, { a: f.atk, d: f.def, duration: 0.6, ease: 'power1.out', onUpdate: () => { atk.textContent = Math.round(n.a); def.textContent = Math.round(n.d); } });
  if (won) tl.to(won, { scale: 1.45, duration: 0.18, ease: 'back.out(3)' }).to(won === atk ? def : atk, { opacity: 0.35, duration: 0.18 }, '<');
  tl.to(el, { opacity: 0, y: -20, duration: 0.3 }, '+=0.45');
  const big = Math.max(f.toF || 0, f.toV || 0);
  clash(lane, f, 0.95);
  if (f.toF) pop(p.x, r.bottom + 26, `−${f.toF}`, `dmg side-F${f.toF >= 4 ? ' big' : ''}`, 1.0);
  if (f.toV || f.fire) pop(p.x, r.top - 26, `−${(f.toV || 0) + (f.fire || 0)}`, `dmg side-V${(f.toV || 0) + (f.fire || 0) >= 4 ? ' big' : ''}`, 1.1);
  if (big) gsap.delayedCall(1.0 / speed, () => { shake(Math.min(12, 3 + big * 1.4)); punch(Math.min(3, big / 2)); });
}
// The clash when the sums are known: sparks fly from the middle of the front, in the winner's direction, and the loser's
// stack flinches. `at` is when (seconds into the entry).
function clash(lane, f, at) {
  const r = lane.getBoundingClientRect(), p = centre(r);
  gsap.delayedCall(at / speed, () => {
    flashLane(lane, '#fff', Math.min(0.7, 0.3 + 0.08 * Math.max(f.toF || 0, f.toV || 0)));
    sparks(p.x, p.y, '#fff1c2', 6 + Math.min(10, (f.toF || 0) + (f.toV || 0) * 2), 260, 620, [-170, -10]);
    if (f.toF) sparks(p.x, r.bottom - 8, '#9fcaf2', 4, 140, 340, [-170, -10]);
    if (f.toV) sparks(p.x, r.top + 8, '#ff8a6a', 4, 140, 340, [10, 170]);
    if (!calm()) {
      const hurt = f.toF ? lane.querySelector('.bottom, .def') : null;
      if (hurt) gsap.fromTo(hurt, { x: -5 }, { x: 0, duration: 0.5 / speed, ease: 'shake', clearProps: 'transform' });
    }
  });
}

// The detailed fight in the middle card (v0.10, owner 2026-12-30 12:47). Sub-steps, about 4 seconds at normal speed:
//   1 the two stacks come in   2 the attackers advance   3 the defenders' fire (tracers, hit attackers flinch)
//   4 the sums build up part by part (units, Assault card, Works, Reserve, orders), the totals counting up
//   5 the verdict   6 the clash (the stacks slam together, sparks)   7 each hit unit in turn (front unit first): its card
//   flashes, shakes and shows the damage, and a destroyed unit crumbles   8 the cost to each side.
// The log entry carries what it needs: fight.a / fight.d (the parts of each sum) and fight.hits (who took what, in order).
const tag = (card, text, cls) => {
  if (!card) return;
  const el = Object.assign(document.createElement('em'), { className: `hit-tag ${cls}`, textContent: text });
  card.append(el);
  gsap.timeline({ onComplete: () => el.remove() }).timeScale(speed)
    .fromTo(el, { y: 12, opacity: 0, scale: 3 }, { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: 'power4.in' })
    .to(el, { y: -26, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=1.7');
};
// A bolt from one point to another (defensive fire), drawn as a line that grows and fades.
function bolt(a, b, colour) {
  if (!room(1)) return;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const el = piece('bolt', '', { left: `${a.x}px`, top: `${a.y}px`, width: `${len}px`, background: `linear-gradient(90deg, #0000, ${colour})`, rotate: `${Math.atan2(dy, dx)}rad`, transformOrigin: '0 50%' });
  timeline({ done: gone(el) }).fromTo(el, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.14, ease: 'none' }).to(el, { opacity: 0, duration: 0.18 });
}
function fightScene(shown, lane, f) {
  const root = shown.closest('.spotlight');
  const cards = sel => [...root.querySelectorAll(`.spot-row.${sel} .spot-card`)];
  const by = cards('by'), on = cards('on');
  const rowBy = root.querySelector('.spot-row.by'), rowOn = root.querySelector('.spot-row.on');
  const atkEl = shown.querySelector('.atk'), defEl = shown.querySelector('.def'), note = shown.querySelector('small');
  const pa = [...shown.querySelectorAll('.spot-parts .pa span')], pd = [...shown.querySelectorAll('.spot-parts .pd span')];
  const result = root.querySelector('.spot-target');
  const lr = lane.getBoundingClientRect(), lc = centre(lr);
  if (calm()) { if (f.toF) pop(lc.x, lr.bottom + 26, `−${f.toF}`, 'dmg side-F', 0.1); if (f.toV || f.fire) pop(lc.x, lr.top - 26, `−${(f.toV || 0) + (f.fire || 0)}`, 'dmg side-V', 0.1); return; }
  // The CSS entrance animations would fight GSAP over the transforms: GSAP takes over.
  [...by, ...on, rowBy, rowOn, result].forEach(e => { if (e) e.style.animation = 'none'; });
  // Which card each hit lands on: the front unit takes damage first, and a destroyed unit passes it to the next.
  const at = { F: 0, V: 0 }, fire = [], dmg = [];
  for (const h of f.hits || []) {
    const card = (h.side === 'F' ? on : by)[at[h.side]];
    const list = h.fire ? fire : dmg, same = list.find(x => x.card === card && x.h.side === h.side);
    if (same) same.h = { ...same.h, to: h.to }; else list.push({ card, h: { ...h } });
    if (h.to <= 0) at[h.side]++;
  }
  // The running sums: each part adds to its side.
  const nA = Math.max(pa.length, pd.length), sumA = [], sumD = [];
  let ta = 0, td = 0;
  for (let i = 0; i < nA; i++) { ta += Number(pa[i]?.dataset.v || 0); td += Number(pd[i]?.dataset.v || 0); sumA.push(ta); sumD.push(td); }
  atkEl.textContent = '0'; defEl.textContent = '0';
  gsap.set([...pa, ...pd, note, result], { opacity: 0 });
  const n = { a: 0, d: 0 };
  const tl = timeline({});
  // 1 the stacks come in
  tl.fromTo(by, { x: -26, opacity: 0, scale: 0.85 }, { x: 0, opacity: 1, scale: 1, duration: 0.3, stagger: 0.07, ease: 'back.out(1.8)' }, 0)
    .fromTo(on, { x: 26, opacity: 0, scale: 0.85 }, { x: 0, opacity: 1, scale: 1, duration: 0.3, stagger: 0.07, ease: 'back.out(1.8)' }, 0.1)
    .fromTo(shown, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2.5)' }, 0.3);
  // 2 the attackers advance
  let t = 0.75;
  tl.to(rowBy, { x: 14, duration: 0.3, ease: 'power2.in' }, t);
  t += 0.4;
  // 3 the defenders' fire
  if (fire.length) {
    const ms = on.map(c => centre(c.getBoundingClientRect()));
    fire.forEach(({ card, h }, i) => {
      const at0 = t + i * 0.34;
      tl.add(() => {
        const to = card ? centre(card.getBoundingClientRect()) : null;
        if (to) ms.forEach((m, k) => [0, 90].forEach(d => gsap.delayedCall((k * 30 + d) / 1000 / speed, () => bolt(m, { x: to.x + rand(-16, 16), y: to.y + rand(-22, 22) }, '#ffe7a0'))));
        if (to) boom(to.x, to.y);
        const r = card?.getBoundingClientRect(); if (r) sparks(r.left + r.width / 2, r.top + r.height / 2, '#ffe7a0', 5, 120, 300, [-180, 0]);
        tag(card, `−${h.from - h.to}`, 'fire');
        if (h.to <= 0) crumble(card);
      }, at0);
      if (card) tl.fromTo(card, { x: 0 }, { x: -7, duration: 0.1, yoyo: true, repeat: 3, ease: 'power1.inOut' }, at0 + 0.1);
    });
    tl.fromTo(on, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)', duration: 0.3 }, t).to(on, { x: 3, duration: 0.05, yoyo: true, repeat: 5 }, t);
    t += fire.length * 0.34 + 0.4;
  }
  // 4 the sums build up
  tl.add(() => { atkEl.style.opacity = 1; }, t);
  for (let i = 0; i < nA; i++) {
    const at1 = t + i * 0.32;
    if (pa[i]) tl.fromTo(pa[i], { opacity: 0, x: -60, scale: 2 }, { opacity: 1, x: 0, scale: 1, duration: 0.26, ease: 'power4.in' }, at1);
    if (pd[i]) tl.fromTo(pd[i], { opacity: 0, x: 60, scale: 2 }, { opacity: 1, x: 0, scale: 1, duration: 0.26, ease: 'power4.in' }, at1);
    tl.fromTo([atkEl, defEl], { scale: 1.3 }, { scale: 1, duration: 0.24, ease: 'power2.out', immediateRender: false }, at1 + 0.24);
    tl.to(n, { a: sumA[i], d: sumD[i], duration: 0.28, ease: 'power1.out', onUpdate: () => { atkEl.textContent = Math.round(n.a); defEl.textContent = Math.round(n.d); } }, at1);
  }
  t += nA * 0.32 + 0.25;
  // 5 the verdict
  const won = f.atk > f.def ? atkEl : f.def > f.atk ? defEl : null;
  tl.to(note, { opacity: 0.9, duration: 0.2 }, t);
  if (won) tl.to(won, { scale: 1.35, duration: 0.18, ease: 'back.out(3)' }, t).to(won === atkEl ? defEl : atkEl, { opacity: 0.4, duration: 0.18 }, t);
  // The verdict slams over the fight.
  tl.add(() => {
    const r = shown.getBoundingClientRect(), x = r.left + r.width / 2, y = rowBy.getBoundingClientRect().top + rowBy.offsetHeight / 2;
    const margin = Math.abs(f.atk - f.def), side = f.atk > f.def ? 'V' : 'F';
    const stamp = piece(`stamp verdict side-${side}`, f.atk > f.def ? `Breakthrough +${margin}` : f.def > f.atk ? `Held +${margin}` : 'Deadlock', { left: `${x}px`, top: `${y}px` });
    timeline({ done: gone(stamp) })
      .fromTo(stamp, { xPercent: -50, yPercent: -50, scale: 4, rotation: -18, opacity: 0 }, { scale: 1, rotation: -6, opacity: 1, duration: 0.3, ease: 'power4.in' })
      .add(() => { shake(10); punch(2); ring(x, y, '#fff', 320); ring(x, y, COLOUR[side], 480); sparks(x, y, COLOUR[side], 22, 320, 720, [-180, 180]); })
      .to(stamp, { scale: 1.08, duration: 1.2, ease: 'none' })
      .to(stamp, { opacity: 0, y: -50, duration: 0.35 });
  }, t);
  t += 1.1;
  // 6 the clash
  tl.to(rowBy, { x: 34, duration: 0.1, ease: 'power3.in' }, t).to(rowBy, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.4)' }, t + 0.1);
  tl.add(() => {
    const a = rowBy.getBoundingClientRect(), b = rowOn.getBoundingClientRect(), mid = { x: (a.right + b.left) / 2, y: (a.top + a.bottom) / 2 };
    ring(mid.x, mid.y, '#fff', 220); boom(mid.x, mid.y); boom(mid.x, mid.y - 46); boom(mid.x, mid.y + 46); sparks(mid.x, mid.y, '#fff1c2', 18, 260, 660, [-180, 180]); shake(9); punch(2);
    clash(lane, f, 0);
  }, t + 0.1);
  t += 0.7;
  // 7 every hit unit in turn
  dmg.forEach(({ card, h }, i) => {
    const at2 = t + i * 0.36;
    tl.add(() => {
      const r = card?.getBoundingClientRect();
      if (r) sparks(r.left + r.width / 2, r.top + r.height / 2, h.side === 'F' ? '#9fcaf2' : '#ff8a6a', 6, 120, 320, [-180, 0]);
      tag(card, h.to <= 0 ? `✖ −${h.from}` : `−${h.from - h.to}`, h.to <= 0 ? 'dead' : 'dmg');
      if (h.to <= 0) { crumble(card); if (r) { boom(r.left + r.width / 2, r.top + r.height / 2); shake(6); } }
    }, at2);
    if (card) tl.fromTo(card, { filter: 'brightness(2.2) saturate(2)' }, { filter: 'brightness(1) saturate(1)', duration: 0.35 }, at2).fromTo(card, { x: -5 }, { x: 0, duration: 0.35, ease: 'shake' }, at2);
  });
  t += dmg.length * 0.36 + 0.2;
  // 8 what it cost
  const toV = (f.toV || 0) + (f.fire || 0);
  tl.add(() => {
    const big = Math.max(f.toF || 0, toV);
    if (big) { shake(Math.min(12, 3 + big * 1.4)); punch(Math.min(3, big / 2)); flashLane(lane, '#ffd98a', 0.6); sparks(lc.x, lc.y, '#fff1c2', 12, 220, 520, [-180, 0]); smoke(lc.x, lr.bottom - 6, 90); }
  }, t);
  if (result) tl.fromTo(result, { opacity: 0, scale: 2 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power4.in' }, t);
}
// A destroyed unit's card crumbles: it greys, tilts and sinks away.
function crumble(card) {
  if (!card) return;
  gsap.to(card, { filter: 'grayscale(1) brightness(0.55)', rotation: rand(-9, 9), y: 10, opacity: 0.35, scale: 0.9, duration: 0.5 / speed, delay: 0.15 / speed, ease: 'power2.in' });
}

// ---- The player's card plays (v0.10, owner 2026-12-30 13:03): about 2 seconds, in three beats ----
//   1 the card lifts out of the hand and flies to the top centre   2 a panel there plays a little scene for the kind of
//   card (planes, shells, rockets, a march, parachutes, a dig) over its art, with its name and effect
//   3 the strike leaves the panel as a bolt of light and lands on the target, where the usual effect plays.
// A click or Esc rushes it. Turn it off in Game > Replay > "Animate my card plays".
const STRIKE_KEY = 'voi-strike';
export const strikeOn = () => { try { return localStorage.getItem(STRIKE_KEY) !== 'off'; } catch { return true; } };
export const setStrikeOn = on => { try { localStorage.setItem(STRIKE_KEY, on ? 'on' : 'off'); } catch { /* private window */ } };
const SCENE = {
  napalm: 'plane', b26: 'plane', bearcat: 'plane', oncall: 'plane', guns105: 'shell', counterbty: 'shell', barrage: 'shell', mountain: 'shell',
  katyusha: 'rocket', airlift: 'chute', nightdrop: 'chute', paradrop: 'chute', medevac: 'chute', flight: 'plane', shootdown: 'plane', flak: 'rocket',
  zigzag: 'dig', tunnel: 'dig', sapper: 'dig', porters: 'dig', dumps: 'dig', wire: 'dig', dugouts: 'dig', mines: 'dig',
};
// Painted card scenes (scenes/) are on hold: every card uses the simple strike panel over its card art.
const SCENES = {};
let live = null; // the strike now playing, so a new one (or a click) can rush it
export function rushStrike() { if (live) { live.timeScale(7); } }
addEventListener('pointerdown', () => rushStrike(), true);
addEventListener('keydown', e => { if (e.key === 'Escape') rushStrike(); }, true);

// The little scene over the card's art: items thrown across a 100 x 100 box with gsap.
function sceneOf(kind, box, tl, t0) {
  const add = (html, cls = '') => { const el = Object.assign(document.createElement('i'), { className: `sc ${cls}`, innerHTML: html }); box.append(el); return el; };
  if (kind === 'plane') {
    const pl = add('✈', 'plane');
    tl.fromTo(pl, { left: '-18%', top: '18%', opacity: 1 }, { left: '112%', duration: 0.9, ease: 'none' }, t0);
    for (let i = 0; i < 4; i++) { const b = add('', 'bomb'); tl.fromTo(b, { left: `${22 + i * 16}%`, top: '24%', opacity: 0 }, { top: '88%', opacity: 1, duration: 0.3, ease: 'power2.in' }, t0 + 0.15 + i * 0.12).to(b, { opacity: 0, duration: 0.05 }); }
  } else if (kind === 'shell') {
    for (let i = 0; i < 4; i++) { const sh = add('', 'shell'); tl.fromTo(sh, { left: `${8 + i * 6}%`, top: '70%', opacity: 1 }, { left: `${60 + i * 9}%`, top: '78%', duration: 0.6, ease: 'none', keyframes: { top: ['70%', '8%', '80%'] } }, t0 + i * 0.12).to(sh, { opacity: 0, duration: 0.04 }); const f = add('', 'flashbox'); tl.fromTo(f, { left: `${60 + i * 9}%`, top: '78%', opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.2, duration: 0.12 }, t0 + 0.55 + i * 0.12).to(f, { opacity: 0, duration: 0.2 }); }
  } else if (kind === 'rocket') {
    for (let i = 0; i < 6; i++) { const r = add('', 'rocket'); tl.fromTo(r, { left: `${12 + i * 14}%`, top: '-10%', opacity: 1 }, { top: '86%', left: `${6 + i * 14}%`, duration: 0.45, ease: 'power1.in' }, t0 + i * 0.07).to(r, { opacity: 0, duration: 0.04 }); const f = add('', 'flashbox'); tl.fromTo(f, { left: `${6 + i * 14}%`, top: '86%', opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.1, duration: 0.1 }, t0 + 0.42 + i * 0.07).to(f, { opacity: 0, duration: 0.2 }); }
  } else if (kind === 'chute') {
    const pl = add('✈', 'plane'); tl.fromTo(pl, { left: '-18%', top: '10%' }, { left: '112%', duration: 0.8, ease: 'none' }, t0);
    for (let i = 0; i < 5; i++) { const c = add('🪂', 'chute'); tl.fromTo(c, { left: `${14 + i * 17}%`, top: '14%', opacity: 0, scale: 0.5 }, { top: '66%', opacity: 1, scale: 1, duration: 0.8, ease: 'sine.out' }, t0 + 0.12 + i * 0.1).to(c, { opacity: 0, duration: 0.15 }); }
  } else if (kind === 'dig') {
    const z = add('', 'zig'); tl.fromTo(z, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.8, ease: 'power1.inOut' }, t0);
    for (let i = 0; i < 4; i++) { const pf = add('', 'puffbox'); tl.fromTo(pf, { left: `${14 + i * 22}%`, top: '72%', opacity: 0.8, scale: 0.3 }, { opacity: 0, scale: 1.4, top: '58%', duration: 0.5 }, t0 + 0.12 + i * 0.16); }
  } else if (kind === 'march') {
    for (let i = 0; i < 5; i++) { const c = add('➤', 'chev'); tl.fromTo(c, { left: '-10%', top: `${30 + (i % 3) * 18}%`, opacity: 0 }, { left: '110%', opacity: 1, duration: 0.8, ease: 'power1.inOut' }, t0 + i * 0.09).to(c, { opacity: 0, duration: 0.1 }, '>-0.1'); }
  } else {
    const r = add('', 'seal'); tl.fromTo(r, { scale: 0.2, opacity: 1 }, { scale: 1.4, opacity: 0, duration: 0.7, ease: 'power2.out', repeat: 1 }, t0);
  }
}

// Returns true if it took over the flight (otherwise the caller flies the card the plain way).
let liveHit = null;
export function strikePlay({ from, html, to, id, side, onHit }) {
  const c = CARDS[id];
  if (!ok || calm() || !c || !to || !strikeOn()) return false;
  const lane = to.closest?.('.lane'), tr = to.getBoundingClientRect();
  if (!tr.width) return false;
  if (liveHit) { const h = liveHit; liveHit = null; h(); }
  if (live) live.progress(1);
  const kind = SCENE[id] || (c.kind === 'unit' ? 'march' : 'seal');
  const place = lane ? POINTS.find(p => p.id === lane.dataset.point)?.name : '';
  const hud = document.querySelector('#hud')?.getBoundingClientRect();
  const panelTop = (hud ? hud.bottom : 90) + 16, cx = innerWidth / 2;
  const full = SCENES[id];
  const panel = piece(`strike side-${side}`, (full ? '<div class="strike-art"><div class="strike-full"></div></div>' : `<div class="strike-art">${c.art ? `<img src="src/art/${c.art}.webp" alt="">` : ''}<div class="strike-scene"></div></div>`)
    + `<div class="strike-text"><b>${c.name}</b><span>${c.text}</span>${place ? `<small>▼ ${place}</small>` : ''}</div>`, { left: `${cx}px`, top: `${panelTop}px` });
  const box = panel.querySelector('.strike-scene'), img = panel.querySelector('img');
  const a = from ? centre(from) : { x: cx, y: side === 'V' ? -120 : innerHeight + 100 }, w = from?.width || 150;
  const ghost = piece('fly', html || mini(id), { left: `${a.x}px`, top: `${a.y}px`, width: `${w}px` });
  let hit = false;
  const fire = () => { if (hit) return; hit = true; if (liveHit === fire) liveHit = null; if (onHit) onHit(); else { land(to, c, side); if (lane) flourish(id, lane, side); } };
  const tl = timeline({ done: () => { fire(); gone([panel, ghost])(); if (live === tl) live = null; } });
  live = tl; liveHit = fire;
  gsap.set(panel, { xPercent: -50, opacity: 0 });
  // 1 the card lifts out of the hand and flies to the top centre
  tl.set(ghost, { xPercent: -50, yPercent: -50 })
    .to(ghost, { y: -26, scale: 1.1, rotation: -5, duration: 0.14, ease: 'power2.out' })
    .to(ghost, { x: cx - a.x, y: panelTop + 60 - a.y, scale: 0.9, rotation: 0, duration: 0.3, ease: 'power2.inOut' })
    // 2 the panel opens where the card arrived, and the scene plays over the art
    .fromTo(panel, { opacity: 0, y: -14, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: 'back.out(2.2)' }, '-=0.08')
    .to(ghost, { opacity: 0, scale: 0.6, duration: 0.12 }, '<');
  if (img) tl.fromTo(img, { scale: 1 }, { scale: 1.12, duration: 1.3, ease: 'none' }, '<');
  const t0 = tl.duration();
  if (full) {
    const root = panel.querySelector('.strike-full'), draw = full.mount(root), clock = { ms: 0 };
    root.style.scale = root.parentElement.clientWidth / 400; // the scene is drawn 400 wide; narrow screens shrink it
    draw(0);
    tl.to(clock, { ms: 2999, duration: 3, ease: 'none', onUpdate: () => draw(clock.ms) }, t0);
  } else sceneOf(kind, box, tl, t0);
  // 3 the strike leaves the panel and lands
  const hitAt = t0 + (full ? 1.35 : 0.95), closeAt = full ? t0 + 2.85 : hitAt + 0.3;
  tl.add(() => {
    const p = panel.getBoundingClientRect(), a2 = { x: p.left + p.width / 2, y: p.bottom }, b2 = centre(to.getBoundingClientRect());
    bolt(a2, b2, side === 'V' ? '#ff8a6a' : '#9fcaf2'); sparks(a2.x, a2.y, '#fff1c2', 8, 160, 380, [20, 160]);
  }, hitAt)
    .to(panel, { filter: 'brightness(1.6)', duration: 0.08, yoyo: true, repeat: 1 }, hitAt)
    .add(fire, hitAt + 0.16)
    .to(panel, { opacity: 0, y: -16, duration: 0.25 }, closeAt);
  return true;
}

// A position changes hands: the flag drops in, a stamp slams down, dust, and the card flips to its new colours.
function capture(lane, side) {
  const r = lane.getBoundingClientRect(), p = centre(r);
  if (!calm()) gsap.fromTo(lane, { rotationY: 90, transformPerspective: 900 }, { rotationY: 0, duration: 0.7 / speed, ease: 'back.out(1.6)', clearProps: 'transform' });
  const flag = piece(`flag side-${side}`, '⚑', { left: `${p.x}px`, top: `${r.top}px` });
  timeline({ done: gone(flag) })
    .fromTo(flag, { xPercent: -50, yPercent: -100, y: -160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'bounce.out' })
    .to(flag, { opacity: 0, duration: 0.4 }, '+=0.9');
  const stamp = piece(`stamp side-${side}`, side === 'V' ? 'Captured' : 'Retaken', { left: `${p.x}px`, top: `${p.y}px` });
  timeline({ delay: 0.3, done: gone(stamp) })
    .fromTo(stamp, { xPercent: -50, yPercent: -50, scale: 2.6, rotation: -16, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: 0.28, ease: 'power4.in' })
    .add(() => shake(9))
    .to(stamp, { opacity: 0, scale: 1.1, duration: 0.4 }, '+=0.9');
  ring(p.x, p.y, COLOUR[side], r.width * 1.6);
  gsap.delayedCall(0.3 / speed, () => { ring(p.x, p.y, '#fff', r.width * 1.1); sparks(p.x, p.y, COLOUR[side], 14, 220, 520, [-180, 0]); smoke(p.x, r.bottom - 6, 80); smoke(p.x - r.width * 0.25, r.bottom - 6, 60, 0.1); punch(2); flashLane(lane, COLOUR[side], 0.4); });
}

// An air drop: a transport crosses the window and the parachutes drift down, swaying.
function drop() {
  const port = document.querySelector('.viewport')?.getBoundingClientRect();
  if (!port) return;
  const y = port.top + port.height * 0.18;
  const plane = piece('plane', '✈', { left: `${port.left - 60}px`, top: `${y}px` });
  timeline({ done: gone(plane) }).to(plane, { x: port.width + 120, duration: 1.4, ease: 'none' });
  for (let i = 0; i < 7; i++) {
    const x = port.left + port.width * (0.2 + i * 0.1);
    const chute = piece('chute', '🪂', { left: `${x}px`, top: `${y}px` });
    const tl = timeline({ delay: 0.15 + i * 0.13, done: gone(chute) })
      .fromTo(chute, { y: 0, opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.2 })
      .to(chute, { y: port.height * (0.35 + Math.random() * 0.2), duration: 1.3, ease: 'sine.in' }, '<')
      .to(chute, { opacity: 0, duration: 0.3 });
    if (!calm()) tl.to(chute, { x: 18, rotation: 8, duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0.2);
  }
}

// A sap dug towards the wire: a zigzag drawn in, with puffs of earth.
function dig(lane, side) {
  const r = lane.getBoundingClientRect();
  const w = r.width * 0.8, y = side === 'F' ? r.bottom - 14 : r.top + 18;
  const el = piece('sap', `<svg width="${w}" height="16" viewBox="0 0 ${w} 16"><path d="${Array.from({ length: 9 }, (_, i) => `${i ? 'L' : 'M'}${(i * w / 8).toFixed(1)} ${i % 2 ? 2 : 14}`).join('')}" pathLength="1"/></svg>`,
    { left: `${r.left + r.width * 0.1}px`, top: `${y}px` });
  const path = el.querySelector('path');
  timeline({ done: gone(el) })
    .fromTo(path, { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'power1.inOut' })
    .to(el, { opacity: 0, duration: 0.4 }, '+=0.6');
  for (let i = 0; i < 4; i++) {
    const puff = piece('puff', '', { left: `${r.left + r.width * (0.15 + i * 0.22)}px`, top: `${y}px` });
    timeline({ delay: 0.12 + i * 0.15, done: gone(puff) }).fromTo(puff, { scale: 0.2, opacity: 0.8, xPercent: -50, yPercent: -50 }, { scale: 1.4, y: -14, opacity: 0, duration: 0.6, ease: 'power1.out' });
  }
}

// Units on the move: chevrons sweep across.
function march(lane, side) {
  const r = lane.getBoundingClientRect();
  for (let i = 0; i < 4; i++) {
    const el = piece(`chev side-${side}`, '➤', { left: `${r.left}px`, top: `${r.top + r.height * 0.45}px` });
    timeline({ delay: i * 0.1, done: gone(el) })
      .fromTo(el, { x: -20, opacity: 0, yPercent: -50 }, { x: r.width * 0.5, opacity: 1, duration: 0.35, ease: 'power1.out' })
      .to(el, { x: r.width + 20, opacity: 0, duration: 0.35, ease: 'power1.in' });
  }
}

// Healing: green crosses rise.
function heal(lane) {
  const r = lane.getBoundingClientRect();
  for (let i = 0; i < 4; i++) pop(r.left + r.width * (0.2 + i * 0.2), r.bottom - r.height * 0.25, '✚', 'heal', i * 0.1);
}

// ---- Every other step gets something too (owner, 2026-12-29 22:36): commits, draws, the siege, and a fallback. ----
const laneOf = id => document.querySelector(`.viewport [data-point="${id}"]`);
const frontLane = name => {
  const f = Object.values(FRONTS).find(x => x.name === name);
  return f && (f.pos.map(laneOf).find(l => l && !l.classList.contains('fall')) || laneOf(f.pos.at(-1)));
};
const onScreen = el => { const r = el?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
const back = side => `<div class="mini back ${side === 'V' ? 'v' : 'f'}"><span>✠</span></div>`;
// A face-down card from its side's edge of the screen to a strongpoint (or, with no strongpoint, into the camp).
function faceDown(to, side, delay = 0, label = '') {
  const t = to?.getBoundingClientRect();
  const b = t ? centre(t) : { x: innerWidth * 0.5, y: innerHeight * 0.45 };
  const a = { x: side === 'V' ? innerWidth + 80 : -80, y: side === 'V' ? innerHeight * 0.2 : innerHeight * 0.75 };
  const el = piece('fly', back(side), { left: `${a.x}px`, top: `${a.y}px`, width: '90px' });
  const tl = timeline({ delay, done: gone(el) })
    .set(el, { xPercent: -50, yPercent: -50, rotation: side === 'V' ? -20 : 20 })
    .to(el, { motionPath: { path: [{ x: 0, y: 0 }, { x: (b.x - a.x) / 2, y: Math.min(0, b.y - a.y) - 140 }, { x: b.x - a.x, y: b.y - a.y }], curviness: 1.3 }, rotation: 0, duration: calm() ? 0.01 : 0.6, ease: 'power2.inOut' })
    .add(() => { ring(b.x, b.y, COLOUR[side], 110); if (to) thump(to, 0.04); if (label) pop(b.x, b.y - 40, label, `side-${side}`); })
    .to(el, { scale: 0.6, opacity: 0, duration: 0.3 });
  return tl;
}
// A headline across the top of the map: for steps that happen everywhere at once.
function headline(text, side, big = false) {
  const port = document.querySelector('.viewport')?.getBoundingClientRect() || { left: 0, width: innerWidth, top: 80 };
  const el = piece(`headline side-${side || 'n'}${big ? ' big' : ''}`, text, { left: `${port.left + port.width / 2}px`, top: `${port.top + 70}px` });
  timeline({ done: gone(el) })
    .fromTo(el, { xPercent: -50, yPercent: -50, y: -30, opacity: 0, scale: big ? 1.6 : 1.1 }, { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' })
    .to(el, { opacity: 0, y: -16, duration: 0.35 }, '+=1.7');
  if (big) shake(5);
}
function others(entry) {
  const d = entry.data || {}, text = entry.text;
  const side = d.side || (/^The Viet Minh|Viet Minh/.test(text) ? 'V' : 'F');
  if (entry.phase === 'Commit' && side === 'V') {
    if (/hold back/.test(text)) { headline('The Viet Minh hold back: no assault this turn', 'V'); return true; }
    const on = (text.match(/Assault cards on ([^.]+)\./)?.[1] || '').split(', ').filter(Boolean);
    const main = text.match(/Main assault: ([^.]+)\./)?.[1];
    on.forEach((name, i) => faceDown(frontLane(name), 'V', i * 0.18, name === main ? '⚑ Main' : ''));
    headline(`${on.length} Assault card${on.length === 1 ? '' : 's'} committed${main ? ` · main assault: ${main}` : ''}`, 'V');
    return true;
  }
  if (entry.phase === 'Commit' && side === 'F') {
    const n = Number(text.match(/commit (\d+)/)?.[1] || 0);
    for (let i = 0; i < n; i++) faceDown(laneOf('claudine'), 'F', i * 0.18);
    headline(n ? `${n} Reserve card${n === 1 ? '' : 's'} placed, face down` : 'No Reserve cards', 'F');
    return true;
  }
  if (entry.phase === 'Draw') {
    const names = (text.match(/keep (.+)\./)?.[1] || '').split(' and ').filter(x => x && x !== 'nothing');
    const ids = names.map(n => Object.keys(CARDS).find(id => CARDS[id].name === n)).filter(Boolean);
    ids.forEach((id, i) => {
      const el = piece('fly', mini(id), { left: `${innerWidth / 2 + (i - (ids.length - 1) / 2) * 170}px`, top: `${innerHeight + 120}px`, width: '150px' });
      timeline({ delay: i * 0.15, done: gone(el) })
        .set(el, { xPercent: -50, yPercent: -50 })
        .to(el, { y: -innerHeight * 0.45, rotation: (i - 0.5) * 6, duration: 0.5, ease: 'back.out(1.4)' })
        .to(el, { y: 0, opacity: 0, scale: 0.7, duration: 0.45, ease: 'power2.in' }, '+=0.6');
    });
    headline(ids.length ? `${side === 'F' ? 'The French' : 'The Viet Minh'} draw ${names.join(' and ')}` : 'Nothing drawn', side);
    return true;
  }
  if (entry.phase === 'Supply' && /Siege level/.test(text)) {
    headline(`💣 ${text.split(':')[0]}`, 'V', true);
    const box = document.querySelector('#hud .sky-stat');
    if (box && !calm()) gsap.fromTo(box, { scale: 1.12, filter: 'brightness(1.6)' }, { scale: 1, filter: 'brightness(1)', duration: 0.8 / speed, ease: 'elastic.out(1, 0.4)', clearProps: 'transform,filter' });
    return true;
  }
  // Anything else: its first words as a headline, so no step passes without a sign.
  headline(text.split(/[.:]/)[0].slice(0, 90), side);
  return true;
}

// Every animated step also says in words what is happening (owner, 2026-12-29 22:53), just above the strongpoint (or
// at the top of the map), unless the card in the middle already says it. A card the words name is shown with them.
const short = text => {
  let first = text.replace(/\s+/g, ' ').replace(/ \([^)]*\)/g, '').split(/(?<=[.!?])\s/)[0];
  const head = first.split(/[:;]/)[0];
  if (first.length > 60 && head.length >= 24) first = head;
  return first.length > 70 ? `${first.slice(0, 68).replace(/\s+\S*$/, '')}…` : first;
};
const named = text => {
  let best = null;
  for (const [id, c] of Object.entries(CARDS)) if (c.count !== 0 && text.includes(c.name) && (!best || c.name.length > CARDS[best].name.length)) best = id;
  return best;
};
function caption(lane, entry, side) {
  const id = entry.data?.card || named(entry.text);
  const r = lane?.getBoundingClientRect();
  const port = document.querySelector('.viewport')?.getBoundingClientRect() || { left: 0, top: 80, width: innerWidth };
  const x = r && onScreen(lane) ? r.left + r.width / 2 : port.left + port.width / 2;
  const y = r && onScreen(lane) ? Math.max(port.top + 40, r.top - 64) : port.top + 70;
  const art = id && CARDS[id]?.art ? `<img src="src/art/${CARDS[id].art}.webp" alt="">` : '';
  const el = piece(`caption side-${side || 'n'}${art ? ' with-card' : ''}`, `${art}<span>${short(entry.text)}</span>`, { left: `${x}px`, top: `${y}px` });
  timeline({ done: gone(el) })
    .fromTo(el, { xPercent: -50, yPercent: -100, y: 12, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' })
    .to(el, { opacity: 0, y: -10, duration: 0.3 }, '+=2.1');
}

// Extra show for particular cards (v0.10): flames for napalm, a plane pass for the air raids, a rocket volley, a mine burst.
function flourish(card, lane, side) {
  const r = lane.getBoundingClientRect(), p = centre(r);
  if (card === 'napalm') {
    for (let i = 0; i < 9; i++) {
      if (!room(1)) break;
      const el = piece('flame', '🔥', { left: `${r.left + r.width * (0.05 + i * 0.11)}px`, top: `${r.bottom - 6}px` });
      timeline({ delay: 0.25 + i * 0.07, done: gone(el) }).fromTo(el, { xPercent: -50, yPercent: -100, scale: 0.3, opacity: 0 }, { scale: rand(1, 1.5), y: -r.height * rand(0.3, 0.7), opacity: 1, duration: 0.35, ease: 'power2.out' }).to(el, { opacity: 0, y: '-=30', duration: 0.5 }, '+=0.35');
    }
    flashLane(lane, '#ff8a2a', 0.45); shake(8); punch(2);
  } else if (card === 'b26' || card === 'bearcat') {
    const y = r.top - 60, plane = piece('plane', '✈', { left: `${r.left - 80}px`, top: `${y}px` });
    timeline({ done: gone(plane) }).to(plane, { x: r.width + 160, duration: 0.7 / (card === 'bearcat' ? 1.4 : 1), ease: 'none' });
    const bombs = card === 'b26' ? 4 : 2;
    for (let i = 0; i < bombs; i++) {
      const x = r.left + r.width * (0.2 + i * (0.6 / Math.max(1, bombs - 1))), b = piece('bomb', '', { left: `${x}px`, top: `${y}px` });
      timeline({ delay: 0.15 + i * 0.12, done: gone(b) }).to(b, { y: r.height * 0.55 + 60, duration: 0.3, ease: 'power2.in' }).add(() => { boom(x, r.top + r.height * 0.55); }).to(b, { opacity: 0, duration: 0.05 });
    }
    gsap.delayedCall(0.6 / speed, () => { shake(9); punch(2); });
  } else if (card === 'katyusha') {
    for (let i = 0; i < 6; i++) {
      const x = r.left + r.width * (0.1 + i * 0.16), el = piece('rocket', '', { left: `${x + 120}px`, top: `${r.top - 380}px` });
      timeline({ delay: i * 0.08, done: gone(el) }).to(el, { x: -120, y: 380 + r.height * 0.4, duration: 0.5, ease: 'power1.in' }).add(() => boom(x, r.top + r.height * 0.4)).to(el, { opacity: 0, duration: 0.04 });
    }
  } else if (card === 'mines') {
    boom(p.x, p.y); sparks(p.x, p.y, '#ffb347', 10, 200, 460, [-180, 0]); shake(6);
  } else if (card === 'flak') {
    tracers(lane, '#ffe7a0'); sparks(p.x, r.top, '#ffe7a0', 6, 200, 420, [-150, -30]);
  }
}

// Plays the animation for one log entry over its strongpoint. Returns true if it drew something.
export function playEntry(entry, lane) {
  if (!ok) return false;
  const { fx, side, fight: f, n, unit, card } = entry.data || {};
  if (fx === 'drop') { drop(); caption(null, entry, side); return true; }
  if (!lane || (!fx && !card)) return others(entry);
  // A card the computer played (or yours, in playback) comes in from its side's edge of the screen.
  // When the card is shown big in the middle (spotlight.js), that card swings in instead.
  const shown = document.querySelector('.spotlight');
  if (shown && !calm()) gsap.fromTo(shown.querySelector('.spot-stage') || shown, { y: side === 'V' ? -260 : 260, rotation: side === 'V' ? -10 : 10, scale: 0.6, opacity: 0 },
    { y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.5 / speed, ease: 'back.out(1.8)', clearProps: 'transform,opacity' });
  else if (card && entry.phase === 'Plan') {
    const sd = side || CARDS[card]?.side;
    if (strikePlay({ to: lane, id: card, side: sd, onHit: () => effects(entry, lane) })) return true;
    flyCard({ to: lane, id: card, side: sd });
  }
  return effects(entry, lane);
}

function effects(entry, lane) {
  const { fx, side, fight: f, n, unit, card } = entry.data || {};
  switch (fx) {
    case 'shell': shells(lane, side === 'F' || entry.data.guns ? 'F' : 'V', card === 'barrage' ? 5 : card === 'guns105' ? 4 : 3); break;
    case 'fire': tracers(lane); burst(lane, 'fire', side); break;
    case 'assault': lunge(lane, side); burst(lane, 'assault', side); if (f) fight(lane, f); break;
    case 'capture': capture(lane, side || 'V'); burst(lane, 'capture', side); break;
    case 'dig': dig(lane, side); break;
    case 'march': march(lane, side); break;
    case 'heal': heal(lane); break;
    case 'hit': lunge(lane, side === 'F' ? 'V' : 'F'); burst(lane, 'hit', side); shake(4); break;
    case 'warn': { const p = centre(lane.getBoundingClientRect()); pop(p.x, p.y, '⚠', 'warn'); break; }
    default: if (!card) return others(entry);
  }
  if (card) flourish(card, lane, side);
  if (!document.querySelector('.spotlight')) {
    caption(lane, entry, side);
    // A step that comes from a card named in its words, with no card of its own: that card flies in too.
    const id = !card && entry.phase === 'Plan' ? named(entry.text) : null;
    if (id) flyCard({ to: lane, id, side: CARDS[id].side });
  }
  if (n !== undefined && unit && !f) { const r = lane.getBoundingClientRect(); pop(r.left + r.width / 2, r.top - 26, `−${n}<small>${unit}</small>`, 'dmg', 0.5); }
  return true;
}

// Runs one of each kind of animation off screen, so GSAP and the browser have everything ready (title screen).
export function warmUp() {
  if (!ok) return Promise.resolve();
  return new Promise(done => {
    const el = piece('pop', '0', { left: '-200px', top: '-200px' });
    const ring = piece('ring', '', { left: '-200px', top: '-200px', width: '40px', height: '40px' });
    gsap.timeline({ onComplete: () => { el.remove(); ring.remove(); done(); } })
      .to(el, { motionPath: { path: [{ x: 0, y: 0 }, { x: 20, y: -20 }, { x: 40, y: 0 }], curviness: 1.4 }, duration: 0.05 })
      .to(ring, { scale: 1.2, opacity: 0, duration: 0.05, ease: 'shake' })
      .to(el, globalThis.Physics2DPlugin ? { physics2D: { velocity: 10, angle: -90, gravity: 100 }, duration: 0.05 } : { x: 1, duration: 0.05 });
  });
}
