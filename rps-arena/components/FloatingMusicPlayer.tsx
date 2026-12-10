'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { ChevronDown, Pause, Play, SkipForward, Volume2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MUSIC_TRACKS, soundEngine, type MusicTrack } from '@/lib/audio';

export default function FloatingMusicPlayer() {
  const { musicEnabled, setMusicEnabled, volume, setVolume, reducedMotion } = useApp();
  const [musicTrack, setMusicTrack] = useState<MusicTrack>(MUSIC_TRACKS[0].id);
  const [minimized, setMinimized] = useState(true);

  useEffect(() => {
    soundEngine.setOnTrackError((msg) => {
      setMusicEnabled(false);
      toast.error(msg);
    });
    return () => {
      soundEngine.setOnTrackError(null);
    };
  }, [setMusicEnabled]);

  const currentTrack = MUSIC_TRACKS.find((t) => t.id === musicTrack) ?? MUSIC_TRACKS[0];

  const handleToggleMusic = () => {
    soundEngine.unlock();
    const next = !musicEnabled;
    soundEngine.setTrack(musicTrack);
    setMusicEnabled(next);
    if (next) soundEngine.playClick();
  };

  const handleNextTrack = () => {
    soundEngine.unlock();
    const curIdx = MUSIC_TRACKS.findIndex((t) => t.id === musicTrack);
    const nextTrack = MUSIC_TRACKS[(curIdx + 1) % MUSIC_TRACKS.length];
    setMusicTrack(nextTrack.id);
    soundEngine.setTrack(nextTrack.id);
    if (!musicEnabled) {
      setMusicEnabled(true);
    }
    soundEngine.playClick();
  };

  if (minimized) {
    return (
      <div className="fixed right-3 bottom-3 z-40 sm:right-6 sm:bottom-6">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          title="Open music player"
          aria-label="Open floating music player"
          className="group relative h-14 w-14 rounded-full bg-slate-950 shadow-xl transition-transform hover:scale-105 sm:h-[72px] sm:w-[72px]"
        >
          <div
            className={
              musicEnabled && !reducedMotion
                ? 'relative h-full w-full overflow-hidden rounded-full animate-vinyl-spin'
                : 'relative h-full w-full overflow-hidden rounded-full animate-vinyl-spin vinyl-paused'
            }
          >
            <Image
              src="/images/music_vinyl_disc_1796673782061.jpg"
              alt="Spinning vinyl record"
              fill
              sizes="72px"
              referrerPolicy="no-referrer"
              className="scale-[1.2] object-cover"
            />
          </div>
          <span
            className={`absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow-sm ${
              musicEnabled ? 'bg-blue-600' : 'bg-slate-700'
            }`}
          >
            {musicEnabled ? (
              <Pause className="h-2.5 w-2.5" />
            ) : (
              <Play className="h-2.5 w-2.5 translate-x-[0.5px]" />
            )}
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Music player"
      className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6"
    >
      <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-xl backdrop-blur-md">
        {/* Large Spinning Vinyl Turntable Recorder */}
        <div className="relative shrink-0">
          <div className="relative h-[72px] w-[72px] overflow-hidden rounded-full bg-slate-950 shadow-md">
            <div
              className={
                musicEnabled && !reducedMotion
                  ? 'relative h-full w-full animate-vinyl-spin'
                  : 'relative h-full w-full animate-vinyl-spin vinyl-paused'
              }
            >
              <Image
                src="/images/music_vinyl_disc_1796673782061.jpg"
                alt="Spinning vinyl record"
                fill
                sizes="72px"
                referrerPolicy="no-referrer"
                className="scale-[1.2] object-cover"
              />
            </div>
          </div>

          {/* Subtle Turntable Tonearm */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-1 right-0 origin-top-right transition-transform duration-300 ${
              musicEnabled ? 'rotate-12' : '-rotate-12'
            }`}
          >
            <div className="flex flex-col items-end">
              <span className="h-2.5 w-2.5 rounded-full border border-slate-300 bg-slate-200 shadow-xs" />
              <span className="-mt-0.5 mr-1 h-6 w-[2px] rounded-full bg-slate-500" />
            </div>
          </div>
        </div>

        {/* Track Info + Play/Pause & Next + Volume Controls */}
        <div className="min-w-[160px] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-slate-900">{currentTrack.name}</p>
                {musicEnabled && (
                  <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
                    <span className="h-2.5 w-[2px] rounded-full bg-blue-600 animate-eq-bar" />
                    <span
                      className="h-3 w-[2px] rounded-full bg-blue-600 animate-eq-bar"
                      style={{ animationDelay: '0.18s' }}
                    />
                    <span
                      className="h-2 w-[2px] rounded-full bg-blue-600 animate-eq-bar"
                      style={{ animationDelay: '0.36s' }}
                    />
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                {musicEnabled ? currentTrack.mood : 'Paused · Tap Play'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMinimized(true)}
              title="Minimize player"
              aria-label="Minimize music player"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                musicEnabled
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {musicEnabled ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{musicEnabled ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextTrack}
              title="Next music track"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <SkipForward className="h-3.5 w-3.5 text-blue-600" />
              <span>Next</span>
            </button>
          </div>

          {/* Music Volume Slider */}
          <div className="flex items-center gap-2 pt-0.5">
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              aria-label="Music volume"
              onChange={(e) => setVolume(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-blue-600"
            />
            <span className="w-8 text-right font-mono-tabular text-[10px] font-bold text-slate-500">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
