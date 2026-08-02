/**
 * Sound + haptic feedback utilities.
 *
 * Sounds are generated with the WebAudio API (no asset files needed) so the
 * app stays fully offline and lightweight. Haptics use `navigator.vibrate`
 * where available (Android/Chrome) and are no-ops elsewhere.
 */
import { useCallback, useRef } from "react";

import type { Settings } from "@/lib/settings";

type SoundName = "place" | "note" | "erase" | "invalid" | "complete" | "hint" | "select" | "start";

/** A tiny WebAudio synth that plays soft tones for game events. */
class SoundEngine {
  private ctx: AudioContext | null = null;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** Resume the audio context after a user gesture (mobile autoplay policy). */
  unlock(): void {
    this.ensure();
  }

  private tone(freq: number, durationMs: number, gainVal: number, type: OscillatorType, delayMs = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationMs / 1000 + 0.02);
  }

  play(name: SoundName): void {
    switch (name) {
      case "place":
        this.tone(523.25, 140, 0.18, "sine");
        this.tone(783.99, 160, 0.10, "sine", 40);
        break;
      case "note":
        this.tone(440, 90, 0.10, "triangle");
        break;
      case "erase":
        this.tone(330, 90, 0.10, "sine");
        break;
      case "invalid":
        this.tone(196, 180, 0.16, "sine");
        this.tone(185, 200, 0.12, "sine", 60);
        break;
      case "select":
        this.tone(660, 50, 0.05, "sine");
        break;
      case "hint":
        this.tone(587.33, 160, 0.16, "sine");
        this.tone(880, 220, 0.10, "sine", 80);
        break;
      case "start":
        this.tone(392, 160, 0.14, "sine");
        this.tone(523.25, 200, 0.12, "sine", 90);
        this.tone(659.25, 240, 0.10, "sine", 180);
        break;
      case "complete":
        // Soft rising arpeggio
        this.tone(523.25, 220, 0.16, "sine");
        this.tone(659.25, 240, 0.15, "sine", 160);
        this.tone(783.99, 280, 0.14, "sine", 320);
        this.tone(1046.5, 420, 0.12, "sine", 480);
        break;
    }
  }
}

const engine = new SoundEngine();

/** Vibrate pattern helper (no-op where unsupported). */
function vibrate(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  if (typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore
  }
}

/**
 * React hook returning a stable `feedback(name)` function that respects the
 * user's sound/haptics settings. Call the returned `unlock` after a user
 * gesture to satisfy autoplay policies.
 */
export function useFeedback(settings: Pick<Settings, "sound" | "haptics">) {
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const feedback = useCallback((name: SoundName) => {
    const s = settingsRef.current;
    if (s.sound) engine.play(name);
    if (s.haptics) {
      switch (name) {
        case "place":
          vibrate(12);
          break;
        case "note":
          vibrate(8);
          break;
        case "erase":
          vibrate(10);
          break;
        case "invalid":
          vibrate([18, 40, 18]);
          break;
        case "select":
          vibrate(6);
          break;
        case "hint":
          vibrate([10, 30, 10]);
          break;
        case "complete":
          vibrate([20, 60, 20, 60, 40]);
          break;
        case "start":
          vibrate(20);
          break;
      }
    }
  }, []);

  const unlock = useCallback(() => engine.unlock(), []);

  return { feedback, unlock };
}
