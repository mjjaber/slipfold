// Every solid: walking the measured distance along the normal must end exactly on its surface.
import { finish, sdf, N } from '../site/js/shapes.js'; import * as M from '../site/js/math.js';
let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647 * 2 - 1; let bad = 0;
const L = [{ kind: 'box', h: [3, 1, 5] }, { kind: 'pipe', R: 9, A: 1.3, hz: 20 }, { kind: 'bend', M: 40, T: 1.2, R: 9, A: 1.3 }, { kind: 'bend', M: 30, T: 2.4, R: 8, A: 2 }, { kind: 'prism', pts: [[0, 6], [-5, -4], [5, -4]], hz: 20 }, { kind: 'ball', R: 6 }];
for (const s of L) for (let j = 0; j < 4; j++) { s.p = [r() * 5, r() * 5, r() * 5]; s.q = M.qnorm([r(), r(), r(), r()]); finish(s); let w = 0, k = 0; for (let i = 0; i < 30000; i++) { const p = [s.p[0] + r() * s.rad * 1.1, s.p[1] + r() * s.rad * 1.1, s.p[2] + r() * s.rad * 1.1], d = sdf(s, p, 0, 0), m = [...N]; if (d < .05 || d > 8) continue; k++; if (Math.abs(sdf(s, M.mad(p, m, -d), 0, 0)) > .02 || Math.abs(M.len(m) - 1) > 1e-6) w++; } bad += w; if (!j) console.log(s.kind, 'points', k, 'wrong', w); }
console.log(bad ? 'FAIL ' + bad : 'all exact'); process.exit(bad ? 1 : 0);
