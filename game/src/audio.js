// audio.js — every sound is synthesized with WebAudio: cast whoosh, bobber
// plop, the bite splash, reel clicks, line creak, and the catch chime over a
// soft water bed. No audio files, nothing loaded.

let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ctx.destination);
  startAmbient();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.8;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startAmbient() {
  // Gentle water: looped filtered noise breathing on a slow LFO.
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  ambientNodes = { src, lfo };
}

function tone(freq, dur, { type = 'sine', gain = 0.15, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { freq = 900, gain = 0.12, type = 'bandpass', sweepTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sfx = {
  castCharge() { noiseBurst(0.25, { freq: 500, sweepTo: 1400, gain: 0.05 }); },
  castRelease() { noiseBurst(0.4, { freq: 1600, sweepTo: 500, gain: 0.1 }); },
  plop() {
    tone(320, 0.16, { slideTo: 90, gain: 0.16 });
    noiseBurst(0.18, { freq: 700, type: 'lowpass', gain: 0.08 });
  },
  nibble() { tone(880, 0.07, { gain: 0.05 }); },
  bite() {
    noiseBurst(0.3, { freq: 1100, gain: 0.16 });
    tone(660, 0.12, { type: 'triangle', gain: 0.12 });
    tone(990, 0.16, { type: 'triangle', gain: 0.12, delay: 0.09 });
  },
  hook() { tone(220, 0.14, { type: 'triangle', slideTo: 440, gain: 0.14 }); },
  reelClick() { noiseBurst(0.03, { freq: 2400, gain: 0.045 }); },
  creak(tension01) {
    tone(140 + tension01 * 320, 0.09, { type: 'sawtooth', gain: 0.02 + tension01 * 0.035 });
  },
  splash() { noiseBurst(0.35, { freq: 900, gain: 0.13 }); },
  snap() {
    noiseBurst(0.12, { freq: 3000, gain: 0.18 });
    tone(1200, 0.2, { slideTo: 200, gain: 0.08 });
  },
  escape() { tone(400, 0.35, { slideTo: 160, gain: 0.1 }); },
  catchChime(rare) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
  },
  coin() {
    tone(1568, 0.09, { type: 'square', gain: 0.05 });
    tone(2093, 0.16, { type: 'square', gain: 0.05, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.1, delay: 0.12 }); },
  denied() { tone(180, 0.18, { type: 'square', gain: 0.06 }); },
  click() { tone(700, 0.05, { type: 'triangle', gain: 0.06 }); },
  newSpecies() {
    [392, 523, 659, 784, 1047].forEach((f, i) =>
      tone(f, 0.4, { type: 'triangle', gain: 0.12, delay: i * 0.11 }));
  },
};
