import { play } from './sim.mjs';
import { solve } from './eq.mjs';
export const U = { leg: { s: 3, hp: 4, cost: 0 }, para: { s: 3, hp: 3, cost: 0 }, col: { s: 2, hp: 3, cost: 0 }, tank: { s: 4, hp: 4, cost: 0 }, reg: { s: 1, hp: 1, cost: 1 }, main: { s: 2, hp: 3, cost: 2 }, sap: { s: 2, hp: 2, cost: 2 }, heavy: { s: 3, hp: 3, cost: 3 } };
export const free = { wave: 0, bombard: 0, infil: 0, stand: 0, cover: 0, counter: 0 };
export const base = { useTrack: true, fire: 1, ocost: free, supBase: 12, supCap: 22, track: { pos: { outer: 1, inner: 2, cut: 2, hq: 3 }, fkill: 1, vkill: 3, quiet: 2, start: -10, vlimit: 12, flimit: 99 } };
const VO = ['wave', 'bombard', 'infil'], FO = ['stand', 'cover', 'counter'];
// change in Viet win% from forcing one main-effort pairing on one turn (common random numbers)
export function stakes(ord, n = 1200) {
  const opt = { ...base, ord }, M = VO.map(() => FO.map(() => 0));
  for (let i = 1; i <= n; i++) {
    const seed = i * 7919, turn = 3 + (i % 8);
    for (const [a, v] of VO.entries()) for (const [b, f] of FO.entries()) M[a][b] += (play(U, { ...opt, force: { turn, vo: v, fo: f } }, seed).win === 'V') ? 1 : 0;
  }
  return M.map(row => row.map(x => +(100 * x / n).toFixed(1)));
}
export const mk = (w, b, i, ev) => ({ wave: { stand: [0, w[0]], cover: [w[1], 0], counter: ['even'] }, bombard: { stand: [b[0], 0, 'works'], cover: [0, 0], counter: [0, b[1]] }, infil: { stand: [0, 0], cover: [0, i[0], 'nocard'], counter: [i[1], 0, 'noworks'] } });
