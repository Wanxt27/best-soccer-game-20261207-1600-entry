// sounds.js — tiny WebAudio effects, generated in code, no audio files.
// One clear job: whistle, kick thump, and the crowd's roar.

let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Unlock audio on the first gesture so later sounds are allowed.
export function unlockSounds() {
  audio();
}

export function playWhistle(long) {
  const ac = audio();
  if (!ac) return;
  const dur = long ? 0.9 : 0.28;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(2350, ac.currentTime);
  osc.frequency.setValueAtTime(2150, ac.currentTime + dur * 0.5);
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.05);
}

export function playKick() {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 0.09);
  gain.gain.setValueAtTime(0.22, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.11);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + 0.12);
}

export function playCheer() {
  const ac = audio();
  if (!ac) return;
  const len = ac.sampleRate * 1.4;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.min(1, i / (ac.sampleRate * 0.12)) * (1 - i / len);
    data[i] = (Math.random() * 2 - 1) * env * 0.25;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  src.connect(filter).connect(ac.destination);
  src.start();
}
