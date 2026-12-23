// One attempt at a map: the clock, what has been covered, checkpoints and starting again.
import { sub, dot, add, mul, mad, rot, qconj, len } from './math.js';
import { DT, newState, step, shift, gather } from './sim.js';
/** Nearest distance from a point to the path flown in one tick. */
const pass = (a, b, p) => { const d = sub(b, a), l = dot(d, d), k = l > 1e-9 ? Math.max(0, Math.min(1, dot(sub(p, a), d) / l)) : 0, q = sub(mad(a, d, k), p); return dot(q, q); };
export class Run {
  constructor(M, practice = false, cp = 0) { this.M = M; this.practice = practice; this.lit = new Uint8Array(M.nodes.length); this.count = 0; this.time = 0; this.going = false; this.done = false; this.cp = M.cps[cp]; this.falls = 0; this.path = []; this.pn = 0; this.ticks = 0; this.spawn(); }
  spawn() { const c = this.cp, t = this.s ? this.s.t : 0; this.s = newState(add(c.p, [0, .72, 0]), c.q, c.w || 0); this.s.t = t; this.s.g = c.g || null; gather(this.M, this.s); this.idle = 0; }
  get cover() { return this.M.nodes.length ? this.count / this.M.nodes.length : 1; }
  full(r) { return r.nodes.every(n => this.lit[n.i]); }
  part(r) { return r.nodes.filter(n => this.lit[n.i]).length; }
  retry() { if (this.done) return; this.falls++; this.spawn(); }
  /** I as in sim.step, plus shift: pressed now. */
  tick(I, ev) {
    const M = this.M, s = this.s; if (this.done) return; if (!this.going && (I.x || I.y || I.kick || I.shift || I.up)) this.going = true; if (this.going) this.time += DT; else s.t = 0; // the world waits as well, so every run meets the same walls at the same moment
    if (this.ticks++ % 10 === 0) gather(M, s); if (I.shift) shift(M, s, ev); const was = ev.length, p0 = step(M, s, I, ev), jump = ev.slice(was).some(e => e.e === 'gate' && e.G.exit); if (jump) gather(M, s);
    if (this.going && this.pn++ % 12 === 0 && this.path.length < 24000) this.path.push(+s.p[0].toFixed(1), +s.p[1].toFixed(1), +s.p[2].toFixed(1), +s.w.toFixed(1));
    if (!jump) for (const n of M.nodes) if (!this.lit[n.i] && (!n.w || s.w >= n.w[0] && s.w <= n.w[1]) && pass(p0, s.p, n.p) < n.r * n.r) { this.lit[n.i] = 1; this.count++; ev.push({ e: 'node', n, full: this.full(n.reg) }); }
    for (const c of M.cps) { if (c === this.cp) continue; const T = c.near; if (T && !this.seen?.has(c.i) && pass(p0, s.p, T.p) < T.r * T.r) { (this.seen ||= new Set()).add(c.i); this.cp = c; ev.push({ e: 'cp', c }); continue; } const l = rot(qconj(c.q), sub(s.p, c.p)); if (Math.abs(l[0]) < c.hx && Math.abs(l[2]) < c.hz && l[1] > -.5 && l[1] < 9) { this.cp = c; s.g = c.g || null; ev.push({ e: 'cp', c }); } }
    const F = M.finish; if (F && !jump) { const a = dot(sub(p0, F.p), F.f), b = dot(sub(s.p, F.p), F.f); if (a < 0 && b >= 0 && pass(p0, s.p, F.p) < F.R * F.R) { this.done = true; ev.push({ e: 'finish' }); return; } }
    const c = this.cp; if (s.p[1] < (M.low?.(s.p) ?? c.low) || len(sub(s.p, c.p)) > (c.far || 520)) { this.falls++; ev.push({ e: 'fall', p: [...s.p] }); this.spawn(); }
  }
  /** After the finish with places left to see: the same run goes on. */
  resume() { this.done = false; this.spawn(); }
}
