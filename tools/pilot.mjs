// A pilot that only has the player's own controls: turn the view, push the stick, kick, make itself heavy, shift.
import { DT, fwd, look } from '../site/js/sim.js'; import { sub, dot, len, norm, mad, clamp, cross, rot, mul } from '../site/js/math.js';
/** Flies through a list of points: [x, y, z, { r, kick, heavy, shift, slow, wait }]. Returns what happened. */
export function fly(run, pts, secs, o = {}) {
  const ev = [], log = []; let i = 0, t = 0, stuck = 0; const s0 = run.s; let falls = run.falls, max = 0, did = {};
  for (; t < secs && !run.done; t += DT) {
    const s = run.s; if (o.until?.(run)) break; if (run.falls > falls) { falls = run.falls; if (o.stop !== false) { log.push('fell on the way to ' + i + ' at ' + ev.filter(e => e.e === 'fall').pop()?.p.map(Math.round)); break; } i = 0; did = {}; }
    const P = pts[i]; if (!P) break; const a = P[3] || {}, d = sub(P, s.p), D = len(d); if (D < (a.r || 4)) { log.push(i + '@' + run.time.toFixed(1) + 's ' + len(s.v).toFixed(0)); i++; did = {}; continue; } if (!s.free && D < 14 && !s.floor && dot(d, s.v) < 0 && i < pts.length - 1) { log.push(i + ' passed ' + D.toFixed(1)); i++; did = {}; continue; }
    const up = s.up, f = fwd(s), I = { x: 0, y: 0, kick: false, up: false, heavy: false, shift: false }; max = Math.max(max, len(s.v));
    // view toward the point
    const dn = norm(d); if (s.free) { const r = rot(s.q, [1, 0, 0]), u = rot(s.q, [0, 1, 0]); look(s, clamp(dot(dn, r), -1, 1) * 5 * DT, clamp(dot(dn, u), -1, 1) * 5 * DT, 0, DT); const w = sub(mul(dn, Math.min(a.v || 26, D * 1.1)), s.v); I.x = clamp(dot(w, r) * .3, -1, 1); I.y = clamp(dot(w, f) * .3, -1, 1); const h = dot(w, u); I.up = h > 1.5; I.heavy = h < -1.5; }
    else { const st = s.n && s.ct < .08 ? dot(s.n, up) : 1, surf = st < .7 && st > .2 && s.on?.look === 'fin', fl = norm(mad(f, up, -dot(f, up))), al = norm(cross(s.n || up, up)), dl = surf ? mul(al, Math.sign(dot(al, s.v))) : norm(mad(d, up, -dot(d, up))), r = norm(cross(fl, up)); look(s, clamp(dot(dl, r) * 5, -4, 4) * DT, clamp(((a.pitch ?? -.05) - dot(f, up)) * 5, -4, 4) * DT, 0, DT); const vl = mad(s.v, up, -dot(s.v, up)), lat = dot(d, r), T = Math.max(.35, D / Math.max(12, len(vl))); I.x = clamp((lat / T - dot(vl, r)) * .35, -1, 1); if (Math.abs(I.x) < .06) I.x = 0; I.y = a.slow && dot(vl, dl) > a.slow ? -1 : dot(vl, dl) < 24 ? 1 : 0; const nu = s.n && s.ct < .08 ? dot(s.n, up) : 1; if (surf && !a.free) { const into = -Math.sign(dot(s.n, r)), want = dot(d, up) / T - dot(s.v, up); I.x = into * clamp(.6 + want * .14, -.2, 1); } if (a.side !== undefined) I.x = a.side; if (a.heavy) I.heavy = true; }
    if (a.kick !== undefined && !did.k && (a.kick === true ? s.ct < .05 : len(sub(s.p, a.kick)) < (a.kr || 3))) { I.kick = true; did.k = 1; } if (a.wall && s.ct < .04 && !s.floor && Math.abs(dot(s.n, up)) < .3) I.kick = true; if (a.shift !== undefined && s.wt !== a.shift && !did.s && (!a.air || s.ct > .08)) { I.shift = true; did.s = 1; }
    run.tick(I, ev); if (!s.p.every(Number.isFinite)) { log.push('NaN'); break; }
  }
  return { at: i, of: pts.length, t: +t.toFixed(1), max: +max.toFixed(0), log, ev, p: run.s.p.map(x => +x.toFixed(1)), v: run.s.v.map(x => +x.toFixed(1)), ok: i >= pts.length || run.done };
}
export const show = (n, r, run) => console.log((r.ok ? 'ok   ' : 'FAIL ') + n, r.t + ' s, top speed ' + r.max + ', lights ' + run.count, r.ok ? '' : JSON.stringify([r.at + '/' + r.of, r.log.slice(-5), 'at', r.p, 'v', r.v]));
