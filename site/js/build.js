// Tools for making maps: platforms, tracks that bend in any direction, gates, regions and checkpoints.
import { add, sub, mul, mad, dot, cross, norm, rot, qmul, qaxis, qlook, Q1 } from './math.js';
import { finish } from './shapes.js';
const RAD = Math.PI / 180, U = [0, 1, 0]; export const NEAR = [-9, .5], FAR = [.5, 9], BOTH = [-9, 9];
export const dir = (yaw, pitch = 0) => { const y = yaw * RAD, p = pitch * RAD; return [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)]; };
export const face = (yaw, pitch = 0, roll = 0) => { const q = qlook(dir(yaw, pitch), Math.abs(pitch) > 89 ? dir(yaw, 0) : U); return roll ? qmul(q, qaxis([0, 0, -1], roll * RAD)) : q; };
export class Builder {
  constructor(id, name, line) { Object.assign(this, { id, name, line, solids: [], gates: [], fields: [], regions: [], cps: [], near: [], deco: [] }); }
  add(s) { this.solids.push(finish(s)); return s; }
  box(p, h, o = {}) { return this.add({ kind: 'box', p, h, ...o }); }
  /** A floor: p is the middle of its top. */
  pad(p, hx, hz, o = {}) { const th = o.th || .7, q = o.q || [...Q1]; return this.box(mad(p, rot(q, U), -th), [hx, th, hz], { look: 'pad', grip: 1, ...o }); }
  /** A long ridge to surf on, both sides steep. p: middle of the ridge line. */
  fin(p, yaw, pitch, L, o = {}) { const h = o.h || 14, w = o.w || 10.2, q = face(yaw, pitch); return this.add({ kind: 'prism', p, q, pts: [[0, 0], [w, -h], [-w, -h]], hz: L / 2, look: 'fin', ...o }); }
  /** A wall along yaw. p: its middle. */
  wall(p, yaw, L, H, o = {}) { return this.box(p, [o.th || .6, H / 2, L / 2], { q: face(yaw, o.pitch || 0, o.roll || 0), look: 'wall', ...o }); }
  region(name, hint) { const r = { name, hint, i: this.regions.length, nodes: [] }; this.regions.push(r); return r; }
  node(r, p, o = {}) { const n = { p, r: o.r || 5, w: o.w, reg: r, i: 0, f: o.f }; r.nodes.push(n); return n; }
  gate(type, p, q, o = {}) { const G = { type, p, q, R: 3.4, w: BOTH, f: rot(q, [0, 0, -1]), ...o }; this.gates.push(G); return G; }
  field(f) { this.fields.push(f); return f; }
  /** Where he starts again. low: how deep he may fall before that. */
  cp(name, p, yaw, o = {}) { const c = { name, p, q: face(yaw, o.pitch || 0), hx: 12, hz: 10, low: p[1] - 70, i: this.cps.length, ...o }; this.cps.push(c); return c; }
  /** A small white gate back to an earlier checkpoint. */
  back(i, p, to) { const G = this.gate('turn', add(p, [0, 3.2, 0]), face(180), { R: 3, back: 1, oneWay: 1 }); G.toCp = to; return G; }
  track(p, yaw, pitch, R, A, o = {}) { return new Track(this, p, face(yaw, pitch), R, A, o); }
  done() { for (const G of this.gates) if (G.toCp !== undefined) { const c = this.cps[G.toCp]; G.exit = { p: add(c.p, [0, 1.6, 0]), q: c.q, R: 1.5 }; } let i = 0; this.nodes = this.regions.flatMap(r => r.nodes); for (const n of this.nodes) n.i = i++; this.near = this.solids; return this; }
}
/** A channel that is laid like a railway: straight on, left and right, up and down. p runs along the bottom. */
class Track {
  constructor(B, p, q, R, A, o) { this.B = B; this.q = q; this.R = R; this.A = A; this.o = o; this.p = mad(p, this.up, R); this.pts = []; }
  get f() { return rot(this.q, [0, 0, -1]); } get up() { return rot(this.q, U); } get r() { return rot(this.q, [1, 0, 0]); } get bottom() { return mad(this.p, this.up, -this.R); }
  go(L, o = {}) { this.B.add({ kind: 'pipe', p: mad(this.p, this.f, L / 2), q: [...this.q], R: this.R, A: this.A, hz: L / 2, look: 'pipe', ...this.o, ...o }); for (let q = 12; q <= L; q += 12) this.pts.push(mad(mad(this.p, this.f, q), this.up, 1.2 - this.R)); this.p = mad(this.p, this.f, L); return this; }
  bend(X, c, M, T, bank, o) { const f = this.f, Y = cross(f, X), D = rot(qaxis(f, bank), mul(this.up, -1)), b = Math.atan2(dot(D, X), -dot(D, Y)); this.B.add({ kind: 'bend', p: c, q: qlook(mul(f, -1), Y), M, T, R: this.R, A: this.A, b, look: 'pipe', ...this.o, ...o }); for (let n = Math.ceil(M * T / 12), i = 1; i <= n; i++) { const a = T * i / n; this.pts.push(add(add(c, add(mul(X, M * Math.cos(a)), mul(f, M * Math.sin(a)))), mul(rot(qaxis(norm(cross(X, f)), a), D), this.R - 1.2))); } this.p = add(c, add(mul(X, M * Math.cos(T)), mul(f, M * Math.sin(T)))); this.q = qmul(qaxis(norm(cross(X, f)), T), this.q); return this; }
  /** Degrees to the left (or right when negative), M: radius of the turn. */
  turn(a, M, o = {}) { const s = a > 0 ? 1 : -1, l = mul(this.r, -s); return this.bend(mul(l, -1), mad(this.p, l, M), M, Math.abs(a) * RAD, 0, o); }
  /** Degrees up (or down when negative). M is measured to the middle of the channel. */
  climb(a, M, o = {}) { const u = mul(this.up, a > 0 ? 1 : -1); return this.bend(mul(u, -1), mad(this.p, u, M), M, Math.abs(a) * RAD, 0, o); }
  mark(r, lift = 2.4, back = 0, o = {}) { this.B.node(r, mad(mad(this.p, this.up, -this.R + lift), this.f, -back), { f: this.f, w: this.o.w, r: Math.min(this.R * .75, 6), ...o }); return this; }
}
