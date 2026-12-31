let audioCtx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function getCtx(): AudioContext | null {
  if (!enabled) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, delay: number, dur: number, type: OscillatorType, vol: number, cutoff: number) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.03);
}

export const SoundFX = {
  quest() {
    tone(185, 0, 0.055, 'triangle', 0.09, 600);
    tone(293.66, 0.025, 0.08, 'sine', 0.06, 860);
  },
  balance() {
    tone(220, 0, 0.14, 'sine', 0.08, 720);
    tone(329.63, 0.06, 0.22, 'sine', 0.07, 880);
  },
  rankUp() {
    tone(110, 0, 0.55, 'triangle', 0.1, 420);
    tone(164.81, 0.06, 0.52, 'sine', 0.08, 560);
    tone(220, 0.12, 0.56, 'sine', 0.07, 740);
    tone(329.63, 0.18, 0.62, 'sine', 0.06, 920);
  },
  buy() {
    tone(261.63, 0, 0.07, 'triangle', 0.07, 680);
    tone(392, 0.05, 0.18, 'sine', 0.06, 880);
  },
  click() {
    tone(160, 0, 0.04, 'sine', 0.05, 480);
  }
};
