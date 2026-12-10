// Sunny Furrow Farm — sound.
// Every sound is synthesized with WebAudio: no audio files, no network.
// Short blips for tools, a coin arpeggio for sales, a little jingle at
// day's end, and a soft plucked melody that drifts by while farming.

let ctx = null;
let muted = false;
let melodyTimer = 0;

export function setMuted(value) {
  muted = value;
}

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (err) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playTill() { tone(140, 0.12, 'triangle', 0.25, 0, 90); }
export function playPlant() { tone(520, 0.1, 'sine', 0.22, 0, 760); tone(660, 0.12, 'sine', 0.18, 0.06); }
export function playWater() {
  tone(900, 0.08, 'sine', 0.12, 0, 500);
  tone(700, 0.08, 'sine', 0.12, 0.08, 380);
  tone(550, 0.1, 'sine', 0.12, 0.16, 300);
}
export function playHarvest() { tone(740, 0.09, 'triangle', 0.25); tone(988, 0.14, 'triangle', 0.25, 0.07); }
export function playCoin() {
  tone(1318, 0.08, 'square', 0.1);
  tone(1568, 0.08, 'square', 0.1, 0.07);
  tone(2093, 0.16, 'square', 0.1, 0.14);
}
export function playError() { tone(180, 0.16, 'sawtooth', 0.12, 0, 140); }
export function playCrow() { tone(1200, 0.07, 'sawtooth', 0.1, 0, 700); tone(1100, 0.07, 'sawtooth', 0.1, 0.1, 650); }
export function playEgg() { tone(880, 0.1, 'sine', 0.18, 0, 1320); }
export function playDayEnd() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.2, i * 0.11));
}
export function playFestival() {
  const notes = [523, 659, 784, 1047, 784, 1047, 1319];
  notes.forEach((n, i) => tone(n, 0.24, 'triangle', 0.2, i * 0.12));
}
export function playClick() { tone(600, 0.05, 'sine', 0.14); }

// A soft pentatonic pluck that wanders by every few seconds while playing.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587];
export function updateMelody(dt, playing) {
  if (!playing || muted) return;
  melodyTimer += dt;
  if (melodyTimer > 7) {
    melodyTimer = 0;
    const start = Math.floor(Math.random() * 4);
    for (let i = 0; i < 4; i += 1) {
      tone(MELODY[(start + i) % MELODY.length], 0.35, 'sine', 0.05, i * 0.35);
    }
  }
}
