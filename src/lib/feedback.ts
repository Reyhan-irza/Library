import { Capacitor } from "@capacitor/core";

/**
 * Quiet UI feedback: tiny synthesized sounds plus native haptics on Android.
 * Sounds are generated with Web Audio (no audio files), kept short and soft,
 * and both channels can be turned off from the profile page.
 */

export type FeedbackKind = "tap" | "select" | "success" | "error";

const SOUND_KEY = "vireon-sound";
const HAPTICS_KEY = "vireon-haptics";
const MASTER_VOLUME = 0.12;

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === "1";
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Preference simply won't persist (private mode, blocked storage).
  }
}

export const feedbackPrefs = {
  get sound() {
    return readFlag(SOUND_KEY, true);
  },
  set sound(value: boolean) {
    writeFlag(SOUND_KEY, value);
  },
  get haptics() {
    return readFlag(HAPTICS_KEY, true);
  },
  set haptics(value: boolean) {
    writeFlag(HAPTICS_KEY, value);
  },
};

// ─── Sound ───────────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft sine "pluck" with a fast attack and exponential release. */
function tone(freq: number, start: number, length: number, gain: number, type: OscillatorType = "sine") {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain * MASTER_VOLUME, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

const SOUNDS: Record<FeedbackKind, () => void> = {
  // A barely-there tick, like the iOS keyboard click.
  tap: () => tone(1900, 0, 0.035, 0.35, "triangle"),
  select: () => tone(1320, 0, 0.06, 0.45),
  // Two rising notes (a perfect fifth).
  success: () => {
    tone(880, 0, 0.16, 0.6);
    tone(1320, 0.07, 0.22, 0.5);
  },
  // Two soft low notes, falling.
  error: () => {
    tone(330, 0, 0.14, 0.7, "triangle");
    tone(247, 0.09, 0.2, 0.6, "triangle");
  },
};

// ─── Haptics ─────────────────────────────────────────────────────────────────

async function haptic(kind: FeedbackKind) {
  if (!Capacitor.isNativePlatform()) return;
  const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
  if (kind === "success") return Haptics.notification({ type: NotificationType.Success });
  if (kind === "error") return Haptics.notification({ type: NotificationType.Error });
  if (kind === "select") return Haptics.selectionChanged();
  return Haptics.impact({ style: ImpactStyle.Light });
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function feedback(kind: FeedbackKind) {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (feedbackPrefs.sound && !reduced) SOUNDS[kind]();
  } catch {
    // Audio is decorative; never let it break an interaction.
  }
  if (feedbackPrefs.haptics) void haptic(kind).catch(() => undefined);
}
