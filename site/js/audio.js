// All sound is made here, note by note. The music has layers that come in with speed, and it changes colour on the far side.
import { clamp, damp, lerp } from './math.js';
const HZ = n => 440 * 2 ** ((n - 69) / 12), BPM = 116, S16 = 60 / BPM / 4;
const NEAR = [[38, 57, 60, 64, 65], [34, 57, 58, 62, 65], [41, 57, 60, 64, 67], [36, 55, 59, 62, 64]], FAR = [[38, 57, 61, 64, 68], [34, 56, 60, 62, 65], [43, 57, 59, 64, 66], [40, 56, 59, 63, 66]], ARP = [1, 3, 2, 4, 3, 1, 4, 2, 3, 4, 1, 3, 2, 4, 3, 4], SCALE = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];
export class Sound {
  constructor(set) { this.set = set; this.e = 0; this.w = 0; this.i = 0; this.combo = 0; this.last = -9; }
  /** Browsers only allow sound after a touch. */
  wake() { if (!this.c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.build(new A({ latencyHint: 'interactive' })); } catch { return; } } if (this.c.state !== 'running') this.c.resume?.().catch(() => {}); }
  build(c) {
    this.c = c; const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, f = (t, q, k = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = q; n.Q.value = k; return n; }; this.out = c.createDynamicsCompressor(); this.out.threshold.value = -16; this.out.ratio.value = 12; this.out.attack.value = .002; const end = g(.8); this.out.connect(end); end.connect(c.destination); this.mus = g(0); this.sfx = g(this.set.sfx); this.tone = f('lowpass', 1200); this.tone.connect(this.mus); const all = g(3.4), fx = g(1.7); all.connect(this.out); this.mus.connect(all); this.sfx.connect(fx); fx.connect(all);
    const d = c.createDelay(1), fb = g(.38), lp = f('lowpass', 2300); d.delayTime.value = S16 * 3; this.echo = g(1); this.echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.mus); this.echoFx = g(1); const d2 = c.createDelay(1), f2 = g(.33), l2 = f('lowpass', 2600); d2.delayTime.value = .21; this.echoFx.connect(d2); d2.connect(l2); l2.connect(f2); f2.connect(d2); l2.connect(this.sfx);
    const n = c.createBuffer(1, c.sampleRate * .2, c.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; this.noise = n; this.next = c.currentTime + .1; this.timer = setInterval(() => this.plan(), 50);
  }
  note(o) { const c = this.c, t = o.t || c.currentTime, q = c.createOscillator(), g = c.createGain(); q.type = o.type || 'triangle'; q.frequency.setValueAtTime(o.f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.slide || o.d)); if (o.det) q.detune.value = o.det; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + (o.a || .004) + o.d); q.connect(g); g.connect(o.out || this.sfx); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(o.out === this.tone ? this.echo : this.echoFx); } q.start(t); q.stop(t + (o.a || .004) + o.d + .05); }
  tick(t, v, hz, d) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(this.mus); s.start(t); s.stop(t + d + .02); }
  /** Once per frame: speed, side, whether a game is on. */
  feel(speed, w, playing, dt) { this.e = damp(this.e, playing ? clamp((speed - 6) / 44, 0, 1) : .22, playing ? 1.4 : .8, dt); this.w = w; if (!this.c) return; const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.set.music * .62 * (playing === false ? .8 : 1), t, .2); this.sfx.gain.setTargetAtTime(this.set.sfx, t, .05); this.tone.frequency.setTargetAtTime(lerp(700, 5200, this.e ** 1.3) * (1 - w * .45), t, .12); }
  plan() { const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05; while (this.next < c.currentTime + .16) { if (this.set.music > .01) this.beat(this.next, this.i); this.i++; this.next += S16; } }
  beat(t, i) {
    const e = this.e, bar = Math.floor(i / 16), s = i % 16, C = (this.w > .5 ? FAR : NEAR)[Math.floor(bar / 2) % 4], out = this.tone;
    if (i % 32 === 0) for (const [k, n] of C.slice(1).entries()) for (const d of [-7, 7]) this.note({ t, f: HZ(n), type: 'sawtooth', det: d + k, v: .026, a: 1.1, d: S16 * 32 - .3, out });
    if (i % 32 === 0) this.note({ t, f: HZ(C[0]), type: 'sine', v: .16, a: .5, d: S16 * 32 - .4, out });
    const on = e > .55 || e > .12 && s % 2 === 0 || s % 8 === 0; if (on) { const n = C[ARP[(s + bar * 3) % 16]] + 12 + (s % 8 === 6 && e > .4 ? 12 : 0); this.note({ t, f: HZ(n), type: 'triangle', v: .052 + e * .045, d: .22 + (1 - e) * .5, wet: .55, out }); }
    if (e > .24 && s % 4 !== 0) this.note({ t, f: HZ(C[0] + (s % 8 === 7 ? 12 : 0)), type: 'sawtooth', v: .10 * clamp((e - .24) * 3, 0, 1), d: .13, out });
    if (e > .32 && s % 4 === 0) this.note({ t, f: 135, to: 44, slide: .09, type: 'sine', v: .42 * clamp((e - .32) * 4, .2, 1), d: .24, out: this.mus }), this.note({ t, f: 900, to: 160, slide: .025, type: 'triangle', v: .10 * clamp((e - .32) * 4, .2, 1), d: .035, out: this.mus }); // the click is what a phone speaker can play
    if (e > .5 && s % 4 === 2) this.tick(t, .055 * clamp((e - .5) * 4, 0, 1), 7600, .045); if (e > .66 && (s === 4 || s === 12)) this.tick(t, .085, 1700, .12); if (e > .78 && s % 2 === 1) this.tick(t, .02, 9500, .025);
  }
  // ----- what happens in the flight
  hear(n, a = 0) {
    const c = this.c; if (!c || c.state !== 'running' || this.set.sfx < .01) return; const t = c.currentTime, N = o => this.note(o);
    if (n === 'kick') { N({ f: 260, to: 100, d: .14, v: .34, type: 'sine' }); N({ f: 460, to: 760, d: .11, v: .15 }); }
    else if (n === 'perfect') { N({ f: 190, to: 70, d: .2, v: .4, type: 'sine' }); [74, 81, 86].forEach((m, i) => N({ t: t + i * .035, f: HZ(m), d: .4, v: .13, wet: .5 })); }
    else if (n === 'node') { this.combo = t - this.last < 9 ? Math.min(9, this.combo + 1) : 0; this.last = t; const m = SCALE[this.combo]; N({ f: HZ(m), d: .5, v: .17, wet: .6 }); N({ t: t + .06, f: HZ(m + 12), d: .7, v: .1, wet: .6, type: 'sine' }); }
    else if (n === 'region') [62, 69, 74, 77, 81].forEach((m, i) => N({ t: t + .1 + i * .07, f: HZ(m), d: .8, v: .08, wet: .6 }));
    else if (n === 'slip') { const u = a > .5; for (const d of [-9, 9]) N({ f: u ? 520 : 260, to: u ? 260 : 520, slide: .18, det: d, d: .28, v: .12, wet: .5 }); N({ f: u ? 130 : 98, d: .25, v: .16, type: 'sine' }); }
    else if (n === 'blocked') { N({ f: 150, d: .09, v: .16, type: 'square' }); N({ t: t + .1, f: 120, d: .12, v: .14, type: 'square' }); }
    else if (n === 'bounce') N({ f: 170 + a * 5, to: 330 + a * 8, slide: .08, d: .2, v: clamp(.13 + a * .009, 0, .3), wet: .3 });
    else if (n === 'hit') { N({ f: 170, to: 70, d: .13, v: clamp(a * .018, .04, .34), type: 'sine' }); N({ f: 420, to: 190, d: .06, v: clamp(a * .008, .02, .14) }); }
    else if (n === 'fall') N({ f: 392, to: 98, slide: .45, d: .5, v: .15, wet: .4 });
    else if (n === 'cp') { N({ f: HZ(69), d: .35, v: .14, wet: .5 }); N({ t: t + .1, f: HZ(76), d: .6, v: .14, wet: .5 }); }
    else if (n === 'finish') [50, 62, 69, 74, 77, 81, 86].forEach((m, i) => N({ t: t + i * .09, f: HZ(m), d: 1.8, v: .075, wet: .6 }));
    else if (n === 'ui') N({ f: HZ(81), d: .07, v: .06, type: 'sine' });
    else if (n in GATE) GATE[n].forEach((m, i) => N({ t: t + i * .045, f: HZ(m), d: .5, v: .13, wet: .6, type: i ? 'triangle' : 'sine' }));
  }
}
const GATE = { turn: [50, 69, 74, 81], shift: [49, 68, 73, 80], convert: [38, 62, 66, 74, 78], keep: [50, 74, 81, 86], gravity: [57, 76, 83, 88], invert: [81, 74, 69, 62], back: [74, 69] };
