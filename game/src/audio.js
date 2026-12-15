// audio.js — procedural WebAudio, no files. A soft music-box palette to
// match the picture-book scenes: finds chime up a pentatonic ladder with
// your streak, mistakes thud, hints sparkle, a cleared scene arpeggiates.

let ctx = null, muted = false;
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = "sine", gain = 0.16) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
const sfx = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  found(streak) {
    if (!ensure()) return;
    const t = ctx.currentTime, base = SCALE[Math.min(streak, SCALE.length - 1)];
    tone(base, t, 0.5, "sine", 0.18);
    tone(base * 2, t + 0.02, 0.35, "triangle", 0.07);
    tone(base * 1.5, t + 0.09, 0.45, "sine", 0.12);
  },
  mistake() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    tone(146.83, t, 0.28, "triangle", 0.16);
    tone(138.59, t + 0.05, 0.3, "triangle", 0.13);
  },
  hint() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    [1567.98, 2093.0, 2637.02].forEach((f, i) => tone(f, t + i * 0.07, 0.4, "sine", 0.07));
  },
  tick() { if (ensure()) tone(1174.66, ctx.currentTime, 0.09, "square", 0.035); },
  click() { if (ensure()) tone(783.99, ctx.currentTime, 0.12, "triangle", 0.08); },
  clear() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    SCALE.forEach((f, i) => tone(f, t + i * 0.11, 0.7, "sine", 0.15));
    tone(1567.98, t + 0.9, 1.1, "triangle", 0.1);
  },
  over() {
    if (!ensure()) return;
    const t = ctx.currentTime;
    [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, t + i * 0.22, 0.6, "triangle", 0.13));
  },
};
