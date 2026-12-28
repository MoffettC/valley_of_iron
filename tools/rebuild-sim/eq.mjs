import { many } from './sim.mjs';
export const VO = ['wave', 'bombard', 'infil'], FO = ['stand', 'cover', 'counter'];
export function matrix(U, opt, n = 600) {
  return VO.map(v => FO.map(f => many(U, { ...opt, vOrd: { [v]: 1 }, fOrd: { [f]: 1 } }, n).vWin));
}
// zero-sum: Viet maximise win%, by fictitious play
export function solve(M, it = 20000) {
  const cv = [0, 0, 0], cf = [0, 0, 0]; let bv = 0, bf = 0;
  for (let t = 0; t < it; t++) {
    cv[bv]++; cf[bf]++;
    const pv = [0, 1, 2].map(i => [0, 1, 2].reduce((a, j) => a + M[i][j] * cf[j], 0));
    const pf = [0, 1, 2].map(j => [0, 1, 2].reduce((a, i) => a + M[i][j] * cv[i], 0));
    bv = pv.indexOf(Math.max(...pv)); bf = pf.indexOf(Math.min(...pf));
  }
  const sv = cv.reduce((a, b) => a + b), sf = cf.reduce((a, b) => a + b);
  const mv = cv.map(x => x / sv), mf = cf.map(x => x / sf);
  const val = [0, 1, 2].reduce((a, i) => a + mv[i] * [0, 1, 2].reduce((b, j) => b + M[i][j] * mf[j], 0), 0);
  return { mv: mv.map(x => +x.toFixed(2)), mf: mf.map(x => +x.toFixed(2)), value: +val.toFixed(1) };
}
export const mixOpt = (e) => ({ vOrd: Object.fromEntries(VO.map((k, i) => [k, e.mv[i] + 1e-6])), fOrd: Object.fromEntries(FO.map((k, i) => [k, e.mf[i] + 1e-6])) });
