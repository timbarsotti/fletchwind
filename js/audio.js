'use strict';
// Audio: everything is synthesised, no sound files.
const Snd = (function () {
  let ctx, master, music, noiseBuf, windGain, next = 0, beat = 0; const o = { vol: .7, mus: .6, battle: 0, night: 0 };
  o.init = () => {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); const comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); music = ctx.createGain(); master.connect(comp); music.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = ctx.createBufferSource(), f = ctx.createBiquadFilter(); w.buffer = noiseBuf; w.loop = true; f.type = 'lowpass'; f.frequency.value = 420; windGain = ctx.createGain(); windGain.gain.value = 0; w.connect(f).connect(windGain).connect(master); w.start(); o.set();
    } catch (e) { ctx = null; }
  };
  o.set = () => { if (ctx) { master.gain.value = o.vol; music.gain.value = o.mus * .55; } };
  o.quiet = q => { if (ctx) q ? ctx.suspend() : ctx.resume(); };
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, d, type = 'sine', v = .2, to = f, t = 0, a = .005, out = master) { if (!ctx) return; t += ctx.currentTime; const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); env(g, t, a, d, v); s.connect(g).connect(out); s.start(t); s.stop(t + a + d + .05); }
  function hiss(d, f, v = .3, type = 'bandpass', to = f, t = 0, q = 1, a = .004) { if (!ctx) return; t += ctx.currentTime; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, d, v); s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  const S = {
    draw() { hiss(.4, 500, .1, 'bandpass', 1100, 0, 6, .15); tone(120, .4, 'triangle', .05, 190); }, shoot() { hiss(.16, 2600, .32, 'bandpass', 700); tone(260, .14, 'triangle', .3, 90); }, thunk() { tone(170, .12, 'triangle', .45, 60); hiss(.07, 1200, .3); }, hit() { hiss(.1, 900, .45); tone(220, .1, 'square', .1, 90); },
    crit() { S.hit(); tone(1180, .3, 'triangle', .2); tone(1760, .35, 'sine', .14, 1760, .04); }, clink() { tone(2100, .1, 'square', .06, 1700); hiss(.05, 4000, .2); }, coin() { tone(1319, .09, 'square', .05); tone(1976, .22, 'square', .05, 1976, .07); }, hurt() { tone(300, .22, 'sawtooth', .17, 90); hiss(.15, 500, .4); },
    heal() { [659, 784, 988].forEach((f, i) => tone(f, .25, 'sine', .13, f, i * .08)); }, step() { hiss(.05, 700 + Math.random() * 500, .055); }, jump() { hiss(.12, 600, .12, 'bandpass', 1300); }, land() { hiss(.12, 300, .3, 'lowpass'); }, glide() { hiss(.35, 500, .3, 'bandpass', 1500, 0, 1, .06); }, dodge() { hiss(.2, 900, .22, 'bandpass', 2400); },
    boom() { hiss(.9, 700, .9, 'lowpass', 60); tone(110, .6, 'sine', .6, 28); }, slam() { hiss(.5, 400, .7, 'lowpass', 60); tone(80, .4, 'sine', .6, 30); }, fire() { hiss(.5, 800, .3, 'bandpass', 300); }, roar() { tone(150, 1.3, 'sawtooth', .26, 55, 0, .12); tone(97, 1.4, 'square', .16, 42, .03, .1); hiss(1.3, 900, .4, 'bandpass', 220, 0, .7, .1); }, charge() { tone(130, 1.3, 'sawtooth', .07, 700, 0, .4); }, cluck() { tone(900, .07, 'square', .06, 500); tone(1000, .1, 'square', .06, 600, .1); }, baa() { tone(420, .5, 'sawtooth', .05, 340, 0, .05); }, growl() { tone(120, .35, 'sawtooth', .12, 75); }, screech() { tone(1500, .25, 'sawtooth', .05, 700); }, pop() { tone(500, .1, 'sine', .25, 150); hiss(.12, 1500, .25); }, splash() { hiss(.6, 1400, .5, 'lowpass', 300); }, talk() { tone(300 + Math.random() * 160, .06, 'triangle', .06); }, no() { tone(200, .15, 'square', .05, 150); },
    neigh() { tone(700, .5, 'sawtooth', .07, 420, 0, .05); tone(1050, .45, 'triangle', .08, 560, .05, .05); hiss(.4, 1800, .08, 'bandpass', 900, .1); }, hoof() { tone(110, .06, 'triangle', .16, 60); hiss(.04, 700, .1); }, sizzle() { hiss(.9, 3200, .22, 'bandpass', 2400); [0, .22, .4].forEach(t => tone(170 + Math.random() * 60, .1, 'sine', .14, 260, t)); }, munch() { [0, .13, .26].forEach(t => hiss(.07, 1500, .2, 'bandpass', 800, t)); }, gulp() { [0, .14, .28].forEach((t, i) => tone(260 + i * 60, .1, 'sine', .22, 420 + i * 60, t)); }, door() { hiss(.25, 400, .3, 'lowpass', 200); tone(180, .2, 'triangle', .12, 120); }, sleep() { [523, 440, 349, 294].forEach((f, i) => tone(f, .8, 'sine', .13, f, i * .28)); }, bones() { [0, .06, .13].forEach(t => tone(900 + Math.random() * 500, .04, 'square', .05, 600, t)); }, shade() { tone(300, .9, 'sine', .12, 130, 0, .2); },
    open() { tone(160, .3, 'sawtooth', .06, 260); [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .12, f, .25 + i * .09)); }, quest() { [392, 523, 659].forEach((f, i) => tone(f, .4, 'triangle', .14, f, i * .11)); }, fanfare() { [[523, 0], [659, .14], [784, .28], [1047, .42], [784, .62], [1047, .76]].forEach(([f, t]) => { tone(f, .5, 'triangle', .17, f, t); tone(f / 2, .5, 'sine', .12, f / 2, t); }); }, down() { [440, 392, 330, 220].forEach((f, i) => tone(f, .6, 'triangle', .14, f, i * .22)); }
  };
  o.p = k => ctx && S[k] && S[k]();
  const piano = (f, t, v) => { tone(f, 2.2, 'sine', v, f, t, .004, music); tone(f * 2, 1, 'sine', v * .3, f * 2, t, .004, music); tone(f * 3, .4, 'sine', v * .1, f * 3, t, .004, music); };
  const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
  o.tick = (speed, height) => { // sparse piano while roaming, drums and bass in a boss fight
    if (!ctx || ctx.state !== 'running') return; windGain.gain.value = damp(windGain.gain.value, .03 + clamp(height / 90) * .07 + speed * .006, 1, .016); if (ctx.currentTime < next) return;
    if (o.battle) { const b = beat++ % 16, root = [73.4, 73.4, 87.3, 65.4][Math.floor(beat / 16) % 4]; next = ctx.currentTime + .19; if (b % 4 === 0) tone(95, .16, 'sine', .6, 40, 0, .003, music); if (b % 8 === 4) tone(190, .1, 'triangle', .3, 90, 0, .003, music); if ([0, 3, 6, 8, 11, 14].includes(b)) tone(root, .22, 'sawtooth', .13, root, 0, .01, music); if (b % 2 === 0 && Math.random() < .55) tone(pick([293.7, 349.2, 440, 523.3, 587.3]), .3, 'triangle', .12, undefined, 0, .01, music); }
    else { const n = 1 + Math.floor(Math.random() * 4); let k = Math.floor(Math.random() * PENTA.length), t = 0; for (let i = 0; i < n; i++) { piano(PENTA[k] * (o.night ? .5 : 1), t, .16); if (!i && Math.random() < .5) piano(PENTA[k % 5] / 2, t, .13); k = clamp(k + pick([-2, -1, 1, 2, 3]), 0, PENTA.length - 1); t += pick([.28, .42, .56, .84]); } next = ctx.currentTime + t + 1.6 + Math.random() * 4.5; }
  };
  return o;
})();
