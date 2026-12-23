// Puts it together: input goes into the simulation, the simulation goes onto the screen. Nothing here changes how the craft flies.
import { DT, clone, step, look, follow, gravity, fwd, right, top } from './sim.js';
import { Run } from './run.js';
import { add, sub, mul, dot, len, mix, clamp, damp, norm, rot, qlook, qmul, qaxis } from './math.js';
import { View, TONE } from './view.js';
import { Input, KEYS } from './input.js';
import { Sound } from './audio.js';
import { Menu, clock } from './menu.js';
import { first } from './maps/first.js';
const $ = id => document.getElementById(id), KEY = 'slipfold';
// ---------- what is remembered ----------
const BASE = { sens: 1, assist: -1, first: false, fov: 80, fx: true, path: true, ghost: true, hints: true, music: .6, sfx: .8, vib: true, swap: false, fixed: false, size: 1, quality: 'auto', invert: false, keys: { ...KEYS } };
let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* no storage: everything works, nothing is kept */ }
const set = { ...BASE, ...store.set, keys: { ...KEYS, ...store.set?.keys } }, rec = store.rec || {}, seen = store.seen || {}; const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ set, rec, seen })); } catch { /* full or forbidden */ } };
// ---------- the parts ----------
const MAPS = { first: first() }, canvas = $('view'); let view; try { view = new View(canvas); } catch { $('load').innerHTML = '<p>This browser cannot show 3D graphics. Try a newer one.</p>'; throw new Error('no WebGL 2'); }
const G = { mode: 'menu', M: MAPS.first, run: null, prev: [0, 0, 0], acc: 0, path: null, ghost: null, frame: 0, menuT: 0, follow: 0, slow: 1 }; const sound = new Sound(set);
const input = new Input(canvas, set, c => command(c)), menu = new Menu($('menu'), { set, rec, G, MAPS, save, apply, input, sound, act: (a, v) => act(a, v) });
const aside = q => innerWidth > innerHeight ? qmul(qaxis([0, 1, 0], .36), q) : qmul(q, qaxis([1, 0, 0], -.32)); // the course stands beside the words, not behind them
const cps = MAPS.first.cps.map(c => c.p), fin = MAPS.first.finish.p, MENU = [[add(cps[0], [26, 12, 34]), add(cps[1], [10, 6, 60])], [add(cps[1], [30, 15, 40]), add(cps[1], [-4, 4, -10])], [add(cps[2], [-34, 16, 42]), add(cps[2], [0, 8, -30])], [add(cps[2], [40, 26, -20]), add(cps[2], [0, 12, -108])], [add(cps[3], [30, 20, 34]), add(cps[3], [0, 8, -30])], [add(cps[4], [-26, 14, 30]), mix(cps[4], fin, .7)]];
view.load(G.M); G.run = new Run(G.M); view.draw(menuState(0), G.run, .016, null, null, true);
function apply() { document.body.classList.toggle('touch', input.mode === 'touch'); document.body.classList.toggle('swap', set.swap); document.documentElement.style.setProperty('--k', set.size * (Math.min(innerWidth, innerHeight) < 350 ? .88 : 1)); view.opt = { fov: set.fov, fx: set.fx ? 1 : 0, path: set.path, first: set.first }; input.show(); size(); }
let scale = 1; function size() { const top_ = { low: 1, medium: 1.5, high: 2.5, auto: 2 }[set.quality] || 2, d = Math.min(devicePixelRatio || 1, top_) * (set.quality === 'auto' ? scale : set.quality === 'low' ? .8 : 1); view.size(innerWidth, innerHeight, Math.max(.5, d)); }
addEventListener('resize', apply); addEventListener('orientationchange', () => setTimeout(apply, 250));
// ---------- what the buttons and keys do ----------
function command(c) { if (c === 'mode') { apply(); menu.refresh(); return; } if (c === 'pause' || c === 'lost') { if (G.mode === 'fly') act('pause'); else if (c === 'pause' && G.mode === 'pause') act('go on'); return; } if (G.mode !== 'fly') return; if (c === 'retry') { G.run.retry(); sound.hear('fall'); landed(); } else if (c === 'restart') act('restart'); else if (c === 'view') { set.first = !set.first; apply(); save(); toast(set.first ? 'From inside' : 'From behind', '', 900); } }
function act(a, v) {
  sound.wake(); if (a === 'play') { start(v || 'first', false, 0); } else if (a === 'practice') { start(v.map, true, v.cp); } else if (a === 'restart') { start(G.M.id, G.run.practice, G.run.practice ? G.run.cp.i : 0); }
  else if (a === 'pause') { G.mode = 'pause'; free(); $('hud').hidden = $('touch').hidden = true; menu.open('pause'); } else if (a === 'go on') { fly(); } else if (a === 'resume') { G.run.resume(); landed(); fly(); } else if (a === 'retry') { G.run.retry(); landed(); fly(); }
  else if (a === 'home') { G.mode = 'menu'; free(); $('hud').hidden = $('touch').hidden = true; menu.open('home'); } else if (a === 'full') fullscreen();
}
function free() { input.live = false; input.clear(); if (document.pointerLockElement) document.exitPointerLock?.(); }
function fly() { G.mode = 'fly'; menu.close(); $('hud').hidden = $('touch').hidden = false; input.clear(); input.live = true; if (input.mode === 'keys') canvas.requestPointerLock?.()?.catch?.(() => {}); last = performance.now(); }
function start(id, practice, cp) { G.M = MAPS[id]; if (view.M !== G.M) view.load(G.M); G.run = new Run(G.M, practice, cp); G.ghost = practice ? null : rec[id]?.full?.path || rec[id]?.any?.path || null; view.trail.length = 0; G.region = -1; landed(); fly(); hudAll(); if (practice) toast('Practice', 'Times do not count', 1600); }
/** After a jump in place nothing is drawn in between. */
function landed() { G.prev = [...G.run.s.p]; G.acc = 0; G.path = null; G.lean = 0; view.trail.length = 0; view.dist = 7; input.yaw = input.pitch = 0; }
async function fullscreen() { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; } if (!f) { menu.open('install'); return; } try { await f.call(e, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* not allowed here */ } setTimeout(apply, 200); }
$('bPause').onclick = () => act('pause'); $('bRetry').onclick = () => command('retry'); for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, () => sound.wake(), { passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'fly') act('pause'); sound.c?.suspend?.(); } else sound.c?.resume?.(); });
// ---------- short words on the screen ----------
let tT, tH; function toast(a, b = '', ms = 1700) { const t = $('toast'); t.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; t.append(s); } t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), ms); }
/** Each hint comes once, the first time it is useful. */
const HINT = { start: { touch: 'Left thumb flies. Drag on the right to look around.', keys: 'W A S D to fly, the mouse to look.', pad: 'Left stick flies, right stick looks.' }, slide: 'Heavy on the way down, light on the way up. That is where speed comes from.', fork: 'Four gates, and an orange one far below the right edge. Every way leads on.', far: 'You are on the far side. Slip brings you back, or over again.', zero: { touch: 'Nothing pulls here. Kick rises, Heavy sinks.', keys: 'Nothing pulls here. Kick rises, Heavy sinks, Q and E roll.', pad: 'Nothing pulls here. Kick rises, Heavy sinks, the bumpers roll.' }, wall: 'Kick just as you touch a wall and you keep what the hit would take.', back: 'White gates lead back. Lights you have stay lit.' };
function hint(k, ms = 6000) { if (!set.hints || seen[k]) return; seen[k] = 1; save(); const h = HINT[k], e = $('hint'); e.textContent = typeof h === 'string' ? h : h[input.mode]; e.classList.add('on'); clearTimeout(tH); tH = setTimeout(() => e.classList.remove('on'), ms); }
const buzz = ms => { if (set.vib && input.mode === 'touch') navigator.vibrate?.(ms); }; let washT = 0; const wash = (c, a) => { $('wash').style.setProperty('--c', `rgb(${c.map(x => x * 255 | 0)})`); washT = Math.max(washT, a); };
// ---------- what the simulation reports ----------
function happened(ev) {
  const s = G.run.s, R = G.run; for (const e of ev) {
    if (e.e === 'gate') { const n = e.G.back ? 'back' : e.G.type, c = TONE[n]; e.G.lit = 1; sound.hear(n); wash(c, .20); buzz(18); view.ring(e.to, e.G.exit ? rot(e.G.exit.q, [0, 0, -1]) : e.G.f, e.G.R * 1.5, c); if (e.G.exit) { G.prev = [...s.p]; view.jump(); } view.burst(e.to, 16, 14, c, norm(s.v)); G.follow = 9; if (e.G.back) hint('back'); }
    else if (e.e === 'node') { const r = e.n.reg, k = R.part(r); sound.hear('node'); buzz(10); view.ring(e.n.p, norm(s.v), 7, [.8, .95, 1], .7); view.burst(e.n.p, 14, 16, [.8, .95, 1], norm(s.v)); if (e.full) { sound.hear('region'); toast(r.name, R.count === G.M.nodes.length ? 'Everything is lit. Now the finish.' : 'complete', 1900); } where(`${r.name} ${k}/${r.nodes.length}`); cover(); }
    else if (e.e === 'cp') { sound.hear('cp'); toast(e.c.name, clock(R.time), 1500); where(''); if (e.c.i === 1) hint('fork', 7000); }
    else if (e.e === 'kick') { sound.hear(e.perfect ? 'perfect' : 'kick'); view.ring(s.p, e.n, e.perfect ? 6 : 3, e.perfect ? [.55, 1, .8] : [.7, .9, 1], .45); view.burst(s.p, e.perfect ? 22 : 8, 12, e.perfect ? [.55, 1, .8] : [.7, .9, 1], e.n); view.shake = Math.max(view.shake, e.perfect ? .7 : .3); buzz(e.perfect ? 26 : 10); if (e.perfect) wash([.4, 1, .7], .10); }
    else if (e.e === 'slip' || e.e === 'shift') { const c = e.to ? TONE.shift : TONE.turn; sound.hear('slip', e.to); wash(c, .14); view.ring(s.p, fwd(s), 9, c, .55); buzz(12); if (e.to) hint('far'); }
    else if (e.e === 'blocked') { sound.hear('blocked'); toast('Something is in the way over there', '', 900); buzz(30); }
    else if (e.e === 'bounce') { sound.hear('bounce', e.v); view.hit(e.p); view.ring(e.p, e.n, 2 + e.v * .16, [.42, 1, .8]); view.shake = Math.max(view.shake, clamp(e.v * .025, 0, .8)); buzz(14); }
    else if (e.e === 'hit') { if (e.v > 3) { sound.hear('hit', e.v); view.hit(e.p); view.shake = Math.max(view.shake, clamp(e.v * .03, 0, 1)); view.burst(e.p, Math.min(20, e.v | 0), e.v * .5, [.7, .88, 1], e.n); } if (e.v > 12) { buzz(20); if (Math.abs(e.n[1]) < .4) hint('wall'); } }
    else if (e.e === 'fall') { sound.hear('fall'); wash([.02, .03, .07], .9); landed(); buzz(40); }
    else if (e.e === 'finish') finish();
  }
}
function finish() { const R = G.run, id = G.M.id, r = rec[id] ||= {}, t = R.time, full = R.count === G.M.nodes.length, o = { t, n: R.count, all: G.M.nodes.length, path: R.path.length < 16000 ? R.path : null }; const out = { t, full, isAny: false, isFull: false, was: full ? r.full?.t : r.any?.t }; sound.hear('finish'); wash([.8, .95, 1], .5); buzz(60); view.ring(R.s.p, [0, 0, -1], 22, [1, 1, 1], 1.2); view.burst(R.s.p, 60, 30, [.8, .95, 1], norm(R.s.v)); if (!R.practice) { r.runs = (r.runs || 0) + 1; r.most = Math.max(r.most || 0, R.count); if (!r.any || t < r.any.t) { r.any = o; out.isAny = true; } if (full && (!r.full || t < r.full.t)) { r.full = o; out.isFull = true; } save(); } G.out = out; G.mode = 'done'; free(); $('hud').hidden = $('touch').hidden = true; setTimeout(() => { if (G.mode === 'done') menu.open('done'); }, 900); }
// ---------- the numbers ----------
const el = { time: $('time'), spd: $('spd'), pct: $('pct'), arc: $('arc'), needle: $('needle'), pull: $('pull'), gtx: $('gtx'), wdot: $('wdot'), wtx: $('wtx'), where: $('where'), split: $('split') }, put = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } }; let wT; const where = t => { put(el.where, t); el.where.classList.toggle('on', !!t); clearTimeout(wT); if (t) wT = setTimeout(() => el.where.classList.remove('on'), 3500); };
const cover = () => { const c = G.run.cover; put(el.pct, Math.floor(c * 100) + '%'); el.arc.style.strokeDasharray = c * 100 + ' 100'; };
function hudAll() { cover(); where(''); const b = rec[G.M.id]; put(el.split, G.run.practice ? 'practice' : b?.any ? 'best ' + clock(b.any.t) : ''); }
function hud() { const s = G.run.s; put(el.time, clock(G.run.time)); if (G.frame % 3) return; put(el.spd, String(Math.round(len(s.v)))); const g = gravity(G.M, s), l = len(g), z = l < .5; el.pull.classList.toggle('zero', z); el.pull.classList.toggle('heavy', !z && !!s.hv); if (!z) el.needle.setAttribute('transform', `rotate(${(Math.atan2(-dot(g, right(s)), -dot(g, top(s))) * 180 / Math.PI).toFixed(0)} 20 20)`); put(el.gtx, (l / 22 * (s.hv ? 1.5 : 1)).toFixed(l < .5 ? 0 : 1) + ' g'); el.wdot.style.transform = `translateX(${(s.w * 36).toFixed(1)}px)`; put(el.wtx, s.w > .5 ? 'far' : 'near'); document.body.classList.toggle('free', !!s.free); }
// ---------- behind the menu the camera drifts along the course ----------
function menuState(dt) { G.menuT += dt; const P = MENU, n = P.length, x = G.menuT * .05 % n, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = P[i], b = P[(i + 1) % n], p = mix(a[0], b[0], k), d = mix(a[1], b[1], k), w = Math.sin(G.menuT * .16) > .72 ? 1 : 0; G.mw = damp(G.mw || 0, w, 3, dt); return { p, v: mul(norm(sub(b[0], a[0])), 14), q: aside(qlook(sub(d, p), [0, 1, 0])), up: [0, 1, 0], w: G.mw, wt: w, t: G.menuT, free: false }; }
// ---------- the loop ----------
let last = performance.now(), slowT = 0, slowN = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.1, (now - last) / 1000); last = now; if (dt <= 0 || G.mode === 'still') return; G.frame++; tune(dt); washT = Math.max(0, washT - dt * 1.5); $('wash').style.opacity = washT.toFixed(3);
  if (G.mode === 'menu') { input.gamepad(dt); sound.feel(0, G.mw || 0, false, dt); view.draw(menuState(dt), G.run, dt, null, null, true); return; }
  const R = G.run, s = R.s; if (G.mode === 'pause') { input.gamepad(dt); sound.feel(0, s.w, false, dt); if (G.frame % 4 === 0) view.draw(s, R, dt, G.path, null, false); return; }
  if (G.mode === 'done') { G.slow = damp(G.slow, .12, 3, dt); const e = { ...s, p: add(s.p, mul(s.v, dt * G.slow)), t: s.t + dt }; s.p = e.p; s.t = e.t; sound.feel(8, s.w, true, dt); view.draw(s, R, dt, null, null, false); return; } G.slow = 1;
  const I = input.read(dt), ev = []; s.hv = I.heavy; look(s, I.yaw, I.pitch, s.free ? I.roll : 0, dt);
  // when he lets go of the view it swings gently toward the flight
  const as = set.assist < 0 ? (input.mode === 'keys' ? 0 : 1) : set.assist; G.follow = input.idle > (as > 1 ? .25 : .45) ? G.follow + dt : 0; if (as && !s.free && G.follow > 0 && R.going) follow(s, (as > 1 ? 4.6 : 2.6) * clamp(G.follow * 2.5, 0, 1), dt); else if (as && s.free && G.follow > .5 && len(s.v) > 9 && !I.roll) follow(s, .7, dt);
  G.acc += dt; let n = 0; while (G.acc >= DT && n++ < 14 && !R.done) { const [k, sl] = input.take(); G.prev = [...s.p]; const S0 = R.s; R.tick({ x: I.x, y: I.y, kick: k, up: I.up, heavy: I.heavy, shift: sl }, ev); if (R.s !== S0) G.prev = [...R.s.p]; else if (len(sub(R.s.p, G.prev)) > 5) G.prev = [...R.s.p]; G.acc -= DT; if (R.s !== S0) break; } if (n >= 14) G.acc = 0;
  if (ev.length) happened(ev); const q = R.s; q.hv = I.heavy; if (G.mode !== 'fly') { view.draw(q, R, dt, null, null, false); return; }
  if (!R.going) hint('start', 7000); else if (q.free && !G.wasFree) hint('zero'); if (R.going && q.on?.look === 'pipe') hint('slide', 7000); G.wasFree = q.free;
  if (set.path && G.frame % 4 === 0) G.path = ahead(R, I); hud(); sound.feel(len(q.v), q.w, true, dt); const a = clamp(G.acc / DT, 0, 1), show = { ...q, p: mix(G.prev, q.p, a), t: q.t - DT * (1 - a) }; view.draw(show, R, dt, G.path, set.ghost ? G.ghost : null, false);
}
/** The same simulation, run a little further: where he will be if his thumbs stay as they are. */
function ahead(R, I) { const c = clone(R.s), far = 24 + len(c.v) * 1.7, all = R.M, M = { gates: all.gates, fields: all.fields, near: all.near.filter(b => len(sub(b.p, c.p)) - b.rad < far) }, out = [{ p: [...c.p], w: c.w }], ev = [], J = { x: I.x, y: I.y, kick: false, up: I.up, heavy: I.heavy }; if (len(c.v) < 3 && !I.y && !I.x) return null; for (let i = 1; i <= 75; i++) { ev.length = 0; step(M, c, J, ev, DT * 2); const j = ev.some(e => e.e === 'gate' && e.G.exit); if (i % 3 === 0 || j) out.push({ p: [...c.p], w: c.w, jump: j }); if (j) break; } return out; }
/** Fewer pixels when the pictures come too slowly, more when there is time. */
function tune(dt) { if (set.quality !== 'auto') return; slowT += dt; slowN++; if (slowT < 1.6) return; const f = slowN / slowT; slowT = slowN = 0; const w = scale; if (f < 48) scale = Math.max(.45, scale * (f < 30 ? .72 : .86)); else if (f > 57 && scale < 1) scale = Math.min(1, scale * 1.07); if (Math.abs(w - scale) > .02) size(); }
apply(); menu.open('home'); requestAnimationFrame(frame); (document.fonts?.ready || Promise.resolve()).then(() => $('load').classList.add('off')); window.SLIPFOLD = { G, set, rec, view, input, sound, act, menu, seen, ahead, hud };
