const BEEP_HZ = 880;
const BEEP_SECONDS = 0.35;
const VIBRATION_MS = [200, 100, 200];

type AudioContextConstructor = typeof AudioContext;

let audio: AudioContext | undefined;

function beep() {
  const Ctor: AudioContextConstructor | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return;

  audio ??= new Ctor();
  void audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = BEEP_HZ;
  gain.gain.setValueAtTime(0.2, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + BEEP_SECONDS);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + BEEP_SECONDS);
}

/**
 * Sound and vibration for a speed excess. Both are best effort: a device or browser that lacks
 * them (or blocks audio until a tap) just falls back to the visual alert.
 */
export function speedAlert(): void {
  try {
    navigator.vibrate?.(VIBRATION_MS);
  } catch {
    /* not supported */
  }
  try {
    beep();
  } catch {
    /* not supported or blocked */
  }
}
