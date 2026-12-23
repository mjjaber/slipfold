// Map 1. Each stretch brings in one idea; every stretch can be done plainly, and every one hides something quicker.
import { Builder, face, dir, NEAR, FAR, BOTH } from '../build.js';
import { add, mad, mul, rot, qaxis, qmul, norm, sub, len } from '../math.js';
import { smooth } from '../math.js';
const TAU = Math.PI * 2;
export function first() {
  const B = new Builder('first', 'First Light', 'Every idea once, from the dock to the gate');
  // ---------- the slide: a deep channel nobody falls out of, and two ridges above it for those who dare
  B.pad([0, 0, 0], 10, 8); B.cp('Dock', [0, 0, 1], 0, { hz: 6, low: -70 });
  const slide = B.region('The slide', 'The channel below the dock'), ridges = B.region('The ridges', 'Left of the dock. Surf along their steep sides');
  const S = B.track([0, -2.6, -9], 0, -17, 7.5, 1.15); S.go(22).mark(slide).turn(-35, 46).go(16).mark(slide).turn(35, 46).go(14).mark(slide).climb(20, 60).go(4);
  // on a ridge: how far down the side, and which side
  const side = (p, pitch, z, k, d) => [p[0] + k * (d * .733 + .56), p[1] + (z - p[2]) * -Math.tan(pitch * Math.PI / 180) - d + .42, z];
  const f1 = [-19.5, -1.1, -29], f2 = [-5, -21.5, -109]; B.fin(f1, 0, -13, 66); B.fin(f2, 0, -13, 76);
  for (const [f, z, k, d] of [[f1, -26, 1, 6], [f1, -52, 1, 7.5], [f2, -90, -1, 9.5], [f2, -130, -1, 6]]) B.node(ridges, side(f, -13, z, k, d), { r: 5.5 });
  // ---------- the fork: four ways on, each with its own gate
  const L = S.bottom, x = L[0] - 9, y = L[1] - 1.5, z = L[2] - 22, C1 = [x, y, z], up = 2.2; B.pad(C1, 26, 18); B.cp('The fork', [x, y, z + 6], 0, { hx: 26, hz: 24, low: y - 75 }); B.back(1, [x + 18, y, z + 11], 0);
  B.wall([x, y + 6, z - 18.6], 90, 52, 13, { bounce: .55, w: NEAR }); // a wall that is only there on the near side
  const strip = (sx, sy, sz) => B.box([sx, sy + .03, sz], [2.6, .06, 5], { look: 'flow', flow: [0, 0, -1], grip: 1 }); for (const k of [-19, -6.5, 6.5]) strip(x + k, y, z - 5); // a run-up, so that nobody goes in slowly
  // 1. cyan: everything turns with it. Down a wide channel with walls that slide
  const A0 = [x - 62, y - 1, z - 20], A = B.track(A0, 0, -7, 15, .8, { w: NEAR }), sl = B.region('The sliders', 'The cyan gate'); B.gate('turn', [x - 19, y + up, z - 11], face(0), { exit: { p: add(A0, [0, 3.4, -2]), q: face(0, -7) } });
  A.go(110).turn(-60, 42).go(20).turn(60, 42).go(4); const slope = q => mad(add(A0, [0, 0, 0]), dir(0, -7), q);
  for (const [q, T, ph, a, w] of [[34, 3.4, 0, 8, 5], [56, 3, .3, 8, 5.5], [78, 2.6, .55, 9, 5.5], [98, 3.8, .1, 7, 6]]) { const c = add(slope(q), [0, 4.6, 0]); B.wall(c, 90, w * 2, 9, { th: .7, reach: a, bounce: .35, look: 'move', move: t => ({ p: [c[0] + a * Math.sin((t / T + ph) * TAU), c[1], c[2]], q: face(90) }) }); }
  for (const q of [22, 67, 106]) B.node(sl, add(slope(q), [0, 2.6, 0]), { r: 7 }); A.mark(sl, 2.6, 12, { r: 7 });
  // ---------- where the ways meet again
  const E = A.bottom, X = E[0], Y = E[1] - 1.5, Z = E[2] - 23; B.pad([X, Y, Z], 32, 20); B.cp('The harbor', [X, Y, Z + 6], 0, { hx: 32, hz: 26, low: Y - 75, far: 330 }); B.back(2, [X + 21, Y, Z + 12], 1); B.wall([X - 32.6, Y + 5, Z], 0, 40, 10, { bounce: .55 }); B.wall([X + 32.6, Y + 5, Z], 0, 40, 10, { bounce: .55 });
  // 2. orange: falling becomes forward. Dive off the right edge, the deeper the faster
  const wl = B.region('The well', 'Dive off the right edge into the orange gate'); const well = (W0, B) => { const W = B.track(W0, 0, -4, 9, 2.1, { w: NEAR }), wl = B.wl;
    B.gate('convert', [x + 48, y - 44, z], face(0, -90), { R: 8.5, beam: 46, exit: { p: add(W0, [0, 3.2, -1]), q: face(0, -4), R: 5 } });
    const sh = x + 58 - (X + 22), T = 48, k = (sh - 2 * T * (1 - Math.cos(50 * Math.PI / 180))) / Math.sin(50 * Math.PI / 180), run = (W0[2] - (Z + 20)) - 2 * T * Math.sin(50 * Math.PI / 180) - k * Math.cos(50 * Math.PI / 180); W.go(run * .4).mark(wl, 2.6, 8).turn(50, T).mark(wl, 2.6, 4).go(k).turn(-50, T).mark(wl, 2.6, 4).go(run * .6 - 12); W.climb(4, 60); W.mark(wl, 2.6, 2); return W; };
  B.pad([x + 28.5, y, z], 2.5, 5, { arrow: [1, 0, 0] }); const dry = new Builder(); dry.wl = dry.region(''); const wy = y - 24 + Y + 1.6 - well([x + 58, y - 24, z - 22], dry).bottom[1]; B.wl = wl; const W = well([x + 58, wy, z - 22], B); // laid once to see where it ends, then at the right height
  // 3. violet: the far side. The wall behind the gate is not there, and the way is broken into pieces that lie on different sides
  const fs = B.region('The far side', 'The violet gate, then keep slipping'); B.gate('shift', [x + 6.5, y + up, z - 11], face(0), { to: 1 });
  { const s0 = [x + 6.5, y - 2, z - 20], s1 = [X - 3, Y + 7.6, Z + 26], d = sub(s1, s0), l = len(d), f = mul(d, 1 / l), yaw = Math.atan2(-f[0], -f[2]) * 180 / Math.PI, pit = Math.asin(f[1]) * 180 / Math.PI, gap = 12, seg = (l - 2 * gap) / 3; for (let i = 0; i < 3; i++) { const w = i === 1 ? NEAR : FAR, t = B.track(add(mad(s0, f, i * (seg + gap)), [0, -i * 2.6, 0]), yaw, pit, 8, 1.2, { w, flow: mul(f, .16) }); (B.F ||= []).push(t); t.go(seg * .6).mark(fs, 2.6).go(seg * .4); } }
  // 4. gold: all your speed, wherever you look. Into a tall hall with a faint pull, and walls that throw you back
  const eh = B.region('The echo hall', 'The gold gate. Aim before you enter'), hx = x - 21; B.gate('keep', [x - 6.5, y + up, z - 11], face(0), { exit: { p: [hx, y + 38, z - 30], q: face(0) } });
  { const l = 126, m = z - 36 - l / 2, zf = z - 28, zt = z - 36 - l; for (const k of [-1, 1]) B.wall([hx + k * 14.6, y + 18, m], 0, l, 64, { bounce: .92, look: 'echo' }); B.field({ p: [hx, y + 18, (zf + zt) / 2], h: [16, 40, (zf - zt) / 2], g: () => [0, -.07, 0], tint: 1 }); for (const [k, q, h] of [[1, 26, 34], [-1, 54, 31], [1, 82, 26], [-1, 110, 12]]) B.node(eh, [hx + k * 8.6, y + h, z - 36 - q], { r: 7.5 });
    const c0 = [hx, y - 2, z - 146], c1 = [X - 6, y - 8, Z + 25], cd = sub(c1, c0); B.track(c0, Math.atan2(-cd[0], -cd[2]) * 180 / Math.PI, Math.asin(cd[1] / len(cd)) * 180 / Math.PI, 13, 1.1, { flow: mul(norm(cd), .1) }).go(len(cd)); } // a chute that catches whoever is late
  // ---------- the wedge: a slab that lies at a slant to the fourth axis. Crossing over while on it turns motion along W into motion up
  const wd = B.region('The wedge', 'Run over the glowing slab at the harbor, and slip on it'), wp = [X - 20, Y + .04, Z + 2]; B.pad(wp, 5, 5, { fold: [0, 4.9, 0], look: 'fold' }); const Lk = [X - 20, Y + 15, Z - 26]; B.pad(Lk, 9, 9); B.node(wd, [X - 20, Y + 17.5, Z - 12], { r: 5.5 }); B.node(wd, add(Lk, [0, 1.6, 0]), { r: 5 });
  // ---------- the drift: a gate that switches the pull off
  const dr = B.region('The drift', 'The green gate. Fly free'), D = [X, Y + 12, Z - 108]; B.gate('gravity', [X, Y + 3, Z - 13], face(0), { R: 4.6, g: [0, 0, 0] }); strip(X, Y, Z - 6);
  for (const [k, sp] of [[0, .5], [1, -.38]]) { const c = [D[0], D[1], D[2] - 7 + k * 14]; for (const a of [0, Math.PI / 2]) B.box(c, [26, 1.6, 1.6], { reach: 2, bounce: .4, look: 'move', move: t => ({ p: c, q: qaxis([0, 0, 1], t * sp + a) }) }); }
  for (const [a, b, c, h] of [[-24, 14, 40, 5], [26, -14, 32, 6], [-30, -18, -30, 6], [28, 20, -36, 5], [6, -30, 6, 7], [-4, 34, -8, 6]]) { const p = add(D, [a, b, c]), ax = norm([a, b, c]); B.box(p, [h, h, h], { reach: h, bounce: .6, look: 'cube', move: t => ({ p, q: qaxis(ax, t * .25 + a) }) }); }
  for (const p of [[-15, 9, 52], [13, -11, 0], [-17, 14, -34], [18, 6, -58]]) B.node(dr, add(D, p), { r: 7 });
  const C3 = [X, Y + 6, Z - 206]; B.pad(C3, 24, 16); B.cp('The mouth', [C3[0], C3[1], C3[2] + 5], 0, { hx: 24, hz: 21, low: C3[1] - 118, far: 330 }); B.back(3, [C3[0] - 15, C3[1], C3[2] + 11], 2); B.gate('gravity', [X, C3[1] + 9, C3[2] + 26], face(0), { R: 10, g: null }); B.gate('turn', [Lk[0], Lk[1] + up, Lk[2] - 6], face(0), { R: 3, exit: { p: add(C3, [-12, 5, 26]), q: face(-20) } });
  // ---------- the tumbler: the pull goes round, a quarter turn at a time, and two doors stand on one side only
  const tb = B.region('The tumbler', 'Straight into the tunnel'), l = 126, tz = C3[2] - 17 - l / 2, ty = C3[1] + 8.4, q = 9; for (const [a, b] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) B.box([X + a * (q + .6), ty + b * (q + .6), tz], a ? [.6, q + 1.2, l / 2] : [q, .6, l / 2], { look: 'tube' });
  const turnAt = t => { const k = t / 3.4, i = Math.floor(k); return (i + smooth(.72, 1, k - i)) * Math.PI / 2; }; B.field({ p: [X, ty, tz], h: [q + .1, q + .1, l / 2], g: (p, t) => { const a = turnAt(t); return [Math.sin(a), -Math.cos(a), 0]; }, tint: 2 }); B.turnAt = turnAt;
  B.box([X, ty, tz + l / 2 - 40], [q, q, .7], { w: NEAR, look: 'door' }); B.box([X, ty, tz + l / 2 - 84], [q, q, .7], { w: FAR, look: 'door' }); for (const k of [1, -1]) B.box([X + k * 5.4, ty, tz + l / 2 - 62], [4.6, 1.3, .8], { reach: 6, look: 'move', bounce: .4, move: t => { const a = t * .9 * k; return { p: [X + Math.cos(a) * 5.2 * k, ty + Math.sin(a) * 5.2, tz + l / 2 - 62], q: qaxis([0, 0, 1], a) }; } });
  for (const [a, b, k] of [[0, -3, 14], [3, 0, 50], [0, 3, 74], [-3, 0, 112]]) B.node(tb, [X + a, ty + b, tz + l / 2 - k], { r: 8.6 });
  // over the roof instead: dive, and the pink gate throws you back up. Heavy on the way down, light on the way up
  const sk = B.region('The skyline', 'Dive into the pink gate, and land on the roof'), px = X + 27; B.gate('invert', [px, C3[1] - 64, C3[2] - 36], face(0, -90), { R: 9, beam: 66 }); B.pad([X + 19, C3[1], C3[2] - 18.5], 5, 2.5, { arrow: [0, 0, -1] }); const roof = ty + q + 1.2; B.box([X, roof + .1, tz], [3, .12, l / 2 - 6], { look: 'flow', flow: [0, 0, -.12] });
  for (const k of [46, 76, 108]) B.node(sk, [X, roof + 2.6, tz + l / 2 - k], { r: 6 });
  // ---------- the edge: one deep fall, one long curve, and the gate at the top of the arc
  const C4 = [X, C3[1], tz - l / 2 - 17]; B.pad(C4, 22, 16); B.cp('The edge', [X, C4[1], C4[2] + 5], 0, { hx: 22, hz: 21, low: C4[1] - 110, far: 330, near: { p: [X, roof + 4, tz - l / 2 - 2], r: 13 } }); B.back(4, [X - 14, C4[1], C4[2] + 11], 3); const ed = B.region('The last fall', 'Off the edge, and hold on to every bit of speed');
  const K = B.track([X, C4[1] - 1.5, C4[2] - 17], 0, -48, 13, 1.25); K.go(34).mark(ed, 3, 8, { r: 8 }).climb(50, 44).mark(ed, 3, 0, { r: 8 }).climb(50, 44).go(5).mark(ed, 3, 0, { r: 8 }); B.A = A.pts; B.W = W.pts; B.K = K.bottom; B.kf = K.f;
  const v = 33, n = K.f, h = v * n[1] / 22, F = add(K.bottom, [0, v * n[1] * h * .5 - 5, n[2] * v * h]); B.finish = { p: F, q: face(0), f: [0, 0, -1], R: 11 };
  B.start = 0; return B.done();
}
