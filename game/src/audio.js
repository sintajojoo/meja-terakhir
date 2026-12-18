// audio.js — tiny synthesized stall sounds via WebAudio: card slap, deal
// riffle, trick chime, heart-loss thud. No audio files, starts on first
// user gesture, M or the speaker button mutes.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.12, gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst({ dur = 0.07, gain = 0.16, delay = 0, freq = 1800 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  deal() { for (let i = 0; i < 5; i++) noiseBurst({ delay: i * 0.06, freq: 2400, gain: 0.08 }); },
  slap() { noiseBurst({ freq: 900, gain: 0.22, dur: 0.09 }); tone(140, { type: 'triangle', dur: 0.08, gain: 0.1 }); },
  select() { tone(660, { type: 'triangle', dur: 0.05, gain: 0.05 }); },
  trickWin() { tone(523, { dur: 0.1, gain: 0.1 }); tone(784, { dur: 0.14, gain: 0.1, delay: 0.08 }); },
  trickLose() { tone(330, { type: 'triangle', dur: 0.14, gain: 0.09, slide: -90 }); },
  heartLost() { tone(98, { type: 'sine', dur: 0.35, gain: 0.22, slide: -40 }); noiseBurst({ freq: 300, gain: 0.12, dur: 0.2 }); },
  double() { tone(880, { type: 'square', dur: 0.07, gain: 0.05 }); tone(1175, { type: 'square', dur: 0.1, gain: 0.05, delay: 0.07 }); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.22, gain: 0.11, delay: i * 0.13 })); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.26, gain: 0.1, delay: i * 0.16 })); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
