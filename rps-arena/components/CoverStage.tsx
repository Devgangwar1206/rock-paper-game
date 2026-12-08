'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '@/lib/audio';
import type { Move } from '@/lib/types';

interface FighterInfo {
  id: Move;
  label: string;
  title: string;
  image: string;
  floatDelayClass: string;
}

const FIGHTERS: FighterInfo[] = [
  {
    id: 'rock',
    label: 'ROCK',
    title: 'Stone Titan',
    image: '/images/cover_rock_hero_1796723100864.jpg',
    floatDelayClass: 'animate-cover-float',
  },
  {
    id: 'paper',
    label: 'PAPER',
    title: 'Notebook Ace',
    image: '/images/cover_paper_hero_1796723100222.jpg',
    floatDelayClass: 'animate-cover-float [animation-delay:0.45s]',
  },
  {
    id: 'scissors',
    label: 'SCISSORS',
    title: 'Snip Twins',
    image: '/images/cover_scissors_hero_1796723101963.jpg',
    floatDelayClass: 'animate-cover-float [animation-delay:0.9s]',
  },
];

export default function CoverStage({
  sfxEnabled,
  onToggleSfx,
  onPlayNow,
}: {
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onPlayNow: () => void;
}) {
  const [selectedFighter, setSelectedFighter] = useState<Move>('paper');

  const handleSelectFighter = (id: Move) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setSelectedFighter(id);
  };

  return (
    <section
      aria-label="RPS Arena Cover"
      className="fixed inset-0 top-14 z-30 flex flex-col items-center justify-center overflow-hidden bg-[repeating-conic-gradient(from_-9deg_at_50%_46%,#38BDF8_0deg_10deg,#7DD3FC_10deg_20deg)] px-4 py-6 sm:top-16 sm:px-8"
    >
      {/* Top-Right Corner Icon-Only SFX Toggle */}
      <button
        type="button"
        onClick={onToggleSfx}
        aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        title={sfxEnabled ? 'Sound On' : 'Sound Off'}
        className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/90 shadow-lg backdrop-blur-xs transition-transform hover:scale-105 hover:bg-white active:scale-95 sm:top-6 sm:right-6 sm:h-11 sm:w-11"
      >
        {sfxEnabled ? (
          <Volume2 className="h-5 w-5 text-blue-600" />
        ) : (
          <VolumeX className="h-5 w-5 text-rose-600" />
        )}
      </button>

      {/* Centered Hero Stack: Title + Rock Paper Scissors + Large Circular Play Button */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center justify-center gap-6 sm:gap-9">
        {/* Bold 3D Arcade Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <span className="font-display text-[11px] font-extrabold tracking-wider text-rose-900 sm:text-base">
              THE
            </span>
            <h1 className="font-display text-3xl font-black tracking-tight text-[#FDE047] sm:text-6xl lg:text-7xl [text-shadow:0_3px_0_#D97706,0_6px_0_#78350F,0_12px_24px_rgba(15,23,42,0.35)]">
              RPS ARENA
            </h1>
            <span className="font-display text-[11px] font-extrabold tracking-wider text-rose-900 sm:text-base">
              CLASH
            </span>
          </div>
        </div>

        {/* Centered Interactive Rock, Paper, Scissors Characters */}
        <div className="grid w-full max-w-xs grid-cols-3 items-center justify-items-center gap-3 sm:max-w-2xl sm:gap-8">
          {FIGHTERS.map((fighter) => {
            const isSelected = fighter.id === selectedFighter;
            return (
              <button
                key={fighter.id}
                type="button"
                onClick={() => handleSelectFighter(fighter.id)}
                onMouseEnter={() => setSelectedFighter(fighter.id)}
                aria-label={fighter.title}
                className={`group flex flex-col items-center gap-2 transition-transform duration-200 focus:outline-none sm:gap-3 ${
                  isSelected
                    ? '-translate-y-1.5 scale-105'
                    : 'hover:-translate-y-1 hover:scale-[1.03]'
                }`}
              >
                <div
                  className={`relative h-[88px] w-[88px] overflow-hidden rounded-2xl border-[3px] bg-[#7DD3FC] shadow-lg transition-all sm:h-36 sm:w-36 sm:border-4 lg:h-44 lg:w-44 ${
                    fighter.floatDelayClass
                  } ${
                    isSelected
                      ? 'border-amber-300 ring-4 ring-amber-400/50 shadow-amber-900/25'
                      : 'border-white/90 group-hover:border-amber-200'
                  }`}
                >
                  <Image
                    src={fighter.image}
                    alt={fighter.title}
                    fill
                    sizes="(max-width: 640px) 88px, (max-width: 1024px) 144px, 176px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>

                <span
                  className={`font-display text-xs font-black tracking-wider transition-colors sm:text-base ${
                    isSelected
                      ? 'text-[#FEF08A] [text-shadow:0_2px_0_#92400E]'
                      : 'text-white [text-shadow:0_2px_4px_rgba(15,23,42,0.35)]'
                  }`}
                >
                  {fighter.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Large Centered Circular Play Button (Icon Only, No Text) */}
        <button
          type="button"
          onClick={onPlayNow}
          aria-label="Play game"
          title="Play"
          className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-white shadow-[0_6px_0_#1E40AF,0_16px_30px_rgba(15,23,42,0.3)] transition-all hover:scale-105 hover:bg-blue-500 active:translate-y-1 active:scale-95 active:shadow-[0_2px_0_#1E40AF,0_8px_16px_rgba(15,23,42,0.25)] sm:h-24 sm:w-24 md:h-28 md:w-28"
        >
          <Play className="h-10 w-10 translate-x-[2px] fill-current sm:h-12 sm:w-12 md:h-14 md:w-14" />
        </button>
      </div>
    </section>
  );
}
