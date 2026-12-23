// The ways through the first map, as points for the test pilot.
import { add } from '../site/js/math.js';
export function stretches(M) {
  const R = n => M.regions.find(r => r.name.includes(n)), N = (n, o = {}) => R(n).nodes.map(x => [...x.p, { r: x.r * .8, ...o }]), at = (p, o = {}) => [...p, o], cp = i => M.cps[i].p, G = (t, k = 0) => M.gates.filter(g => g.type === t && !g.back)[k];

  const land = i => [...add(cp(i), [0, 1, 0]), { r: 14 }], P = {
  slide: [0, () => [...N('slide'), land(1)]], ridges: [0, () => { const n = N('ridges'); return [[-9, .7, -4, { r: 2.5 }], [-13.5, 1, -14, { r: 4, kick: [-9.6, .7, -5], kr: 2.2 }], ...n, land(1)]; }],
  sliders: [1, () => [at(G('turn').p, { r: 4.5 }), ...M.A.map(p => [...p, { r: 8 }]), land(2)]], well: [1, () => { const g = G('convert').p; return [[g[0] - 21, cp(1)[1] + .7, g[2], { r: 2 }], [g[0], g[1] - 1, g[2], { r: 7, slow: 8 }], ...M.W.map(p => [...p, { r: 8 }]), land(2)]; }],
  far: [1, () => { const n = N('far side'); Object.assign(n[1][3], { shift: 0, air: 1 }); Object.assign(n[2][3], { shift: 1, air: 1 }); return [at(G('shift').p, { r: 3 }), ...n, { ...land(2), 3: { r: 14, shift: 0, air: 1 }, length: 4 }].map(x => Array.isArray(x) ? x : Array.from(x)); }],
  echo: [1, () => [at(add(G('keep').p, [0, -2.6, 0]), { r: 3.4 }), ...N('echo'), [M.fields[0].p[0], cp(1)[1] + 6, cp(1)[2] - 160, { r: 10 }], land(2)]], wedge: [2, () => { const n = N('wedge'), w = M.solids.find(s => s.look === 'fold').p; return [[w[0], w[1] + 1.2, w[2] + 13, { r: 3 }], [w[0], w[1] + 1.2, w[2] + 3, { r: 2 }], [...n[0].slice(0, 3), { r: 5, shift: 1 }], [...n[1].slice(0, 3), { r: 4.5, slow: 8 }], [...G('turn', 1).p, { r: 2.6 }], land(3)]; }],
  drift: [2, () => [at(G('gravity').p, { r: 4 }), ...N('drift'), at(add(G('gravity', 1).p, [0, 0, 1]), { r: 5 }), land(3)]], tumbler: [3, () => { const n = N('tumbler'); n[1][3].shift = 1; n[2][3].shift = 1; n[3][3].shift = 0; return [...n, land(4)]; }],
  skyline: [3, () => { const g = G('invert').p, n = N('skyline'); return [[g[0] - 7, cp(3)[1] + .7, g[2] + 20, { r: 2 }], [g[0], g[1] + 1, g[2], { r: 7, slow: 9, heavy: 1 }], [g[0] - 12, n[0][1] + 5, g[2] - 6, { r: 8 }], ...n, [M.cps[4].near.p[0], M.cps[4].near.p[1], M.cps[4].near.p[2], { r: 12 }]]; }], last: [4, () => [...N('last'), at(M.finish.p, { r: 1 })]],
};

  // through the small white gates to the checkpoint before
  for (const i of [1, 2, 3, 4]) P['back' + i] = [i, () => { const g = M.gates.find(g => g.back && g.toCp === i - 1); return [[g.p[0], g.p[1] - 2.4, g.p[2] - 9, { r: 3, slow: 6 }], [g.p[0], g.p[1] - 2.4, g.p[2], { r: 1.7, slow: 8 }], [g.p[0], g.p[1] - 2.4, g.p[2] + 3, { r: 2.4, slow: 9 }]]; }];
  return P;
}
