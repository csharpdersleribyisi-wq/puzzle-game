import type { TileState } from './gameLogic';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delaySec = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  playTileTap() {
    this.tone(440, 0.045, 'triangle', 0.055, 0, 520);
  }

  playBackspace() {
    this.tone(290, 0.045, 'triangle', 0.045, 0, 220);
  }

  playRungSwitch() {
    this.tone(540, 0.055, 'sine', 0.04, 0, 620);
  }

  playError() {
    this.tone(185, 0.08, 'sawtooth', 0.045, 0, 150);
    this.tone(155, 0.09, 'sawtooth', 0.04, 0.08, 125);
  }

  playTileFlip(state: TileState, index: number) {
    const delay = index * 0.055;
    if (state === 'exact') {
      this.tone(587.33 + index * 45, 0.09, 'triangle', 0.065, delay);
    } else if (state === 'present') {
      this.tone(440 + index * 20, 0.08, 'sine', 0.05, delay);
    } else {
      this.tone(240, 0.055, 'sine', 0.035, delay);
    }
  }

  playRungSolved() {
    this.tone(523.25, 0.14, 'triangle', 0.075, 0.18);
    this.tone(659.25, 0.18, 'triangle', 0.075, 0.25);
    this.tone(783.99, 0.24, 'sine', 0.07, 0.32);
  }

  playHintUnlock(tier: number) {
    const base = 440 + tier * 90;
    this.tone(base, 0.11, 'sine', 0.06, 0);
    this.tone(base * 1.25, 0.16, 'triangle', 0.06, 0.07);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.24, 'triangle', 0.075, 0.22 + idx * 0.075);
    });
  }
}

export const soundEngine = new SoundEngine();
