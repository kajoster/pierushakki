// Äänet tehdään koodilla. Pierut ja musiikki ovat Pierupelin js/sound.js-tiedostosta.
let ac, out, music, noise;
export const sound = {on: true, music: true};
try { sound.on = localStorage.getItem('pierushakki-mykkä') !== '1'; } catch { /* yksityinen selaus */ }
export function toggle() { sound.on = !sound.on; if (out) out.gain.value = sound.on ? .5 : 0; try { localStorage.setItem('pierushakki-mykkä', sound.on ? '0' : '1'); } catch { /* yksityinen selaus */ } }
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = sound.on ? .5 : 0; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}
export function sleep(yes) { if (ac) (yes ? ac.suspend() : ac.resume()).catch(() => {}); }
const ready = () => sound.on && ac && ac.state === 'running';

// Every fart is one of these voices, never the same one twice in a row.
// p = pitch over time (times the base), base = Hz, d = seconds, trem = flutter per second (0 = smooth), wob = random wobble,
// type = wave, cut = brightness, wet = bubbly noise, vib = [speed, depth], gaps = pauses that chop it up.
const VOICES = {
  classic: {base: 150, p: [1.3, 1, .7], d: .5, trem: 38, wob: .3, cut: 900},
  short: {base: 175, p: [1.2, .8], d: .2, trem: 40, wob: .3, cut: 1000},
  squeak: {base: 620, p: [.8, 1.5, 1.2, 1.9], d: .45, trem: 0, wob: .05, cut: 3200, vib: [19, .06]},
  wet: {base: 88, p: [1, 1.2, .8], d: .7, trem: 21, wob: .55, cut: 700, wet: .5},
  motorboat: {base: 72, p: [1, 1.1, 1, .6], d: 1.1, trem: 15, wob: .1, cut: 800},
  tuba: {base: 82, p: [1, 1, 1.5, 1.5, 1, 1], d: .9, trem: 0, wob: .02, cut: 620, type: 'square'},
  balloon: {base: 480, p: [1.4, 1.1, 1.3, .9, 1, .35], d: 1.25, trem: 31, wob: .22, cut: 2600, vib: [9, .12]},
  duck: {base: 300, p: [1, 1.25, .8], d: .16, trem: 0, wob: .05, cut: 1700, type: 'square', times: 3},
  question: {base: 130, p: [.9, .8, .9, 2.4], d: .65, trem: 34, wob: .12, cut: 1300},
  machine: {base: 140, p: [1, .9], d: .07, trem: 0, wob: .1, cut: 1100, times: 8},
  door: {base: 210, p: [.7, 1.1, .9, 1.5, 1.2, 1.8], d: 1.2, trem: 13, wob: .06, cut: 2100},
  ghost: {base: 260, p: [1, 1.6, .8, 1.3, .6], d: 1.3, trem: 0, wob: 0, cut: 1200, type: 'triangle', vib: [6, .09]},
  elephant: {base: 230, p: [.8, 2, 2.3, 1.6], d: .8, trem: 47, wob: .1, cut: 2300, wet: .1},
  yodel: {base: 220, p: [1, 1, 1.75, 1.75, 1, 1, 1.75, .8], d: 1, trem: 29, wob: .04, cut: 1500, jump: true},
  whale: {base: 55, p: [1.4, .8, 1.6, .6], d: 1.6, trem: 9, wob: .15, cut: 480},
  alien: {base: 330, p: [1, 1], d: .85, trem: 0, wob: 0, cut: 2600, type: 'square', vib: [13, .45]},
  zipper: {base: 90, p: [.7, 4.5], d: .3, trem: 60, wob: .1, cut: 2600, wet: .2},
  hiccup: {base: 170, p: [.8, 1.7], d: .11, trem: 0, wob: .1, cut: 1500, times: 4, slow: .13},
  silent: {base: 60, p: [1, 1], d: .9, trem: 0, wob: 0, cut: 300, wet: 1.1, hush: true}
};
export const FARTS = Object.keys(VOICES);
let lastFart = '', busy = 0;
function voice(name, size, vol, at) {
  const V = VOICES[name], t0 = ac.currentTime + at, tune = (1.18 - size * .42) * (.88 + Math.random() * .24), d = V.d * (.75 + size * .6), n = V.times || 1; let t = t0;
  for (let k = 0; k < n; k++) {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = V.type || 'sawtooth'; f.type = 'lowpass'; f.frequency.value = V.cut; f.Q.value = 5;
    const loud = (V.hush ? .06 : V.type ? .2 : .36) * vol, base = V.base * tune * (1 - k * .04), step = .012; o.frequency.setValueAtTime(base * V.p[0], t); g.gain.setValueAtTime(0, t);
    for (let x = step; x < d; x += step) {
      const u = x / d * (V.p.length - 1), i = Math.min(V.p.length - 2, Math.floor(u)), m = V.jump ? V.p[i] : V.p[i] + (V.p[i + 1] - V.p[i]) * (u - i);
      const vib = V.vib ? Math.sin(x * V.vib[0] * 6.28) * V.vib[1] : 0, flap = V.trem ? .5 + .5 * Math.sign(Math.sin(x * V.trem * 6.28 + Math.sin(x * 11) * 2)) : 1;
      o.frequency.linearRampToValueAtTime(Math.max(25, base * m * (1 + vib + (Math.random() - .5) * V.wob)), t + x);
      g.gain.linearRampToValueAtTime(loud * (.12 + .88 * flap) * Math.min(1, x / .03) * Math.sqrt(1 - x / d), t + x);
    }
    g.gain.linearRampToValueAtTime(0, t + d); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d + .03);
    t += d + (V.slow || .035);
  }
  if (V.wet) { // bubbles
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), long = t - t0; s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = V.hush ? 900 : 420; f.Q.value = V.hush ? 1 : 3; g.gain.setValueAtTime(0, t0);
    for (let x = .03; x < long; x += .03) g.gain.linearRampToValueAtTime(V.wet * vol * (V.hush ? .3 : Math.random() < .5 ? .7 : .05) * (1 - x / long), t0 + x);
    g.gain.linearRampToValueAtTime(0, t0 + long); s.connect(f).connect(g).connect(out); s.start(t0); s.stop(t0 + long + .02);
  }
  return t - t0;
}
// size: 0 small … 1 enormous. how: 'short' = just a quick one, 'any' = the strangest ones too, or the name of a voice.
export function fart(size = .5, vol = 1, how = 'normal') {
  if (!ready() || busy > ac.currentTime + 1.2) return;
  const small = ['short', 'short', 'classic', 'squeak', 'duck', 'zipper', 'hiccup'], odd = FARTS.filter(q => q !== 'short');
  const list = VOICES[how] && how !== 'short' ? [how] : how === 'short' || size < .12 ? ['short'] : how === 'any' || Math.random() < .5 ? odd : size < .35 ? small : odd.filter(q => q !== 'silent');
  const free = list.filter(q => q !== lastFart), name = (free.length ? free : list)[Math.random() * (free.length || list.length) | 0]; lastFart = name;
  let len = voice(name, size, vol, 0);
  if (size > .85) { // the really big ones end with a surprise
    const end = ['squeak', 'duck', 'question', 'hiccup', 'zipper'][Math.random() * 5 | 0]; if (Math.random() < .6) len += .12 + voice(end, .3, vol * .8, len + .12);
  }
  if (name !== 'short') busy = Math.max(busy, ac.currentTime) + len * .5;
}
function tone(f0, f1, d, type = 'square', vol = .18, at = 0) {
  if (!ready()) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + .02);
}
function hiss(d, freq, vol) {
  if (!ready()) return;
  const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + d);
}
export const sfx = {
  step() { tone(190, 120, .07, 'triangle', .22); },
  pick() { tone(520, 700, .06, 'triangle', .16); },
  no() { tone(160, 120, .2, 'square', .15); },
  boom() { hiss(.45, 180, 1.2); tone(110, 35, .45, 'sine', .6); },
  check() { for (const at of [0, .16]) { tone(740, 720, .1, 'square', .12, at); tone(988, 960, .08, 'square', .1, at + .08); } },
  bell() { tone(1300, 1290, .12, 'square', .12); tone(1300, 1290, .3, 'square', .12, .16); },
  win() { [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, .22, 'square', .14, i * .13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * .97, .24, 'square', .13, i * .18)); }
};
// A tiny looping tune: a tuba-like bass and a plucky melody.
const TUNES = {
  walk: {bpm: 128, bass: [48, 0, 55, 0, 53, 0, 55, 0, 45, 0, 52, 0, 53, 0, 55, 55], lead: [72, 0, 76, 79, 0, 76, 0, 72, 69, 0, 72, 76, 0, 74, 71, 0]}
};
let step = 0, next = 0; const hz = n => 440 * 2 ** ((n - 69) / 12);
export function setTune(name) { if (music !== name) { music = name; step = 0; } }
setInterval(() => {
  if (!ready() || !sound.music || !music) { next = 0; return; }
  if (next < ac.currentTime) next = ac.currentTime + .05;
  const T = TUNES[music], d = 60 / T.bpm / 2;
  while (next < ac.currentTime + .25) {
    const at = next - ac.currentTime, b = T.bass[step % 16], l = T.lead[step % 16];
    if (b) tone(hz(b), hz(b) * .97, d * .9, 'triangle', .2, at);
    if (l && step % 64 >= 16) tone(hz(l), hz(l), d * .7, 'square', .035, at);
    step++; next += d;
  }
}, 80);
