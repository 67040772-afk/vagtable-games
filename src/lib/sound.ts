let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playKeyTap(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 0.045, "triangle", 0.04);
}

export function playHintChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.14, "sine", 0.055, 0);
  playTone(587.33, 0.2, "sine", 0.05, 0.06);
}

export function playCorrectChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.18, "sine", 0.07, 0);
  playTone(659.25, 0.2, "sine", 0.07, 0.075);
  playTone(783.99, 0.34, "sine", 0.08, 0.15);
}

export function playWrongTone(enabled: boolean): void {
  if (!enabled) return;
  playTone(220, 0.12, "triangle", 0.06, 0);
  playTone(174.61, 0.2, "triangle", 0.06, 0.08);
}

export function playSessionCompleteChord(enabled: boolean): void {
  if (!enabled) return;
  const notes = [392.0, 493.88, 587.33, 783.99];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.45, "sine", 0.065, idx * 0.075);
  });
}
