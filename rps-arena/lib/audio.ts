'use client';

export type MusicTrack = 'lofi' | 'arcade' | 'dreamy' | 'groove';

export const MUSIC_TRACKS: Array<{
  id: MusicTrack;
  name: string;
  mood: string;
}> = [
  { id: 'lofi', name: 'Chill Lounge', mood: 'Warm Lo-Fi' },
  { id: 'arcade', name: 'Upbeat Synth', mood: 'Arcade Groove' },
  { id: 'dreamy', name: 'Ambient Drift', mood: 'Soft Chimes' },
  { id: 'groove', name: 'Midnight Rhodes', mood: 'Smooth Funk' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicMaster: GainNode | null = null;
  private musicEcho: DelayNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private volume = 0.65;
  private sfxEnabled = true;
  private musicEnabled = false;
  private track: MusicTrack = 'lofi';
  private step = 0;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
  }

  public configure(opts: {
    sfxEnabled: boolean;
    musicEnabled: boolean;
    volume: number;
    track?: MusicTrack;
  }) {
    this.sfxEnabled = opts.sfxEnabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));
    if (opts.track && opts.track !== this.track) {
      this.track = opts.track;
      if (this.musicEnabled) {
        this.startAmbientMusic();
      }
    }
    if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.12);
    }
    if (opts.musicEnabled && !this.musicEnabled) {
      this.musicEnabled = true;
      this.startAmbientMusic();
    } else if (!opts.musicEnabled && this.musicEnabled) {
      this.musicEnabled = false;
      this.stopAmbientMusic();
    }
  }

  public setTrack(track: MusicTrack) {
    if (this.track === track) return;
    this.track = track;
    if (this.musicEnabled) {
      this.startAmbientMusic();
    }
  }

  public getTrack(): MusicTrack {
    return this.track;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.15,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const targetGain = Math.max(0.001, gainLevel * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(targetGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(540, 0.055, 'triangle', 0.12);
  }

  public playLockMove() {
    this.playTone(392, 0.08, 'sine', 0.16);
    this.playTone(587.33, 0.12, 'triangle', 0.14, 0.045);
  }

  public playCountdownTick(step: 3 | 2 | 1) {
    const freqs = { 3: 440, 2: 523.25, 1: 659.25 };
    this.playTone(freqs[step], 0.12, 'sine', 0.18);
  }

  public playWin() {
    this.playTone(523.25, 0.14, 'triangle', 0.18, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.18, 0.09);
    this.playTone(783.99, 0.24, 'sine', 0.2, 0.18);
  }

  public playMatchVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'triangle', 0.2, idx * 0.09);
    });
  }

  public playLose() {
    this.playTone(220, 0.18, 'sawtooth', 0.1, 0);
    this.playTone(164.81, 0.28, 'triangle', 0.14, 0.1);
  }

  public playDraw() {
    this.playTone(440, 0.14, 'sine', 0.14, 0);
    this.playTone(440, 0.18, 'sine', 0.12, 0.14);
  }

  private scheduleMusicNote(
    freq: number,
    duration: number,
    type: OscillatorType,
    level: number,
    attack = 0.02,
    useEcho = false,
    filterCutoff = 1400
  ) {
    if (!this.ctx || !this.musicMaster) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterCutoff, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicMaster);
    if (useEcho && this.musicEcho) {
      env.connect(this.musicEcho);
    }

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private scheduleSoftKick() {
    if (!this.ctx || !this.musicMaster) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.24, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(env);
    env.connect(this.musicMaster);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  private scheduleSoftHat() {
    if (!this.ctx || !this.musicMaster) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.045, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.musicMaster);
    src.start(now);
  }

  public startAmbientMusic() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.stopAmbientMusic();

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volume * 0.28), ctx.currentTime + 0.4);
    master.connect(ctx.destination);
    this.musicMaster = master;

    const echo = ctx.createDelay(1.0);
    echo.delayTime.setValueAtTime(this.track === 'lofi' || this.track === 'dreamy' ? 0.34 : 0.24, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(this.track === 'dreamy' ? 0.35 : 0.26, ctx.currentTime);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1600, ctx.currentTime);
    echo.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(echo);
    echoFilter.connect(master);
    this.musicEcho = echo;

    this.step = 0;

    if (this.track === 'lofi') {
      const chords: number[][] = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [146.83, 174.61, 220.0, 261.63], // Dm7
        [130.81, 164.81, 196.0, 246.94], // Cmaj7
      ];
      const bass = [87.31, 82.41, 73.42, 65.41];
      const melody: (number | null)[] = [
        523.25, null, 659.25, 587.33, 523.25, null, 440.0, null,
        493.88, null, 587.33, 523.25, 493.88, null, 392.0, null,
        440.0, null, 523.25, 493.88, 440.0, null, 349.23, null,
        392.0, null, 493.88, 523.25, 659.25, null, 523.25, null,
      ];

      const tickLofi = () => {
        if (!this.ctx || !this.musicEnabled) return;
        const idx = this.step % 32;
        const bar = Math.floor(idx / 8);
        const beatInBar = idx % 8;

        if (beatInBar === 0) {
          chords[bar].forEach((freq) => {
            this.scheduleMusicNote(freq, 2.6, 'triangle', 0.055, 0.08, false, 950);
          });
          this.scheduleMusicNote(bass[bar], 2.4, 'sine', 0.14, 0.04, false, 400);
        }

        if (beatInBar === 0 || beatInBar === 3 || beatInBar === 5) {
          this.scheduleSoftKick();
        }
        if (beatInBar % 2 === 1) {
          this.scheduleSoftHat();
        }

        const mel = melody[idx];
        if (mel) {
          this.scheduleMusicNote(mel, 0.55, 'sine', 0.11, 0.015, true, 1800);
        }

        this.step += 1;
      };

      tickLofi();
      this.musicTimer = setInterval(tickLofi, 352);
    } else if (this.track === 'arcade') {
      const chords: number[][] = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [130.81, 164.81, 196.0, 246.94], // Cmaj7
        [196.0, 246.94, 293.66, 329.63], // G6
      ];
      const bass = [110.0, 87.31, 65.41, 98.0];
      const arpOrder = [0, 1, 2, 3, 2, 1, 3, 2];

      const tickArcade = () => {
        if (!this.ctx || !this.musicEnabled) return;
        const idx = this.step % 32;
        const bar = Math.floor(idx / 8);
        const beatInBar = idx % 8;

        if (beatInBar === 0) {
          chords[bar].forEach((freq) => {
            this.scheduleMusicNote(freq, 1.9, 'triangle', 0.045, 0.04, false, 1300);
          });
        }

        if (beatInBar % 2 === 0) {
          this.scheduleMusicNote(bass[bar], 0.32, 'triangle', 0.13, 0.01, false, 600);
          this.scheduleSoftKick();
        } else {
          this.scheduleSoftHat();
        }

        const noteFreq = chords[bar][arpOrder[beatInBar]] * 2;
        this.scheduleMusicNote(noteFreq, 0.28, 'sine', 0.095, 0.01, true, 2600);

        this.step += 1;
      };

      tickArcade();
      this.musicTimer = setInterval(tickArcade, 258);
    } else if (this.track === 'dreamy') {
      // Ambient Drift: Lush Cmaj9 - G6 - Am9 - Fmaj9 floating bell chimes
      const chords: number[][] = [
        [130.81, 196.0, 246.94, 293.66], // Cmaj9
        [98.0, 146.83, 196.0, 246.94],   // G6
        [110.0, 164.81, 246.94, 261.63], // Am9
        [87.31, 130.81, 174.61, 220.0],  // Fmaj7
      ];
      const chimes: (number | null)[] = [
        523.25, null, 783.99, null, 587.33, null, null, 659.25,
        392.0, null, 587.33, null, 493.88, null, null, 523.25,
        440.0, null, 659.25, null, 523.25, null, null, 587.33,
        349.23, null, 523.25, null, 440.0, null, null, 493.88,
      ];

      const tickDreamy = () => {
        if (!this.ctx || !this.musicEnabled) return;
        const idx = this.step % 32;
        const bar = Math.floor(idx / 8);
        const beatInBar = idx % 8;

        if (beatInBar === 0) {
          chords[bar].forEach((freq) => {
            this.scheduleMusicNote(freq, 3.2, 'sine', 0.055, 0.22, false, 900);
          });
        }

        const chime = chimes[idx];
        if (chime) {
          this.scheduleMusicNote(chime, 1.15, 'sine', 0.085, 0.015, true, 2200);
        }

        this.step += 1;
      };

      tickDreamy();
      this.musicTimer = setInterval(tickDreamy, 400);
    } else {
      // Midnight Rhodes: Smooth Funk Dm9 - G13 - Cmaj9 - A7
      const chords: number[][] = [
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [196.0, 246.94, 329.63, 349.23], // G13
        [130.81, 196.0, 246.94, 293.66], // Cmaj9
        [110.0, 164.81, 196.0, 277.18],  // A7
      ];
      const bass = [73.42, 98.0, 65.41, 110.0];
      const stabs = new Set([0, 3, 6]);

      const tickGroove = () => {
        if (!this.ctx || !this.musicEnabled) return;
        const idx = this.step % 32;
        const bar = Math.floor(idx / 8);
        const beatInBar = idx % 8;

        if (stabs.has(beatInBar)) {
          chords[bar].forEach((freq) => {
            this.scheduleMusicNote(freq, 0.45, 'triangle', 0.052, 0.015, true, 1350);
          });
        }

        if (beatInBar === 0 || beatInBar === 2 || beatInBar === 5) {
          const bFreq = beatInBar === 5 ? bass[bar] * 1.5 : bass[bar];
          this.scheduleMusicNote(bFreq, 0.26, 'sine', 0.16, 0.01, false, 450);
        }

        if (beatInBar === 0 || beatInBar === 4) {
          this.scheduleSoftKick();
        }
        if (beatInBar % 2 === 1) {
          this.scheduleSoftHat();
        }

        this.step += 1;
      };

      tickGroove();
      this.musicTimer = setInterval(tickGroove, 268);
    }
  }

  public stopAmbientMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMaster && this.ctx) {
      try {
        this.musicMaster.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
      } catch {
        // ignore
      }
    }
    this.musicMaster = null;
    this.musicEcho = null;
  }
}

export const soundEngine = new SoundEngine();
