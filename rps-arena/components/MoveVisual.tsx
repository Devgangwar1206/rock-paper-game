'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Shield, Hand, Scissors } from 'lucide-react';
import type { Move } from '@/lib/types';

export const MOVE_META: Record<
  Move,
  {
    label: string;
    beats: string;
    image: string;
    FallbackIcon: typeof Shield;
  }
> = {
  rock: {
    label: 'Rock',
    beats: 'Crushes Scissors',
    image: '/images/cover_rock_hero_1796723100864.jpg',
    FallbackIcon: Hand,
  },
  paper: {
    label: 'Paper',
    beats: 'Covers Rock',
    image: '/images/cover_paper_hero_1796723100222.jpg',
    FallbackIcon: Shield,
  },
  scissors: {
    label: 'Scissors',
    beats: 'Cuts Paper',
    image: '/images/cover_scissors_hero_1796723101963.jpg',
    FallbackIcon: Scissors,
  },
};

export default function MoveVisual({
  move,
  size = 80,
  fluid = false,
  className = '',
}: {
  move: Move;
  size?: number;
  fluid?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = MOVE_META[move];
  const Icon = meta.FallbackIcon;
  const sizeStyle = fluid ? undefined : { width: size, height: size };

  if (imgFailed) {
    return (
      <div
        style={sizeStyle}
        className={`flex items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-blue-600 ${className}`}
      >
        <Icon className="h-6 w-6 text-blue-600 sm:h-7 sm:w-7" />
      </div>
    );
  }

  return (
    <div
      style={sizeStyle}
      className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${className}`}
    >
      <Image
        src={meta.image}
        alt={`${meta.label} emblem`}
        fill
        sizes={fluid ? '(max-width: 640px) 64px, 96px' : `${size}px`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="object-cover"
      />
    </div>
  );
}
