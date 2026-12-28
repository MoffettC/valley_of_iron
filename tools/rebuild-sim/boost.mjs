import { play } from './sim.mjs';
import { U, base } from './stakes.mjs';
import { solve } from './eq.mjs';
const VO = ['wave', 'bombard', 'infil'], FO = ['stand', 'cover', 'counter'];
const W = JSON.parse(process.argv[8] ?? '[7,2,4]');
const ord0 = { wave: { stand: [0, 7], cover: [7, 0], counter: ['even'] }, bombard: { stand: [2, 0, 'works'], cover: [0, 0], counter: [0, 2] }, infil: { stand: [0, 0], cover: [0, 4], counter: [4, 0] } };
const ord = { wave: { stand: [0, W[0]], cover: [W[0], 0], counter: ['even'] }, bombard: { stand: [W[1], 0, 'works'], cover: [0, 0], counter: [0, W[1]] }, infil: { stand: [0, 0], cover: [0, W[2]], counter: [W[2], 0] } };
const n = +(process.argv[2] ?? 500), p = +(process.argv[3] ?? 0.4), boost = +(process.argv[4] ?? 2);
const vDist = JSON.parse(process.argv[5] ?? '{"wave":0.34,"bombard":0.33,"infil":0.33}'), fDist = JSON.parse(process.argv[6] ?? '{"stand":0.34,"cover":0.33,"counter":0.33}');
const states = [null, ...VO.filter(o => vDist[o] > 0)].flatMap(vb => [null, ...FO.filter(o => fDist[o] > 0)].map(fb => ({ vb, fb })));
let avgV = [0, 0, 0], avgF = [0, 0, 0], wsum = 0;
for (const st of states) {
  const M = VO.map(() => FO.map(() => 0));
  for (let i = 1; i <= n; i++) { const seed = i * 7919, turn = 3 + (i % 8);
    for (const [a, v] of VO.entries()) for (const [b, f] of FO.entries()) M[a][b] += play(U, { ...base, ord, boost, force: { turn, vo: v, fo: f, vb: st.vb, fb: st.fb } }, seed).win === 'V' ? 1 : 0; }
  const Mp = M.map(r => r.map(x => 100 * x / n)); const e = solve(Mp);
  const w = (st.vb ? p * vDist[st.vb] : 1 - p) * (st.fb ? p * fDist[st.fb] : 1 - p); wsum += w;
  avgV = avgV.map((x, i) => x + w * e.mv[i]); avgF = avgF.map((x, i) => x + w * e.mf[i]);
  if (process.argv[7]) console.log(JSON.stringify(st), 'Viet', JSON.stringify(e.mv), 'French', JSON.stringify(e.mf));
}
console.log('AVERAGE Viet (wave/bombard/infil)', JSON.stringify(avgV.map(x => +(x / wsum).toFixed(2))), 'French (stand/cover/counter)', JSON.stringify(avgF.map(x => +(x / wsum).toFixed(2))));
