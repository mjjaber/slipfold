// The solids. Each is an exact distance function, so curves are truly round and the craft never catches on a seam.
// A solid also has a stretch along W, the fourth axis: it only exists for a craft whose own W lies inside that stretch.
import { rot, qconj, add, mul, sub, dot, Q1 } from './math.js';
export const N = [0, 1, 0]; // the last normal found, in world space
const L = [0, 0, 0]; // and in the solid's own space

/** An arc in the plane: radius R, half opening A around straight down (turned by b), half thickness t. */
function arc2(u, v, s) { const d = Math.hypot(u, v), b0 = s.b || 0; let a = Math.atan2(u, -v) - b0; a -= 6.283185307 * Math.round(a / 6.283185307); if (Math.abs(a) <= s.A || s.A >= Math.PI) { const k = d - s.R, g = k < 0 ? -1 : 1, i = 1 / (d || 1); L[0] = g * u * i; L[1] = g * v * i; return Math.abs(k) - s.t; } const e = b0 + (a > 0 ? s.A : -s.A), x = u - Math.sin(e) * s.R, y = v + Math.cos(e) * s.R, q = Math.hypot(x, y) || 1e-6; L[0] = x / q; L[1] = y / q; return q - s.t; }
/** A closed convex outline in the plane, corners slightly round. */
function poly2(u, v, s) { const P = s.pts, n = P.length; let best = -1e9, bi = 0, out = 1e9, ox = 0, oy = 1; for (let i = 0; i < n; i++) { const a = P[i], e = s.nrm[i], d = (u - a[0]) * e[0] + (v - a[1]) * e[1]; if (d > best) { best = d; bi = i; } } if (best <= 0) { L[0] = s.nrm[bi][0]; L[1] = s.nrm[bi][1]; return best; } for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], q = Math.max(0, Math.min(1, ((u - a[0]) * ex + (v - a[1]) * ey) / (ex * ex + ey * ey))), x = u - a[0] - ex * q, y = v - a[1] - ey * q, d = x * x + y * y; if (d < out) { out = d; ox = x; oy = y; } } out = Math.sqrt(out) || 1e-6; L[0] = ox / out; L[1] = oy / out; return out; }
/** Adds an end to a drawn-out outline. z: how far past the end. */
function cap(d, z, sg) { if (z <= 0) { if (d <= 0 && z > d) { L[0] = L[1] = 0; L[2] = sg; return z; } L[2] = 0; return d; } if (d <= 0) { L[0] = L[1] = 0; L[2] = sg; return z; } const h = Math.hypot(d, z); L[0] *= d / h; L[1] *= d / h; L[2] = sg * z / h; return h; }
const FN = {
  box(p, s) { const [a, b, c] = s.h, x = Math.abs(p[0]) - a, y = Math.abs(p[1]) - b, z = Math.abs(p[2]) - c, sx = p[0] < 0 ? -1 : 1, sy = p[1] < 0 ? -1 : 1, sz = p[2] < 0 ? -1 : 1; if (x <= 0 && y <= 0 && z <= 0) { L[0] = L[1] = L[2] = 0; if (x > y && x > z) { L[0] = sx; return x; } if (y > z) { L[1] = sy; return y; } L[2] = sz; return z; } const X = Math.max(x, 0), Y = Math.max(y, 0), Z = Math.max(z, 0), d = Math.hypot(X, Y, Z); L[0] = sx * X / d; L[1] = sy * Y / d; L[2] = sz * Z / d; return d; },
  pipe(p, s) { return cap(arc2(p[0], p[1], s), Math.abs(p[2]) - s.hz, p[2] < 0 ? -1 : 1); },
  prism(p, s) { return cap(poly2(p[0], p[1], s), Math.abs(p[2]) - s.hz, p[2] < 0 ? -1 : 1); },
  /** A pipe bent around the y axis: from angle 0 to s.T, at distance s.M. */
  bend(p, s) { let h = Math.hypot(p[0], p[2]) || 1e-6, a = Math.atan2(p[2], p[0]); const m = s.T / 2; a -= m; a -= 6.283185307 * Math.round(a / 6.283185307); let c = p[0] / h, n = p[2] / h, z = -Math.min(m - Math.abs(a), 1) * h; const sg = a < 0 ? -1 : 1; if (z > -1e-9 || Math.abs(a) > m) { const e = a < 0 ? 0 : s.T; c = Math.cos(e); n = Math.sin(e); h = p[0] * c + p[2] * n; z = Math.max(0, sg * (p[2] * c - p[0] * n)); } const d = cap(arc2(h - s.M, p[1], s), z, sg), u = L[0], w = L[2]; L[0] = u * c - w * n; L[2] = u * n + w * c; return d; },
  ball(p, s) { const d = Math.hypot(p[0], p[1], p[2]) || 1e-6; L[0] = p[0] / d; L[1] = p[1] / d; L[2] = p[2] / d; return d - s.R; },
};
/** Distance from p to the solid at time t for a craft at w. The normal lands in N. */
export function sdf(s, p, t, w) { const m = s.move ? s.move(t) : s, x = s.fold ? add(m.p, mul(s.fold, w)) : m.p, d = FN[s.kind](rot(qconj(m.q), sub(p, x)), s), n = rot(m.q, L); N[0] = n[0]; N[1] = n[1]; N[2] = n[2]; return d; }
/** How fast the solid itself moves at p. */
export function drift(s, p, t, wv) { let v = [0, 0, 0]; if (s.move) { const h = 1 / 240, a = s.move(t - h), b = s.move(t), l = rot(qconj(a.q), sub(p, a.p)); v = mul(sub(add(b.p, rot(b.q, l)), p), 1 / h); } if (s.fold && wv) v = add(v, mul(s.fold, wv)); return v; }
export const here = (s, w) => w >= s.w[0] && w <= s.w[1];
export function finish(s) { s.q ||= [...Q1]; s.w ||= [-9, 9]; s.t ??= .4; if (s.pts) { const c = s.pts.reduce((a, b) => [a[0] + b[0] / s.pts.length, a[1] + b[1] / s.pts.length], [0, 0]); s.nrm = s.pts.map((a, i) => { const b = s.pts[(i + 1) % s.pts.length]; let n = [b[1] - a[1], a[0] - b[0]]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; if ((a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; }); } s.rad = (s.kind === 'box' ? Math.hypot(...s.h) : s.kind === 'ball' ? s.R : s.kind === 'prism' ? Math.hypot(Math.max(...s.pts.map(q => Math.hypot(...q))), s.hz) : s.kind === 'pipe' ? Math.hypot(s.R + s.t, s.hz) : s.M + s.R + s.t) + (s.reach || 0) + (s.fold ? Math.hypot(...s.fold) : 0); return s; }
