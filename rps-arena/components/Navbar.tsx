'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { soundEngine } from '@/lib/audio';

export default function Navbar() {
  const pathname = usePathname();

  const isPlay = pathname === '/';
  const isLeaderboard = pathname.startsWith('/leaderboard');

  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-sky-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-3 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <Link
          href="/"
          onClick={() => soundEngine.playClick()}
          className="font-display text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
        >
          RPS ARENA
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-4 text-xs font-semibold sm:gap-6 sm:text-sm sm:font-medium">
          <Link
            href="/"
            onClick={() => soundEngine.playClick()}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isPlay
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Play vs AI
          </Link>
          <Link
            href="/leaderboard"
            onClick={() => soundEngine.playClick()}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              isLeaderboard
                ? 'border-blue-600 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Leaderboard
          </Link>
        </nav>

        {/* Zone 3: Primary CTA */}
        <div className="hidden sm:flex items-center shrink-0">
          <Link
            href={isLeaderboard ? '/' : '/leaderboard'}
            onClick={() => soundEngine.playClick()}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            {isLeaderboard ? 'Play vs AI' : 'View Scores'}
          </Link>
        </div>
      </div>
    </header>
  );
}
