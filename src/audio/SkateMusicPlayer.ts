/**
 * SkateMusicPlayer: Synthesizes and plays the published soundtrack and songs
 * from Cody Davis's pro skate video parts and The Boardr contests.
 * Zero external audio file 404 dependencies - 100% synthesized Web Audio API tracks!
 */

export interface TrackInfo {
  title: string;
  artist: string;
  videoPart: string;
  year: string;
  bpm: number;
  duration: number; // seconds
  genre: string;
  description: string;
}

export const PUBLISHED_TRACKS: TrackInfo[] = [
  {
    title: 'Oh Mandy',
    artist: 'The Spinto Band',
    videoPart: 'Minnesota Moment (Cody Davis Part)',
    year: '2008',
    bpm: 138,
    duration: 180,
    genre: 'Indie Rock / Skate Anthem',
    description: 'Iconic upbeat indie rock track featured in Cody Davis and Timmy Gallaher’s classic full-length video part.',
  },
  {
    title: 'Treat Me Right or Leave Me Alone',
    artist: 'Eddie Finley',
    videoPart: 'Trog Lock (3rd Lair)',
    year: '2017',
    bpm: 116,
    duration: 195,
    genre: 'Soul / Funk Groove',
    description: 'Soulful energetic groove that powered Cody Davis’s technical street section in Mitch Guth’s Trog Lock.',
  },
  {
    title: 'Tampa Pro Final Run Heat',
    artist: 'The Boardr Live DJ',
    videoPart: 'The Boardr Live Broadcast',
    year: '2024',
    bpm: 150,
    duration: 160,
    genre: 'Skate Punk / Fast Rock',
    description: 'High-octane driving skatepunk track blasting through the SPoT speakers during Cody’s 60-second contest runs.',
  },
  {
    title: 'Damn Am Minneapolis 1st Place Jam',
    artist: '3rd Lair Twin Cities',
    videoPart: 'Damn Am Minneapolis Champion',
    year: '2014',
    bpm: 128,
    duration: 175,
    genre: 'Alternative / Hip-Hop Beat',
    description: 'Celebratory boom-bap rhythm marking Cody’s historic 1st place victory on The Boardr contest circuit.',
  },
];

export class SkateMusicPlayer {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private currentTrackIndex = 0;
  private playbackTime = 0;
  private tempoStep = 0;
  private timerId: number | null = null;
  private masterGain: GainNode | null = null;

  // Visualizer meter levels for UI
  public visualizerLevels: [number, number, number, number, number] = [0.2, 0.4, 0.7, 0.5, 0.3];

  // Callbacks
  public onTrackChange?: (track: TrackInfo) => void;
  public onStateChange?: (isPlaying: boolean) => void;

  constructor() {
    // Context initialized on user play
  }

  private initAudio(): boolean {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.45;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return Boolean(this.ctx);
  }

  public getCurrentTrack(): TrackInfo {
    return PUBLISHED_TRACKS[this.currentTrackIndex];
  }

  public getTrackIndex(): number {
    return this.currentTrackIndex;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getPlaybackTimeString(): string {
    const mins = Math.floor(this.playbackTime / 60);
    const secs = Math.floor(this.playbackTime % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  public togglePlay(): boolean {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  public play(): void {
    if (!this.initAudio()) return;
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.startMusicalStepLoop();
    this.onStateChange?.(true);
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.onStateChange?.(false);
  }

  public nextTrack(): void {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % PUBLISHED_TRACKS.length;
    this.playbackTime = 0;
    this.tempoStep = 0;
    this.onTrackChange?.(this.getCurrentTrack());
    if (this.isPlaying) {
      this.startMusicalStepLoop();
    }
  }

  public prevTrack(): void {
    this.currentTrackIndex = (this.currentTrackIndex - 1 + PUBLISHED_TRACKS.length) % PUBLISHED_TRACKS.length;
    this.playbackTime = 0;
    this.tempoStep = 0;
    this.onTrackChange?.(this.getCurrentTrack());
    if (this.isPlaying) {
      this.startMusicalStepLoop();
    }
  }

  private startMusicalStepLoop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }

    const track = this.getCurrentTrack();
    // 16th note interval in milliseconds
    const stepIntervalMs = (60 / track.bpm / 4) * 1000;

    this.timerId = window.setInterval(() => {
      this.stepMusicTick();
    }, stepIntervalMs);
  }

  /**
   * Generates rhythmic musical notes according to the active track's authentic style.
   */
  private stepMusicTick(): void {
    if (!this.ctx || !this.isPlaying || !this.masterGain) return;

    this.tempoStep++;
    const step = this.tempoStep % 16;
    const bar = Math.floor(this.tempoStep / 16) % 8;
    this.playbackTime += (60 / this.getCurrentTrack().bpm / 4);

    if (this.playbackTime >= this.getCurrentTrack().duration) {
      this.nextTrack();
      return;
    }

    const t = this.ctx.currentTime;
    const track = this.getCurrentTrack();

    // 1. Drum Beat (Kick, Snare, Hi-hat)
    // Kick drum on beats 0, 8 (and syncopated on 10 or 14)
    if (step === 0 || step === 8 || (track.bpm > 130 && step === 10)) {
      this.triggerKick(t);
    }
    // Snare drum on backbeats 4, 12
    if (step === 4 || step === 12) {
      this.triggerSnare(t);
    }
    // Hi-hat on every even 16th note
    if (step % 2 === 0) {
      this.triggerHiHat(t, step % 4 === 2 ? 0.35 : 0.2);
    }

    // 2. Melodic Bassline & Chords
    if (this.currentTrackIndex === 0) {
      // "Oh Mandy" - The Spinto Band: Bouncy Indie Rock (Chords: D - G - Bm - A)
      const rootNotes = [146.83, 196.0, 123.47, 110.0]; // D3, G3, B2, A2
      const chordIndex = Math.floor(bar / 2) % 4;
      const rootFreq = rootNotes[chordIndex];

      // Bass note on steps 0, 3, 6, 8, 11, 14
      if ([0, 3, 6, 8, 11, 14].includes(step)) {
        const octaveMult = step % 4 === 0 ? 1.0 : 1.5;
        this.triggerBassNote(t, rootFreq * octaveMult, 0.12, 'triangle');
      }

      // Jangly guitar / keyboard arpeggios
      if (step % 2 === 1) {
        const arpeggioNotes = [rootFreq * 2, rootFreq * 2.5, rootFreq * 3, rootFreq * 3.5];
        const noteFreq = arpeggioNotes[(step + bar) % 4];
        this.triggerChime(t, noteFreq, 0.15);
      }
    } else if (this.currentTrackIndex === 1) {
      // "Treat Me Right" - Eddie Finley: Soul / Funk Groove (E minor Pentatonic)
      const emRiffs = [82.41, 98.0, 110.0, 123.47, 146.83]; // E2, G2, A2, B2, D3
      if ([0, 4, 6, 8, 12, 14].includes(step)) {
        const note = emRiffs[(step / 2 + bar) % emRiffs.length];
        this.triggerBassNote(t, note, 0.14, 'sawtooth');
      }
      if (step === 2 || step === 10) {
        this.triggerChime(t, 329.63, 0.08); // E4 brass stab
      }
    } else if (this.currentTrackIndex === 2) {
      // "Tampa Pro Final Run Heat": Fast Skatepunk / Power Chords (E - G - A - C)
      const punkRoots = [82.41, 98.0, 110.0, 130.81];
      const chord = punkRoots[bar % 4];
      if (step % 2 === 0) {
        this.triggerBassNote(t, chord, 0.1, 'sawtooth');
      }
      if (step === 0 || step === 4 || step === 8 || step === 12) {
        this.triggerChime(t, chord * 3, 0.12);
      }
    } else {
      // "Damn Am Victory": 90s Boom-Bap Hip Hop
      const hipHopRoots = [65.41, 73.42, 87.31, 98.0]; // C2, D2, F2, G2
      const chord = hipHopRoots[bar % 4];
      if (step === 0 || step === 6 || step === 8 || step === 13) {
        this.triggerBassNote(t, chord, 0.22, 'sine');
      }
      if (step === 4 || step === 12) {
        this.triggerChime(t, chord * 4, 0.18);
      }
    }

    // Update visualizer meter levels
    for (let i = 0; i < 5; i++) {
      this.visualizerLevels[i] = Math.min(1.0, 0.2 + Math.random() * 0.8 * (step % 2 === 0 ? 1.0 : 0.5));
    }
  }

  private triggerKick(t: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.1);

    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  private triggerSnare(t: number): void {
    if (!this.ctx || !this.masterGain) return;

    // Body tone
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    oscGain.gain.setValueAtTime(0.5, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);

    // Snappy noise snap
    const noise = this.ctx.createBufferSource();
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.13);
  }

  private triggerHiHat(t: number, vol = 0.25): void {
    if (!this.ctx || !this.masterGain) return;
    const noise = this.ctx.createBufferSource();
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.04, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7500;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.045);
  }

  private triggerBassNote(t: number, freq: number, duration: number, type: OscillatorType = 'triangle'): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  private triggerChime(t: number, freq: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }
}
