// The movement. No graphics, no browser: the same inputs always give the same flight. Lengths in metres, times in seconds.
import { add, sub, mul, mad, dot, len, cross, norm, clamp, rot, qmul, qconj, qaxis, qlook, qturn, qnorm, Q1 } from './math.js';
import { sdf, drift, here, N } from './shapes.js';
export const DT = 1 / 120;
export const TUNE = {
  r: .7, g: 22, heavy: 1.5, far: .65, drag: .0003,                      // size, gravity, how much heavier the craft can make itself, gravity on the far side
  run: 15, runAcc: 75, coast: .22, stop: 3,                // on a floor
  air: 12, airAcc: 13, strafe: 6, strafeAcc: 56,           // in the air: a slow push up to a modest speed, and a strong push across the flight
  zero: 18, zeroMax: 34, zeroDrag: .16, zeroTurn: 34,       // without gravity: push, how fast pushing alone can get, slowing when let go, how hard the flight bends toward the stick
  kick: 9.5, win: .13, shift: .2, floor: .74, flow: 46,    // kick strength and timing window, length of a shift, what counts as a floor, moving strips
};
export const newState = (p, q, w = 0) => ({ p: [...p], v: [0, 0, 0], q: [...q], up: [0, 1, 0], w, wv: 0, wt: w, g: null, n: null, on: null, ct: 9, lost: 0, kb: 0, held: 0, lp: null, pc: 0, t: 0 });
export const clone = s => ({ ...s, p: [...s.p], v: [...s.v], q: [...s.q], up: [...s.up], g: s.g && [...s.g], n: s.n && [...s.n] });
export const fwd = s => rot(s.q, [0, 0, -1]), right = s => rot(s.q, [1, 0, 0]), top = s => rot(s.q, [0, 1, 0]);

/** The pull at a place: the last field that holds it, else what a gravity gate has set, else straight down. Lighter on the far side. */
export function gravity(M, s) { let g = s.g || [0, -1, 0]; for (const f of M.fields) if (inside(f, s.p, s.w)) g = f.g ? f.g(s.p, s.t) : [0, 0, 0]; return mul(g, TUNE.g * (1 - (1 - TUNE.far) * clamp(s.w, 0, 1))); }
export function inside(f, p, w) { if (f.w && (w < f.w[0] || w > f.w[1])) return false; const d = sub(p, f.p); if (f.R) return dot(d, d) < f.R * f.R; const l = f.q ? rot(qconj(f.q), d) : d; return Math.abs(l[0]) < f.h[0] && Math.abs(l[1]) < f.h[1] && Math.abs(l[2]) < f.h[2]; }

// ---------- gates ----------
const speedAlong = (f, v) => mul(f, len(v));
/** What each kind of gate does to a craft that flies through it. More kinds can be added here. */
export const GATES = {
  turn(s, G, m) { s.v = rot(m, s.v); s.q = qnorm(qmul(m, s.q)); },                                                                  // everything turns with the gate: angle in, angle out
  shift(s, G) { s.wt = G.to ?? 1 - s.wt; },                                                                                         // same place, same speed, other side
  convert(s, G, m, up, f) { const d = dot(s.v, up), h = len(mad(s.v, up, -d)); s.v = add(mul(f, Math.abs(d)), mul(up, h)); s.q = qlook(mad(f, up, -.05), up); }, // falling becomes forward, forward becomes rising
  keep(s) { s.v = speedAlong(fwd(s), s.v); },                                                                                       // all the speed, wherever the pilot looks
  gravity(s, G, m) { s.g = G.g ? [...G.g] : null; s.v = rot(m, s.v); s.q = qnorm(qmul(m, s.q)); },
  invert(s, G, m, up) { s.v = mad(s.v, up, -2 * dot(s.v, up)); },                                                                    // falling becomes rising
};
function gates(M, s, p0, ev) {
  for (const G of M.gates) {
    if (s.pc > 0 && s.lp === G || !here(G, s.w)) continue; const f = G.f, a = dot(sub(p0, G.p), f), b = dot(sub(s.p, G.p), f); if (!(a < 0 && b >= 0) && (G.oneWay || !(a > 0 && b <= 0))) continue;
    const k = a / (a - b), x = add(p0, mul(sub(s.p, p0), k)), o = sub(x, G.p); if (dot(o, o) > G.R * G.R) continue;
    const g = gravity(M, s), up = len(g) > .1 ? norm(mul(g, -1)) : [...s.up], e = G.exit, m = e ? qmul(e.q, qconj(G.q)) : Q1, v0 = len(s.v); GATES[G.type](s, G, m, up, e ? rot(e.q, [0, 0, -1]) : f);
    if (e) { s.p = add(add(e.p, mul(rot(m, o), Math.min(1, (e.R || G.R) / G.R) * .8)), mul(rot(e.q, [0, 0, -1]), .3)); if (e.w !== undefined) { s.w = s.wt = e.w; s.wv = 0; } } s.lp = G; s.pc = .5; s.on = null; s.ct = 9; ev.push({ e: 'gate', G, v0, v1: len(s.v), from: x, to: [...s.p] }); return;
  }
}

/** Asks for the other side. It fails when something solid fills the same place over there. */
export function shift(M, s, ev) { const to = 1 - s.wt; for (const b of M.near) if (here(b, to) && !here(b, s.w) && sdf(b, s.p, s.t, to) < -TUNE.r * .4) { ev.push({ e: 'blocked' }); return false; } s.wt = to; ev.push({ e: 'shift', to }); return true; }

/** Everything close enough to matter soon. */
export function gather(M, s) { const R = 60 + len(s.v) * 1.6; M.near = M.solids.filter(b => { const d = sub(b.p, s.p), q = R + b.rad; return dot(d, d) < q * q; }); }

/** One tick. I: { x, y: stick, kick: pressed now, up: kick held, heavy: held } */
export function step(M, s, I, ev, dt = DT) { // the flight itself always runs at DT; only the look ahead takes longer strides
  const T = TUNE; s.t += dt; s.pc -= dt; s.kb = I.kick ? T.win : s.kb - dt; s.ct += dt;
  if (s.w !== s.wt) { const d = s.wt - s.w, k = dt / T.shift; s.wv = Math.sign(d) / T.shift; if (Math.abs(d) <= k) { s.w = s.wt; } else s.w += Math.sign(d) * k; } else s.wv = 0;
  const g0 = gravity(M, s), G = len(g0), free = G < .5, F = fwd(s), R = right(s); if (!free) { s.up = norm(mul(g0, -1)); } const up = s.up, touch = s.ct < .05 && s.n, floor = touch && !free && s.on?.grip && dot(s.n, up) > T.floor; s.free = free; s.floor = !!floor; // only platforms have grip
  // ----- the stick
  let wish = add(mul(R, I.x), mul(F, I.y)), push = Math.min(1, Math.hypot(I.x, I.y));
  if (free) {
    if (I.up) wish = add(wish, top(s)); if (I.heavy) wish = sub(wish, top(s)); const l = len(wish); if (l > .05) { const d = mul(wish, 1 / l), a = T.zero * Math.min(1, l) * clamp(1 - dot(s.v, d) / T.zeroMax, 0, 1); s.v = mad(s.v, d, a * dt); const sp = len(s.v), c = dot(s.v, d); if (sp > 1 && c > -.5 * sp) { const o = norm(mad(d, s.v, -c / (sp * sp))), b = Math.min(T.zeroTurn * Math.min(1, l) * dt, sp * Math.max(0, Math.acos(clamp(c / sp, -1, 1)))); s.v = mul(norm(mad(s.v, o, b)), sp); } } else s.v = mul(s.v, 1 - T.zeroDrag * dt);
  } else {
    // forward means along the ground, even when he looks down
    const fl = norm(mad(F, up, -dot(F, up))), rl = norm(cross(fl, up)); wish = add(mul(rl, I.x), mul(fl, I.y)); if (push > .05) wish = norm(wish); s.v = mad(s.v, g0, dt * (I.heavy ? T.heavy : 1));
    if (floor) { const n = s.n, vn = dot(s.v, n), vt = mad(s.v, n, -vn), sp = len(vt); if (push > .05) { const d = norm(mad(wish, n, -dot(wish, n))); if (sp < T.run * push + .5) { const c = T.run * push - dot(vt, d); s.v = mad(s.v, d, clamp(c, 0, T.runAcc * dt)); const side = mad(vt, d, -dot(vt, d)); s.v = mad(s.v, side, -Math.min(1, 7 * dt)); } else { const e = norm(add(mul(vt, 1 / sp), mul(d, 2.6 * dt * push))), q = sp * (1 - (s.fc > .15 ? T.coast : 0) * dt); s.v = add(mul(e, q), mul(n, vn)); } } else if (s.fc > .15) s.v = mad(s.v, vt, -Math.min(1, T.stop * dt)); s.fc = (s.fc || 0) + dt; }
    else { s.fc = 0; if (Math.abs(I.x) > .04) { const d = mul(rl, Math.sign(I.x)), a = Math.min(1, Math.abs(I.x)), c = T.strafe * a - dot(s.v, d); if (c > 0) s.v = mad(s.v, d, Math.min(T.strafeAcc * a * dt, c)); } if (Math.abs(I.y) > .04) { const d = mul(fl, Math.sign(I.y)), a = Math.min(1, Math.abs(I.y)); if (dot(s.v, d) < T.air * a) s.v = mad(s.v, d, T.airAcc * a * dt); } } // across and along are pushed on their own, so a thumb held at a slant still holds a ridge
  }
  if (touch && s.on?.flow) { const k = len(s.on.flow), d = mul(s.on.flow, 1 / k); s.v = mad(s.v, d, T.flow * k * dt * clamp(1.6 - dot(s.v, d) / 50, 0, 1)); } // its length is its strength
  { const sp = len(s.v); s.v = mul(s.v, 1 - T.drag * sp * dt); }                                                                       // thin air: only felt at great speed
  // ----- the kick: off whatever he touches. Right on time it gives back what the hit took.
  if (s.kb > 0 && s.ct < T.win && s.n) { kick(s, up, free, ev, s.ct < .1 ? s.lost : 0); }
  // ----- move, in steps smaller than the craft
  const p0 = [...s.p], n = Math.max(1, Math.ceil(len(s.v) * dt / (dt > DT ? .55 : .3))), h = dt / n; for (let i = 0; i < n; i++) { s.p = mad(s.p, s.v, h); for (let k = 0; k < 3; k++) if (!collide(M, s, up, free, ev)) break; }
  if (M.gates) gates(M, s, p0, ev); if (s.lp && M.marks) p0.jump = 0; return p0;
}
function kick(s, up, free, ev, back) { const T = TUNE, d = norm(add(s.n, mul(free ? s.n : up, .45))), perfect = back > 4; s.v = mad(s.v, d, T.kick); if (perfect) s.v = mad(s.v, s.n, back * .92); s.kb = 0; s.ct = T.win + .01; s.lost = 0; s.on = null; ev.push({ e: 'kick', perfect, n: [...s.n], v: back }); }
function collide(M, s, up, free, ev) {
  const T = TUNE; let hit = null, d = 0; for (const b of M.near) { if (!here(b, s.w)) continue; const q = b.p, x = s.p[0] - q[0], y = s.p[1] - q[1], z = s.p[2] - q[2], R = b.rad + 1; if (x * x + y * y + z * z > R * R) continue; const e = sdf(b, s.p, s.t, s.w) - T.r; if (e < d) { d = e; hit = b; } } if (!hit) return false;
  sdf(hit, s.p, s.t, s.w); const n = [...N]; s.p = mad(s.p, n, -d + 1e-4); const vs = hit.move || hit.fold && s.wv ? drift(hit, s.p, s.t, s.wv) : null; let v = vs ? sub(s.v, vs) : s.v; const vn = dot(v, n);
  if (vn < 0) {
    const sp = len(v), ride = s.on === hit && s.ct < .03 && -vn < sp * .16 && !hit.bounce;
    if (ride) { const t = mad(v, n, -vn), l = len(t); v = l > 1e-6 ? mul(t, (vs ? l : sp) / l) : t; s.lost = Math.max(0, s.lost - 60 * DT); }                                 // following a curve costs nothing
    else if (hit.bounce) { v = mad(v, n, -vn * (1 + hit.bounce)); s.lost = 0; ev.push({ e: 'bounce', n, v: -vn, p: [...s.p] }); }
    else { v = mad(v, n, -vn); s.lost = -vn; if (-vn > 2) ev.push({ e: 'hit', n, v: -vn, p: [...s.p] }); }
    s.v = vs ? add(v, vs) : v;
  }
  s.n = n; s.on = hit; s.ct = 0; if (hit.bounce && vn < -3) { s.ct = .02; } if (s.kb > 0) kick(s, up, free, ev, s.lost); return true;
}
/** Turns the view: by the thumb, then level again wherever there is a pull. */
export function look(s, yaw, pitch, roll, dt) { const free = s.free, U = free ? top(s) : s.up; let q = s.q; if (yaw) q = qmul(qaxis(U, -yaw), q); if (pitch) { const f = rot(q, [0, 0, -1]), c = dot(f, U); if (free || pitch > 0 && c < .97 || pitch < 0 && c > -.97) q = qmul(qaxis(rot(q, [1, 0, 0]), pitch), q); } if (roll) q = qmul(qaxis(rot(q, [0, 0, -1]), roll), q); if (!free) { const f = rot(q, [0, 0, -1]), r = rot(q, [1, 0, 0]), a = Math.asin(clamp(dot(r, s.up), -1, 1)), b = dot(rot(q, [0, 1, 0]), s.up) < 0; const e = b ? (a >= 0 ? Math.PI - a : -Math.PI - a) : a; if (Math.abs(dot(f, s.up)) < .995) q = qmul(qaxis(f, e * (1 - Math.exp(-4.2 * dt))), q); } s.q = qnorm(q); }
/** Turns the view toward where the craft is going. */
export function follow(s, k, dt) { const sp = len(s.v); if (sp < 5) return; let d = mul(s.v, 1 / sp); if (!s.free) { const c = dot(d, s.up); d = norm(mad(mad(d, s.up, -c), s.up, clamp(c, -.72, .72) * .8 - .1)); if (len(mad(s.v, s.up, -dot(s.v, s.up))) < 4) return; } const f = fwd(s); if (dot(f, d) < -.55) return; const q = qturn(f, d), a = 1 - Math.exp(-k * dt), h = qnorm([q[0] * a, q[1] * a, q[2] * a, 1 - a + q[3] * a]); s.q = qnorm(qmul(h, s.q)); }
