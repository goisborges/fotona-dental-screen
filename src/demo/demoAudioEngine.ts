/**
 * Procedural Web Audio API music engine synthesizing a sleek, upbeat
 * medical-tech instrumental (~116 BPM) for the 28-second video presentation.
 * Also provides crisp glass-tap SFX synced to the black-gloved hand presses.
 */

const BPM = 116;
const STEP_SEC = 60 / BPM / 4; // 16th-note grid (~0.1293s)

// Uplifting modern medical-tech progression: Fmaj7 -> G6 -> Em7 -> Am7 (freqs in Hz)
const CHORD_PROGRESSION = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
  [164.81, 196.0, 246.94, 293.66], // Em7
  [220.0, 261.63, 329.63, 392.0], // Am7
];

const BASS_ROOTS = [87.31, 98.0, 82.41, 110.0];

// Bright clean arpeggio indices across each chord
const ARP_PATTERN = [0, 2, 3, 2, 1, 3, 2, 1, 0, 2, 3, 2, 1, 2, 3, 2];

export class DemoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loopTimerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private isMuted = false;
  private isRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.34;
      this.masterGain.connect(this.ctx.destination);

      // Short white-noise buffer for silky hi-hat ticks
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.06);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public start(fromSec = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.stepIndex = Math.max(0, Math.floor(fromSec / STEP_SEC));
    this.nextStepTime = ctx.currentTime + 0.04;
    this.isRunning = true;

    // Gentle fade-in
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    if (!this.isMuted) {
      this.masterGain.gain.setValueAtTime(0.01, now);
      this.masterGain.gain.linearRampToValueAtTime(0.34, now + 0.65);
    } else {
      this.masterGain.gain.setValueAtTime(0, now);
    }

    if (this.loopTimerId !== null) {
      window.clearInterval(this.loopTimerId);
    }
    this.loopTimerId = window.setInterval(() => this.scheduler(), 40);
  }

  public pause() {
    this.isRunning = false;
    if (this.loopTimerId !== null) {
      window.clearInterval(this.loopTimerId);
      this.loopTimerId = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, now, 0.04);
  }

  public fadeOut(durationSec = 1.6) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.001, now + durationSec);
  }

  public syncStep(elapsedSec: number) {
    this.stepIndex = Math.max(0, Math.floor(elapsedSec / STEP_SEC));
    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }
  }

  public playTapSound(pitchHz = 980) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.62, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playUnlockChime() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public dispose() {
    this.pause();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }
  }

  private scheduler() {
    if (!this.isRunning || !this.ctx || !this.masterGain) return;
    const scheduleAhead = 0.16;
    while (this.nextStepTime < this.ctx.currentTime + scheduleAhead) {
      this.scheduleStep(this.stepIndex, this.nextStepTime);
      this.nextStepTime += STEP_SEC;
      this.stepIndex += 1;
    }
  }

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.masterGain) return;
    const stepInBar = step % 16;
    const barIndex = Math.floor(step / 16) % CHORD_PROGRESSION.length;
    const chord = CHORD_PROGRESSION[barIndex];
    const bassFreq = BASS_ROOTS[barIndex];

    // 1. Soft punchy medical-tech kick on beats 1, 2, 3, 4
    if (stepInBar % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.42, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    // 2. Warm clean synth pad on bar downbeat
    if (stepInBar === 0) {
      const barDuration = STEP_SEC * 16;
      chord.forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, time);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.065, time + 0.14);
        gain.gain.setValueAtTime(0.055, time + barDuration - 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, time + barDuration);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(time);
        osc.stop(time + barDuration + 0.02);
      });
    }

    // 3. Muted upbeat pulsing synth bass on eighth-note offbeats
    if (stepInBar % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(stepInBar % 4 === 2 ? bassFreq * 1.5 : bassFreq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, time);
      filter.frequency.exponentialRampToValueAtTime(160, time + STEP_SEC * 1.6);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(stepInBar % 4 === 2 ? 0.14 : 0.2, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 1.7);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + STEP_SEC * 1.8);
    }

    // 4. Shimmering glass-pluck arpeggio
    if (stepInBar % 2 === 0 || stepInBar === 11 || stepInBar === 15) {
      const arpNote = chord[ARP_PATTERN[stepInBar]] * (stepInBar >= 8 ? 2 : 1);
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(arpNote, time);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(280, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.11, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.3);
    }

    // 5. Crisp minimal hi-hat shimmer on offbeats
    if (this.noiseBuffer && (stepInBar % 4 === 2 || stepInBar === 15)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7500, time);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(stepInBar % 4 === 2 ? 0.075 : 0.04, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
      src.stop(time + 0.055);
    }
  }
}
