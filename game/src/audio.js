// Sunset Reel — generated WebAudio sounds (no audio files, works fully offline).

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, dur, type = 'sine', gain = 0.12, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { tone(900, 300, 0.35, 'sine', 0.05); noiseBurst(0.3, 2400, 0.04); },
  splash() { noiseBurst(0.35, 900, 0.14); tone(320, 140, 0.25, 'sine', 0.06); },
  plip() { tone(660, 990, 0.12, 'sine', 0.08); },
  bite() { tone(880, 1320, 0.14, 'square', 0.05); tone(880, 1320, 0.14, 'square', 0.05, 0.16); },
  hook() { tone(500, 1000, 0.18, 'triangle', 0.12); noiseBurst(0.2, 1200, 0.1); },
  reelTick() { tone(1400, 1200, 0.04, 'square', 0.02); },
  snap() { noiseBurst(0.15, 3000, 0.16); tone(700, 120, 0.3, 'sawtooth', 0.06); },
  escape() { tone(600, 240, 0.4, 'sine', 0.08); },
  coin() { tone(990, 990, 0.09, 'square', 0.05); tone(1320, 1320, 0.16, 'square', 0.05, 0.09); },
  fanfare(rare) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.11, i * 0.11));
  },
  buy() { sfx.coin(); tone(784, 784, 0.2, 'triangle', 0.08, 0.18); },
  denied() { tone(220, 180, 0.2, 'square', 0.05); },
};
