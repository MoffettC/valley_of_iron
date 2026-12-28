// Rough simulator of the rebuild rules draft (2026-12-27), to test unit Strength/HP. Not the game.
const FRONTS = {
  gabrielle: { line: 'outer', pos: ['gabrielle'] }, annemarie: { line: 'outer', pos: ['annemarie'] }, beatrice: { line: 'outer', pos: ['beatrice'] },
  huguette: { line: 'inner', pos: ['huguette6', 'huguette1'] }, dominique: { line: 'inner', pos: ['dominique2', 'dominique1', 'dominique3'] },
  eliane: { line: 'inner', pos: ['eliane1', 'eliane2', 'eliane4'] }, claudine: { line: 'hq', pos: ['claudine5', 'claudine1'] },
  isabelle: { line: 'cut', pos: ['isabelle5', 'isabelle1'] },
};
const OPENS = { huguette: ['gabrielle', 'annemarie'], dominique: ['gabrielle', 'beatrice'], eliane: ['beatrice'] };
const VALUE = { outer: 1, inner: 2, cut: 2, hq: 0 };
export const ORD0 = { // [winner, attackBonus, defenceBonus, extra]
  wave: { stand: [0, 4], cover: [4, 0], counter: ['even'] },
  bombard: { stand: [2, 0, 'works'], cover: [0, 0], counter: [0, 2] },
  infil: { stand: [0, 0], cover: [0, 2, 'nocard'], counter: [2, 0, 'noworks'] },
};
export const OCOST0 = { wave: 0, bombard: 2, infil: 1, stand: 1, cover: 0, counter: 0 };
const rnd = (r) => r();
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, w) => { const s = Object.values(w).reduce((a, b) => a + b, 0); let x = r() * s; for (const [k, v] of Object.entries(w)) { if ((x -= v) < 0) return k; } return Object.keys(w)[0]; };

export function play(U, opt = {}, seed = 1) {
  const ORD = opt.ord ?? ORD0, OCOST = opt.ocost ?? OCOST0;
  const r = mulberry(seed), T = opt.turns ?? 12, target = opt.target ?? 13;
  const TV = opt.track ?? { pos: { outer: 1, inner: 2, cut: 2, hq: 3 }, fkill: 1, vkill: 2, quiet: 2, start: -10, vlimit: 12, flimit: 99 }; let track = TV.start ?? 0;
  const mk = (type) => ({ type, s: U[type].s, hp: U[type].hp, max: U[type].hp });
  // positions
  const P = {}; for (const [f, d] of Object.entries(FRONTS)) d.pos.forEach((id, i) => P[id] = { id, front: f, i, owner: 'F', works: opt.works0 ?? 2, units: [], since: -9 });
  const garrison = opt.garrison ?? { gabrielle: ['col', 'col'], annemarie: ['col'], beatrice: ['leg', 'col'], huguette6: ['col'], huguette1: ['leg'],
    dominique2: ['col'], dominique1: ['col'], dominique3: ['leg'], eliane1: ['col'], eliane2: ['para'], eliane4: ['col'], claudine5: ['leg'], claudine1: ['para', 'tank'], isabelle5: ['col'], isabelle1: ['leg'] };
  for (const [id, us] of Object.entries(garrison)) P[id].units = us.map(mk);
  const V = {}; for (const f in FRONTS) V[f] = [];
  const open = opt.opening ?? ['beatrice', 'gabrielle', 'annemarie'].at(Math.floor(r() * 3));
  const others = ['beatrice', 'gabrielle', 'annemarie'].filter(f => f !== open);
  [open, open, open, others[0], others[1], 'isabelle'].forEach(f => V[f].push(mk('reg')));
  P[FRONTS[open].pos[0]].works = Math.max(0, (opt.works0 ?? 2) - 1);
  if (opt.holdOuter) { const p = P[FRONTS[open].pos[0]]; for (const id of ['claudine1', 'eliane2']) if (P[id].units.length > 1) p.units.push(P[id].units.shift()); }
  const st = { opening: FRONTS[open].pos[0], ammo: opt.ammo0 ?? 6, sup: 0, fights: 0, flost: 0, vlost: 0, falls: 0, turnFell: [], paraUsed: -9 };
  const target_of = (f) => FRONTS[f].pos.map(id => P[id]).find(p => p.owner === 'F');
  const vHolds = (f) => FRONTS[f].pos.some(id => P[id].owner === 'V');
  const active = (f, turn) => {
    const line = FRONTS[f].line;
    if (!target_of(f)) return false;
    if (line === 'outer' || line === 'cut') return true;
    if (line === 'inner') return OPENS[f].some(vHolds);
    return ['huguette', 'dominique', 'eliane'].some(vHolds);
  };
  const strength = (us) => us.reduce((a, u) => a + u.s, 0);
  const hurt = (us, d, side) => { while (d > 0 && us.length) { const u = us[0], take = Math.min(d, u.hp); u.hp -= take; d -= take; if (u.hp <= 0) { us.shift(); if (side === 'F') { st.flost++; track += TV.fkill; } else { st.vlost++; st.vk = (st.vk ?? 0) + 1; if (st.vk % TV.vkill === 0) track -= 1; } } } };
  const vp = () => Object.values(P).filter(p => p.owner === 'V').reduce((a, p) => a + VALUE[FRONTS[p.front].line], 0);
  const fSkill = opt.fSkill ?? 0.6, vSkill = opt.vSkill ?? 0.6;
  for (let turn = 1; turn <= T; turn++) {
    // income
    st.ammo = Math.min(12, st.ammo + 2 + (FRONTS.huguette.pos.some(id => P[id].owner === 'F') ? 1 : 0));
    st.sup = Math.min(opt.supCap ?? 16, (opt.supBase ?? 6) + turn * (opt.supStep ?? 1));
    const act = Object.keys(FRONTS).filter(f => active(f, turn));
    // Viet buys units, spending ~half supply, placing on active fronts with most promise
    let budget = Math.floor(st.sup * (opt.vBuy ?? 0.5));
    const buy = opt.vMix ?? { reg: 3, main: 2, sap: 1, heavy: 1 };
    while (budget > 0 && act.length) {
      const t = pick(r, buy), c = U[t].cost; if (c > budget) { if (budget >= U.reg.cost) { V[act[Math.floor(r() * act.length)]].push(mk('reg')); budget -= U.reg.cost; continue; } break; }
      const f = r() < vSkill ? act.reduce((a, b) => (strength(target_of(a).units) + target_of(a).works) <= (strength(target_of(b).units) + target_of(b).works) ? a : b) : act[Math.floor(r() * act.length)];
      V[f].push(mk(t)); budget -= c;
    }
    st.sup -= Math.floor(st.sup * (opt.vBuy ?? 0.5));
    // sappers dig: each sapper takes 1 Works off its front's target
    for (const f of act) { const p = target_of(f); const saps = V[f].filter(u => u.type === 'sap').length; p.works = Math.max(0, p.works - Math.min(1, saps)); }
    // French dig and march: dig where threatened, move a unit from the least to the most threatened
    const threat = (f) => strength(V[f]) - strength(target_of(f)?.units ?? []) - (target_of(f)?.works ?? 0);
    const threatened = act.filter(f => V[f].length).sort((a, b) => threat(b) - threat(a));
    if (threatened.length && st.ammo >= 1 && r() < fSkill) { const p = target_of(threatened[0]); if (p.works < 4) { p.works++; st.ammo--; } }
    if (threatened.length && r() < fSkill) {
      const to = target_of(threatened[0]);
      const from = Object.values(P).filter(p => p.owner === 'F' && p.units.length > 1 && p.front !== 'isabelle' && to.front !== 'isabelle' && !threatened.slice(0, 2).includes(p.front)).sort((a, b) => b.units.length - a.units.length)[0];
      if (from) to.units.push(from.units.pop());
    }
    // paratroop drop: 3 Ammo, every other turn, to the most threatened
    if (threatened.length && st.ammo >= 5 && turn - st.paraUsed >= 2 && r() < fSkill) { const p = target_of(threatened.find(f => f !== 'isabelle') ?? threatened[0]); if (p.front !== 'isabelle') { p.units.push(mk('para')); st.ammo -= 3; st.paraUsed = turn; } }
    // commit
    const vf = act.filter(f => V[f].length);
    const cards = {}; let sup = st.sup;
    const nCards = Math.min(5, vf.length);
    const order = [...vf].sort(() => r() - 0.5);
    for (const f of order.slice(0, nCards)) { let v = Math.floor(r() * 4); if (r() < vSkill) v = Math.min(3, Math.max(v, threat(f) > -3 ? 2 : 0)); const c = Math.max(1, v); if (c > sup) v = sup >= 1 ? Math.min(sup, v) : -1; if (v < 0) continue; sup -= Math.max(1, v); cards[f] = v; }
    st.sup = sup;
    const marked = Object.keys(cards); if (!marked.length) continue;
    const main = r() < vSkill ? marked.reduce((a, b) => threat(a) + cards[a] >= threat(b) + cards[b] ? a : b) : marked[Math.floor(r() * marked.length)];
    const reserve = {}; const nRes = ['huguette', 'dominique', 'eliane'].some(f => active(f, turn)) ? 3 : 2;
    const seen = marked.filter(f => f !== 'isabelle').sort((a, b) => (r() < fSkill ? threat(b) - threat(a) : r() - 0.5));
    for (const f of seen.slice(0, nRes)) { let v = Math.min(3, 1 + Math.floor(r() * 3)); if (v > st.ammo) v = st.ammo; if (v < 1) break; reserve[f] = v; st.ammo -= v; }
    // orders at main effort
    let vo = pick(r, opt.vOrd ?? { wave: 4, bombard: 3, infil: 3 }); let fo = pick(r, opt.fOrd ?? { stand: 3, cover: 3, counter: 3 });
    if (opt.force && turn === opt.force.turn) { vo = opt.force.vo; fo = opt.force.fo; }
    if (OCOST[vo] > st.sup) vo = 'wave';
    if (st.sup >= OCOST[vo]) st.sup -= OCOST[vo];
    if (OCOST[fo] > st.ammo) fo = 'cover'; else st.ammo -= OCOST[fo];
    // combat
    let fellNow = false;
    for (const f of marked) {
      const p = target_of(f); if (!p) continue; st.fights++;
      let A = strength(V[f]) + cards[f], D = strength(p.units) + p.works + (reserve[f] ?? 0);
      if (f === main) { if (opt.force?.vb && opt.force.turn === turn && vo === opt.force.vb) A += opt.boost ?? 2; if (opt.force?.fb && opt.force.turn === turn && fo === opt.force.fb) D += opt.boost ?? 2; }
      if (f === main) { const o = ORD[vo][fo]; if (o[0] === 'even') { hurt(V[f], 1, 'V'); hurt(p.units, 1, 'F'); } else { A += o[0]; D += o[1]; if (o[2] === 'works') p.works = Math.max(0, p.works - 1); if (o[2] === 'nocard') A -= cards[f]; if (o[2] === 'noworks') D -= p.works; } }
      const fire = opt.fire ? p.units.length * opt.fire : 0;
      if (A > D) hurt(p.units, A - D, 'F'); else if (D > A) hurt(V[f], D - A, 'V');
      if (fire) hurt(V[f], fire, 'V');
      if (!p.units.length && V[f].length) { p.owner = 'V'; st.falls++; st.turnFell.push(turn); (st.fellAt ??= {})[p.id] = turn; p.since = turn; track += TV.pos[FRONTS[f].line]; fellNow = true; }
    }
    // fall back: a weak garrison (1 unit at 1 HP) moves to the next position in its front
    for (const p of Object.values(P)) if (p.owner === 'F' && p.units.length === 1 && p.units[0].hp === 1 && r() < fSkill) { const next = FRONTS[p.front].pos.map(id => P[id]).find(q => q.i > p.i && q.owner === 'F'); if (next) { next.units.push(p.units.pop()); p.owner = V[p.front].length ? 'V' : 'F'; if (p.owner === 'V') { st.falls++; st.turnFell.push(turn); track += TV.pos[FRONTS[p.front].line]; fellNow = true; } } }
    // heal
    for (const p of Object.values(P)) if (p.owner === 'F' && !cards[p.front]) for (const u of p.units) u.hp = Math.min(u.max, u.hp + 1 + (p.front === 'claudine' ? 1 : 0));
    if (!fellNow) track -= TV.quiet;
    if (FRONTS.claudine.pos.every(id => P[id].owner === 'V')) return { win: 'V', how: 'claudine', turn, ...st, vp: vp(), track };
    if (opt.useTrack && track >= TV.vlimit) return { win: 'V', how: 'track', turn, ...st, vp: vp(), track };
    if (opt.useTrack && track <= -TV.flimit) return { win: 'F', how: 'track', turn, ...st, vp: vp(), track };
  }
  if (opt.useTrack) return { win: track > 0 ? 'V' : 'F', how: 'end', turn: T, ...st, vp: vp(), track };
  return { win: vp() >= target ? 'V' : 'F', how: 'points', turn: T, ...st, vp: vp() };
}

export function many(U, opt, n = 2000) {
  const out = { V: 0, early: 0, track: 0, claudine: 0, vp: 0, fights: 0, flost: 0, vlost: 0, falls: 0, first: 0, firstN: 0 };
  for (let i = 1; i <= n; i++) { const g = play(U, opt, i * 7919); if (g.win === 'V') out.V++; if (g.how === 'claudine') out.claudine++; if (g.how === 'track') out.early++; out.track += g.track ?? 0; out.vp += g.vp; out.fights += g.fights; out.flost += g.flost; out.vlost += g.vlost; out.falls += g.falls; if (g.turnFell.length) { out.first += g.turnFell[0]; out.firstN++; } }
  return { vWin: +(100 * out.V / n).toFixed(1), early: +(100 * out.early / n).toFixed(1), track: +(out.track / n).toFixed(1), ratio: +(out.vlost / Math.max(1, out.flost)).toFixed(2), claudine: +(100 * out.claudine / n).toFixed(1), vp: +(out.vp / n).toFixed(1), fightsPerFall: +(out.fights / Math.max(1, out.falls)).toFixed(1), falls: +(out.falls / n).toFixed(1), firstFall: +(out.first / Math.max(1, out.firstN)).toFixed(1), frenchLost: +(out.flost / n).toFixed(1), vietLost: +(out.vlost / n).toFixed(1) };
}
