// All sound is synthesised with WebAudio — no audio files, no network. The context
// is created on the first user gesture (browsers forbid it before one), and every
// effect is a short oscillator envelope: a catch blips higher as the combo climbs,
// a shard hit thuds low, a new wave chimes, game over descends.
let context = null;
let master = null;
let drone = null;

function ensureContext() {
  if (context) return context;
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = 0.35;
  master.connect(context.destination);
  return context;
}

function tone({ frequency, endFrequency = null, duration, type = 'sine', volume = 0.5, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx || !master) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

/** Unlock audio from a click or keypress; safe to call before any sound plays. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

/** A soft two-note drone under play, started once and stopped on game over. */
export function startDrone() {
  const ctx = ensureContext();
  if (!ctx || !master || drone) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  gain.connect(master);
  const low = ctx.createOscillator();
  low.type = 'triangle';
  low.frequency.value = 55;
  const high = ctx.createOscillator();
  high.type = 'sine';
  high.frequency.value = 110.3;
  low.connect(gain);
  high.connect(gain);
  low.start();
  high.start();
  drone = { gain, oscillators: [low, high] };
}

export function stopDrone() {
  if (!drone || !context) return;
  const { gain, oscillators } = drone;
  drone = null;
  gain.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.4);
  for (const oscillator of oscillators) oscillator.stop(context.currentTime + 0.5);
}

/** Catch: a bright blip that climbs a semitone per combo step, so streaks sound richer. */
export function playCatch(combo) {
  const step = Math.min(combo, 12);
  const base = 523.25 * Math.pow(2, step / 12);
  tone({ frequency: base, endFrequency: base * 1.5, duration: 0.16, type: 'sine', volume: 0.5 });
  tone({ frequency: base * 2, duration: 0.1, type: 'triangle', volume: 0.18, delay: 0.02 });
}

/** Shard hit: a low thud with a short noise-like buzz underneath. */
export function playHit() {
  tone({ frequency: 160, endFrequency: 48, duration: 0.32, type: 'sawtooth', volume: 0.5 });
  tone({ frequency: 90, endFrequency: 40, duration: 0.28, type: 'square', volume: 0.25 });
}

/** New wave: a rising three-note chime. */
export function playWave() {
  tone({ frequency: 392, duration: 0.14, type: 'triangle', volume: 0.35 });
  tone({ frequency: 523.25, duration: 0.14, type: 'triangle', volume: 0.35, delay: 0.09 });
  tone({ frequency: 659.25, duration: 0.22, type: 'triangle', volume: 0.35, delay: 0.18 });
}

/** Game over: four notes stepping down. */
export function playGameOver() {
  const notes = [392, 329.63, 261.63, 196];
  notes.forEach((frequency, index) => {
    tone({ frequency, duration: 0.3, type: 'triangle', volume: 0.4, delay: index * 0.16 });
  });
}

/** A quiet click for starting a game. */
export function playClick() {
  tone({ frequency: 660, endFrequency: 880, duration: 0.08, type: 'sine', volume: 0.3 });
}
