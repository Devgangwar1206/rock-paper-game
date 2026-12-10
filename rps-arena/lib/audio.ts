'use client';

export type MusicTrack = 'song1' | 'song2' | 'song3' | 'song4';

export interface MusicTrackMeta {
  id: MusicTrack;
  name: string;
  mood: string;
  src: string;
}

/**
 * Custom background songs placed inside `rps-arena/public/audio/`.
 * Replace or rename titles/filenames here to match your downloaded MP3 files.
 */
export const MUSIC_TRACKS: MusicTrackMeta[] = [
  { id: 'song1', name: 'Song 1', mood: 'Custom Track', src: '/audio/song1.mp3' },
  { id: 'song2', name: 'Song 2', mood: 'Custom Track', src: '/audio/song2.mp3' },
  { id: 'song3', name: 'Song 3', mood: 'Custom Track', src: '/audio/song3.mp3' },
  { id: 'song4', name: 'Song 4', mood: 'Custom Track', src: '/audio/song4.mp3' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private volume = 0.85;
  private sfxEnabled = true;
  private musicEnabled = false;
  private track: MusicTrack = MUSIC_TRACKS[0].id;
  private onTrackError: ((msg: string) => void) | null = null;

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

  public setOnTrackError(handler: ((msg: string) => void) | null) {
    this.onTrackError = handler;
  }

  public configure(opts: {
    sfxEnabled: boolean;
    musicEnabled: boolean;
    volume: number;
    track?: MusicTrack;
  }) {
    this.sfxEnabled = opts.sfxEnabled;
    this.volume = Math.max(0, Math.min(1, opts.volume));

    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }

    if (opts.track && opts.track !== this.track) {
      this.track = opts.track;
      if (this.musicEnabled) {
        this.startMusic();
      }
    }

    if (opts.musicEnabled && !this.musicEnabled) {
      this.musicEnabled = true;
      this.startMusic();
    } else if (!opts.musicEnabled && this.musicEnabled) {
      this.musicEnabled = false;
      this.stopMusic();
    }
  }

  public setTrack(track: MusicTrack) {
    if (this.track === track) return;
    this.track = track;
    if (this.musicEnabled) {
      this.startMusic();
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

  public startMusic() {
    if (typeof window === 'undefined') return;
    this.stopMusic();

    const meta = MUSIC_TRACKS.find((t) => t.id === this.track) ?? MUSIC_TRACKS[0];
    const audio = new Audio(meta.src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.volume;

    audio.addEventListener('error', () => {
      this.onTrackError?.(`Add ${meta.src.replace('/audio/', '')} in rps-arena/public/audio/`);
    });

    this.audioEl = audio;
    void audio.play().catch(() => {
      // Autoplay restriction or missing file handled via error event
    });
  }

  public stopMusic() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
  }
}

export const soundEngine = new SoundEngine();
