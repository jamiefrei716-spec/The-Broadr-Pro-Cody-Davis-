/**
 * High-fidelity procedural Web Audio synthesizer for skateboarding.
 * 100% zero external audio file dependencies.
 * Synthesizes urethane wheel rumble, snappy wooden ollie pop, metallic rail grind scraping,
 * clean urethane landing slap, and crowd fanfare.
 */

export class SkateAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private isMuted = false;

  // Rolling rumble nodes
  private rollNoiseNode: AudioBufferSourceNode | null = null;
  private rollGain: GainNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private isRolling = false;

  // Grind scraping nodes
  private grindNoiseNode: AudioBufferSourceNode | null = null;
  private grindGain: GainNode | null = null;
  private grindFilter: BiquadFilterNode | null = null;
  private isGrindingSound = false;

  constructor() {
    // Lazy init on first user gesture
  }

  private initContext(): boolean {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupContinuousNodes();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return Boolean(this.ctx);
  }

  private setupContinuousNodes(): void {
    if (!this.ctx) return;

    // 1. Noise buffer generator (1 second looped white noise)
    const bufferSize = this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    // 2. Rolling Sound Pipeline
    this.rollNoiseNode = this.ctx.createBufferSource();
    this.rollNoiseNode.buffer = noiseBuffer;
    this.rollNoiseNode.loop = true;

    this.rollFilter = this.ctx.createBiquadFilter();
    this.rollFilter.type = 'lowpass';
    this.rollFilter.frequency.value = 240;

    this.rollGain = this.ctx.createGain();
    this.rollGain.gain.value = 0;

    this.rollNoiseNode.connect(this.rollFilter);
    this.rollFilter.connect(this.rollGain);
    this.rollGain.connect(this.ctx.destination);
    this.rollNoiseNode.start();
    this.isRolling = true;

    // 3. Grind Scraping Pipeline
    this.grindNoiseNode = this.ctx.createBufferSource();
    this.grindNoiseNode.buffer = noiseBuffer;
    this.grindNoiseNode.loop = true;

    this.grindFilter = this.ctx.createBiquadFilter();
    this.grindFilter.type = 'bandpass';
    this.grindFilter.frequency.value = 1800;
    this.grindFilter.Q.value = 3.5;

    this.grindGain = this.ctx.createGain();
    this.grindGain.gain.value = 0;

    this.grindNoiseNode.connect(this.grindFilter);
    this.grindFilter.connect(this.grindGain);
    this.grindGain.connect(this.ctx.destination);
    this.grindNoiseNode.start();
    this.isGrindingSound = true;
  }

  /**
   * Updates rolling and grinding sound in real-time according to speed and state.
   */
  public update(speed: number, isGrounded: boolean, isGrinding: boolean): void {
    if (!this.ctx || this.isMuted) return;

    // Rolling sound volume & frequency proportional to speed
    if (this.rollGain && this.rollFilter) {
      if (isGrounded && !isGrinding && speed > 0.1) {
        const targetGain = Math.min(speed / 7.0, 0.45);
        const targetFreq = 180 + Math.min(speed * 120, 950);
        this.rollGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
        this.rollFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.05);
      } else {
        this.rollGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
    }

    // Grind sound volume & frequency
    if (this.grindGain && this.grindFilter) {
      if (isGrinding && speed > 0.2) {
        const targetGrindGain = 0.55;
        const targetFreq = 2200 + Math.random() * 600;
        this.grindGain.gain.setTargetAtTime(targetGrindGain, this.ctx.currentTime, 0.02);
        this.grindFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.02);
      } else {
        this.grindGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      }
    }
  }

  /**
   * Crisp snappy wooden skateboard pop (tail hitting concrete).
   */
  public playPop(): void {
    if (!this.initContext() || !this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;

    // Resonant wooden deck thud oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);

    oscGain.gain.setValueAtTime(0.7, t);
    oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);

    // Sharp transient snap click
    const snap = this.ctx.createOscillator();
    const snapGain = this.ctx.createGain();
    snap.type = 'sine';
    snap.frequency.setValueAtTime(1400, t);
    snap.frequency.exponentialRampToValueAtTime(200, t + 0.035);

    snapGain.gain.setValueAtTime(0.9, t);
    snapGain.gain.exponentialRampToValueAtTime(0.01, t + 0.035);

    snap.connect(snapGain);
    snapGain.connect(this.ctx.destination);
    snap.start(t);
    snap.stop(t + 0.04);
  }

  /**
   * Clean landing sound (wheels and grip slap).
   */
  public playLand(isClean = true): void {
    if (!this.initContext() || !this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isClean ? 240 : 180, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.15);

    gain.gain.setValueAtTime(isClean ? 0.75 : 0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  /**
   * Rail grind locking click.
   */
  public playGrindLock(): void {
    if (!this.initContext() || !this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.06);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /**
   * Crowd cheering fanfare for high-scoring trick landings!
   */
  public playCrowdHype(): void {
    if (!this.initContext() || !this.ctx || this.isMuted) return;

    const t = this.ctx.currentTime;

    // Air horn blast (2-tone fanfare)
    const playHornTone = (freq: number, startDelay: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + startDelay);

      gain.gain.setValueAtTime(0, t + startDelay);
      gain.gain.linearRampToValueAtTime(0.25, t + startDelay + 0.02);
      gain.gain.setValueAtTime(0.25, t + startDelay + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.01, t + startDelay + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + startDelay);
      osc.stop(t + startDelay + 0.36);
    };

    playHornTone(466.16, 0.0); // Bb4
    playHornTone(587.33, 0.0); // D5
    playHornTone(466.16, 0.35);
    playHornTone(587.33, 0.35);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.rollGain && this.grindGain && this.ctx) {
      this.rollGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.grindGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    return this.isMuted;
  }
}
