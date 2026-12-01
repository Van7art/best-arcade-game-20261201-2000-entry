// Aurora Angler — synthesised sound only. Every effect is a WebAudio
// oscillator (plus a tiny filtered-noise splash); no audio files exist.
let ctx = null;
let master = null;

function ensure() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio() {
  if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ensure()) return;
  const t0 = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol) {
  if (!ensure()) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = vol;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 900;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
}

// Public effects — one small function per game moment.
export const sfx = {
  plip() { tone(620, 0.09, 'sine', 0.5, 980); },          // line hits the water
  cast() { noiseBurst(0.12, 0.25); tone(300, 0.12, 'sine', 0.3, 140); },
  reel() { tone(440, 0.05, 'square', 0.12, 520); },       // reel tick, called while reeling
  chime() { tone(880, 0.16, 'sine', 0.5); tone(1318, 0.22, 'sine', 0.4); }, // catch!
  koiChime() { tone(880, 0.14, 'sine', 0.5); tone(1108, 0.14, 'sine', 0.5); tone(1760, 0.3, 'sine', 0.45); },
  snap() { noiseBurst(0.18, 0.5); tone(220, 0.2, 'sawtooth', 0.35, 60); },  // line snaps
  hurt() { tone(180, 0.25, 'sawtooth', 0.4, 70); noiseBurst(0.15, 0.3); },
  depthUp() { tone(523, 0.12, 'sine', 0.45); tone(784, 0.2, 'sine', 0.45); },
  bubble() { tone(300 + Math.random() * 500, 0.12, 'sine', 0.08, 900); },  // ambient bubble
  over() { tone(392, 0.25, 'sine', 0.4, 330); tone(262, 0.5, 'sine', 0.4, 196); },
};
