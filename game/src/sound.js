// sound.js — tiny WebAudio synth: whistle, kick thump and a crowd swell on goals.
// No audio files: every sound is an oscillator or filtered noise made on the spot, and nothing
// plays until the first user gesture has unlocked the browser's audio.

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audio();
}

function tone(freq, seconds, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds);
}

export function whistle(times = 1) {
  for (let i = 0; i < times; i++) tone(2350, 0.16, 'square', 0.03, i * 0.22);
}

export function thump() {
  tone(120, 0.09, 'sine', 0.12);
}

export function crowdSwell() {
  const ac = audio();
  if (!ac) return;
  const seconds = 1.4;
  const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.16, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
  tone(523, 0.5, 'triangle', 0.05);
  tone(659, 0.5, 'triangle', 0.05, 0.08);
  tone(784, 0.7, 'triangle', 0.05, 0.16);
}
