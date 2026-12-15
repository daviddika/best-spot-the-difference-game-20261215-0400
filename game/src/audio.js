// audio.js — every sound is synthesized with WebAudio: a soft chime that
// climbs with your streak, a low thud for a miss, a hint shimmer and a
// small arpeggio for the win. No audio files, nothing fetched.

export class AtelierAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, at, dur, type = 'sine', gain = 0.16) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  found(streak) {
    const base = 523.25 * Math.pow(2, Math.min(streak, 8) / 12);
    this.tone(base, 0, 0.32, 'sine', 0.18);
    this.tone(base * 1.5, 0.07, 0.36, 'sine', 0.14);
    this.tone(base * 2, 0.14, 0.3, 'triangle', 0.08);
  }

  miss() {
    this.tone(150, 0, 0.22, 'triangle', 0.16);
    this.tone(110, 0.05, 0.26, 'sine', 0.14);
  }

  hint() {
    this.tone(880, 0, 0.4, 'sine', 0.1);
    this.tone(1318.5, 0.12, 0.45, 'sine', 0.09);
  }

  tick() { this.tone(1046.5, 0, 0.07, 'square', 0.035); }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, i * 0.11, 0.55, 'sine', 0.15));
  }

  lose() {
    [392, 329.63, 261.63].forEach((f, i) => this.tone(f, i * 0.16, 0.5, 'triangle', 0.13));
  }

  click() { this.tone(660, 0, 0.08, 'triangle', 0.07); }
}
