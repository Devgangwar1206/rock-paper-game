'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  MinusCircle,
  Pencil,
  RefreshCw,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { soundEngine } from '@/lib/audio';
import CoverStage from '@/components/CoverStage';
import MoveVisual, { MOVE_META } from '@/components/MoveVisual';
import type { Move, RoundOutcome } from '@/lib/types';

type Phase = 'idle' | 'thinking' | 'countdown' | 'reveal';

const PLAYER_AVATARS = [
  { id: 'boy', label: 'Boy', src: '/images/player_boy_avatar_1796729335119.jpg' },
  { id: 'girl', label: 'Girl', src: '/images/light_player_avatar_1796671590887.jpg' },
] as const;

const PLAYER_NAME_STORAGE_KEY = 'rps_arena_player_name';
const GUEST_NAME_STORAGE_KEY = 'rps_arena_guest_name';

function generateGuestName(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `Guest_${num}`;
}

export default function SimpleArenaClient() {
  const { sfxEnabled, setSfxEnabled, reducedMotion } = useApp();

  const [hasStarted, setHasStarted] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [guestFallback, setGuestFallback] = useState('Guest');
  const [avatarIdx, setAvatarIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [countdownNum, setCountdownNum] = useState<3 | 2 | 1 | null>(null);

  const [selectedMove, setSelectedMove] = useState<Move | null>(null);
  const [aiMove, setAiMove] = useState<Move | null>(null);
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);

  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [draws, setDraws] = useState(0);
  const [streak, setStreak] = useState(0);
  const [playerScore, setPlayerScore] = useState<number | null>(null);
  const [roundTick, setRoundTick] = useState(0);

  const [shaking, setShaking] = useState(false);

  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const prevPlayerMovesRef = useRef<Move[]>([]);
  const prevAiMovesRef = useRef<Move[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      let guest = '';
      let initialName = '';
      try {
        const storedGuest = window.localStorage.getItem(GUEST_NAME_STORAGE_KEY);
        if (storedGuest && storedGuest.trim()) {
          guest = storedGuest.trim();
        } else {
          guest = generateGuestName();
          window.localStorage.setItem(GUEST_NAME_STORAGE_KEY, guest);
        }

        const saved = window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
        initialName = saved && saved.trim() ? saved.trim() : guest;
        window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, initialName);
      } catch {
        guest = generateGuestName();
        initialName = guest;
      }
      setGuestFallback(guest);
      setPlayerName(initialName);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    // Wake sleeping backend immediately when user lands on the cover screen
    void fetch('/api/health', { cache: 'no-store' }).catch(() => {});
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const applyReveal = useCallback(
    (data: {
      playerMove: Move;
      aiMove: Move;
      outcome: RoundOutcome;
      playerProfile?: { stats?: { rating?: number } };
    }) => {
      setAiMove(data.aiMove);
      setOutcome(data.outcome);
      setPhase('reveal');

      prevPlayerMovesRef.current = [...prevPlayerMovesRef.current, data.playerMove].slice(-20);
      prevAiMovesRef.current = [...prevAiMovesRef.current, data.aiMove].slice(-20);

      setRoundTick((t) => t + 1);

      if (data.outcome === 'win') {
        setWins((w) => w + 1);
        setStreak((s) => s + 1);
        soundEngine.playWin();
        if (!reducedMotion) {
          void confetti({
            particleCount: 55,
            spread: 60,
            origin: { y: 0.6 },
            colors: ['#2563EB', '#16A34A', '#0EA5E9', '#F59E0B'],
          });
        }
      } else if (data.outcome === 'lose') {
        setLosses((l) => l + 1);
        setStreak(0);
        soundEngine.playLose();
        if (!reducedMotion) {
          setShaking(true);
          const t = setTimeout(() => setShaking(false), 350);
          timersRef.current.push(t);
        }
      } else {
        setDraws((d) => d + 1);
        soundEngine.playDraw();
      }

      if (typeof data.playerProfile?.stats?.rating === 'number') {
        setPlayerScore(data.playerProfile.stats.rating);
      }
    },
    [reducedMotion]
  );

  const handlePlay = useCallback(
    async (move: Move) => {
      if (phase === 'thinking' || phase === 'countdown') return;

      soundEngine.playLockMove();
      setSelectedMove(move);
      setAiMove(null);
      setOutcome(null);
      setPhase('thinking');

      try {
        const res = await fetch('/api/simple-play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerName: playerName.trim() || guestFallback,
            move,
            difficulty: 'medium',
            previousMoves: prevPlayerMovesRef.current,
            previousAiMoves: prevAiMovesRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || 'Could not resolve round.');
          setPhase('idle');
          return;
        }

        if (reducedMotion) {
          applyReveal(data);
          return;
        }

        const t0 = setTimeout(() => {
          setPhase('countdown');
          setCountdownNum(3);
          soundEngine.playCountdownTick(3);

          const t2 = setTimeout(() => {
            setCountdownNum(2);
            soundEngine.playCountdownTick(2);
          }, 360);

          const t1 = setTimeout(() => {
            setCountdownNum(1);
            soundEngine.playCountdownTick(1);
          }, 720);

          const tReveal = setTimeout(() => {
            setCountdownNum(null);
            applyReveal(data);
          }, 1080);

          timersRef.current.push(t2, t1, tReveal);
        }, 250);

        timersRef.current.push(t0);
      } catch {
        toast.error('Network error while playing round.');
        setPhase('idle');
      }
    },
    [applyReveal, guestFallback, phase, playerName, reducedMotion]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hasStarted) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === '1' || k === 'r') void handlePlay('rock');
      if (k === '2' || k === 'p') void handlePlay('paper');
      if (k === '3' || k === 's') void handlePlay('scissors');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePlay, hasStarted]);

  const handleResetSession = () => {
    soundEngine.playClick();
    clearTimers();
    setPhase('idle');
    setCountdownNum(null);
    setSelectedMove(null);
    setAiMove(null);
    setOutcome(null);
    setWins(0);
    setLosses(0);
    setDraws(0);
    setStreak(0);
    setRoundTick(0);
    prevPlayerMovesRef.current = [];
    prevAiMovesRef.current = [];
  };

  if (!hasStarted) {
    return (
      <CoverStage
        sfxEnabled={sfxEnabled}
        onToggleSfx={() => {
          soundEngine.unlock();
          const next = !sfxEnabled;
          setSfxEnabled(next);
          if (next) soundEngine.playClick();
        }}
        onPlayNow={() => {
          soundEngine.unlock();
          soundEngine.playClick();
          setHasStarted(true);
        }}
      />
    );
  }

  const activeAvatar = PLAYER_AVATARS[avatarIdx];

  const handleCycleAvatar = () => {
    soundEngine.playClick();
    setAvatarIdx((prev) => (prev + 1) % PLAYER_AVATARS.length);
  };

  const UNIFIED_MOVE_BTN_STYLE =
    'border-2 border-sky-300 bg-gradient-to-b from-sky-50 via-blue-50/75 to-sky-100/70 hover:border-blue-500 hover:shadow-md';

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] w-full bg-[repeating-conic-gradient(from_-9deg_at_50%_42%,#38BDF8_0deg_10deg,#7DD3FC_10deg_20deg)] px-3 py-4 pb-24 sm:min-h-[calc(100dvh-4rem)] sm:px-6 sm:py-8 sm:pb-20">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 sm:gap-8">
        {/* Main Vibrant Battle Card */}
        <section
          className={`rounded-2xl border-[3px] border-white bg-white/95 p-3.5 shadow-[0_14px_34px_rgba(12,74,110,0.22)] backdrop-blur-md sm:rounded-3xl sm:p-8 ${
            shaking ? 'animate-arena-shake' : ''
          }`}
        >
          {/* Battle Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3 sm:gap-3 sm:pb-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-amber-300 shadow-xs sm:h-8 sm:w-8">
                  <Swords className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <h1 className="font-display text-sm font-black tracking-tight text-slate-900 sm:text-lg">
                  Battle Stage
                </h1>
              </div>
              {playerScore !== null && (
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-tabular text-[11px] font-bold text-emerald-700 sm:text-xs">
                  Score: {playerScore}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  const next = !sfxEnabled;
                  setSfxEnabled(next);
                  if (next) soundEngine.playClick();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 transition-colors hover:bg-sky-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                {sfxEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-rose-500" />
                )}
                <span>{sfxEnabled ? 'SFX On' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetSession}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 transition-colors hover:bg-amber-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Clash Stage: COMPUTER AI (Left) vs PLAYER 1 (Right) side-by-side on mobile & desktop */}
          <div className="my-5 grid min-h-[170px] grid-cols-[1fr_auto_1fr] items-start gap-2 sm:my-8 sm:min-h-[210px] sm:grid-cols-3 sm:gap-6">
            {/* LEFT: Computer AI Pick */}
            <div className="flex flex-col items-center justify-center">
              <div className="mb-2 flex items-center gap-1.5 sm:mb-3 sm:gap-2">
                <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-lg border-2 border-indigo-300 bg-indigo-50 sm:h-7 sm:w-7">
                  <Image
                    src="/images/light_ai_avatar_1796671591324.jpg"
                    alt="Computer AI avatar"
                    fill
                    sizes="28px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <span className="truncate text-[10px] font-extrabold tracking-wide text-indigo-900 sm:text-xs">
                  COMPUTER AI
                </span>
              </div>

              {aiMove && phase === 'reveal' ? (
                <motion.div
                  key={`ai-${aiMove}-${roundTick}`}
                  initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.16 }}
                  className={`flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 shadow-md sm:h-36 sm:w-36 sm:gap-2 sm:p-3 ${
                    outcome === 'lose'
                      ? 'border-emerald-400 bg-gradient-to-b from-emerald-50 to-emerald-100/70 ring-4 ring-emerald-200/60'
                      : outcome === 'win'
                      ? 'border-rose-400 bg-gradient-to-b from-rose-50 to-rose-100/70'
                      : 'border-indigo-300 bg-gradient-to-b from-indigo-50 to-sky-50'
                  }`}
                >
                  <MoveVisual
                    move={aiMove}
                    fluid
                    className="h-14 w-14 border-2 border-white shadow-xs sm:h-[90px] sm:w-[90px]"
                  />
                  <span className="text-[11px] font-extrabold text-slate-900 sm:text-xs">
                    {MOVE_META[aiMove].label}
                  </span>
                </motion.div>
              ) : (
                <div className="relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-indigo-300 bg-gradient-to-b from-indigo-100 to-sky-100 shadow-md sm:h-36 sm:w-36">
                  <Image
                    src="/images/light_ai_avatar_1796671591324.jpg"
                    alt="Computer AI opponent"
                    fill
                    sizes="(max-width: 640px) 96px, 144px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-indigo-600/90 py-0.5 text-center text-[10px] font-bold text-white backdrop-blur-xs sm:py-1 sm:text-[11px]">
                    {phase === 'thinking'
                      ? 'Thinking...'
                      : phase === 'countdown'
                      ? 'Locked!'
                      : 'AI Ready'}
                  </div>
                </div>
              )}

              <div className="mt-2.5 flex h-[30px] items-center justify-center sm:mt-3 sm:h-[34px]">
                <span className="whitespace-nowrap rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 sm:px-3 sm:text-xs">
                  <span className="sm:hidden">Smart AI</span>
                  <span className="hidden sm:inline">Smart Opponent</span>
                </span>
              </div>
            </div>

            {/* CENTER: VS / Countdown / Outcome */}
            <div className="flex min-w-[68px] flex-col items-center justify-center self-center px-1 py-2 text-center sm:min-w-0 sm:py-3">
              {phase === 'idle' ? (
                <div className="flex flex-col items-center gap-1 sm:gap-1.5">
                  <span className="font-display text-3xl font-black tracking-tight text-[#FDE047] sm:text-5xl [text-shadow:0_2px_0_#D97706,0_5px_12px_rgba(15,23,42,0.22)]">
                    VS
                  </span>
                  <p className="text-[10px] font-bold text-sky-700 sm:text-xs">
                    <span className="sm:hidden">Pick below</span>
                    <span className="hidden sm:inline">Choose Rock, Paper, or Scissors below</span>
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  {phase === 'thinking' && (
                    <motion.div
                      key="thinking"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-1.5 sm:gap-2"
                    >
                      <Cpu className="h-6 w-6 animate-pulse text-indigo-600 sm:h-7 sm:w-7" />
                      <p className="font-display text-xs font-extrabold text-indigo-700 sm:text-base">
                        <span className="sm:hidden">Choosing...</span>
                        <span className="hidden sm:inline">AI is choosing...</span>
                      </p>
                    </motion.div>
                  )}

                  {phase === 'countdown' && countdownNum !== null && (
                    <motion.div
                      key={`cd-${countdownNum}`}
                      initial={reducedMotion ? false : { scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1.08, opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="font-mono-tabular text-4xl font-black text-blue-600 sm:text-6xl [text-shadow:0_3px_0_#BFDBFE]"
                    >
                      {countdownNum}
                    </motion.div>
                  )}

                  {phase === 'reveal' && outcome && (
                    <motion.div
                      key="reveal"
                      initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex flex-col items-center gap-1 sm:gap-2"
                    >
                      {outcome === 'win' && (
                        <div className="flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-700 shadow-xs sm:gap-2 sm:px-4 sm:py-1.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                          <span className="font-display text-xs font-black whitespace-nowrap sm:text-xl">
                            YOU WIN
                          </span>
                        </div>
                      )}
                      {outcome === 'lose' && (
                        <div className="flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1 text-rose-700 shadow-xs sm:gap-2 sm:px-4 sm:py-1.5">
                          <XCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                          <span className="font-display text-xs font-black whitespace-nowrap sm:text-xl">
                            AI WINS
                          </span>
                        </div>
                      )}
                      {outcome === 'draw' && (
                        <div className="flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 text-blue-700 shadow-xs sm:gap-2 sm:px-4 sm:py-1.5">
                          <MinusCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                          <span className="font-display text-xs font-black whitespace-nowrap sm:text-xl">
                            DRAW
                          </span>
                        </div>
                      )}
                      <p className="text-[10px] font-bold text-slate-600 sm:text-xs">
                        {outcome === 'win'
                          ? '+12 pts'
                          : outcome === 'draw'
                          ? '+3 pts'
                          : 'Play again'}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>

            {/* RIGHT: Player 1 Pick */}
            <div className="flex flex-col items-center justify-center">
              <div className="mb-2 flex items-center gap-1.5 sm:mb-3 sm:gap-2">
                <button
                  type="button"
                  onClick={handleCycleAvatar}
                  title={`Switch player avatar (${activeAvatar.label})`}
                  aria-label="Switch player avatar"
                  className="relative h-6 w-6 shrink-0 overflow-hidden rounded-lg border-2 border-amber-300 bg-amber-50 transition-transform hover:scale-105 sm:h-7 sm:w-7"
                >
                  <Image
                    src={activeAvatar.src}
                    alt={`${activeAvatar.label} player avatar`}
                    fill
                    sizes="28px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </button>
                <span className="max-w-[78px] truncate text-[10px] font-extrabold tracking-wide text-blue-900 sm:max-w-[150px] sm:text-xs">
                  {(playerName.trim() || guestFallback).toUpperCase()}
                </span>
              </div>

              {selectedMove ? (
                <motion.div
                  key={`p-${selectedMove}-${roundTick}`}
                  initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.16 }}
                  className={`flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 shadow-md sm:h-36 sm:w-36 sm:gap-2 sm:p-3 ${
                    outcome === 'win'
                      ? 'border-emerald-400 bg-gradient-to-b from-emerald-50 to-emerald-100/70 ring-4 ring-emerald-200/60'
                      : outcome === 'lose'
                      ? 'border-rose-400 bg-gradient-to-b from-rose-50 to-rose-100/70'
                      : 'border-sky-300 bg-gradient-to-b from-sky-50 to-amber-50'
                  }`}
                >
                  <MoveVisual
                    move={selectedMove}
                    fluid
                    className="h-14 w-14 border-2 border-white shadow-xs sm:h-[90px] sm:w-[90px]"
                  />
                  <span className="text-[11px] font-extrabold text-slate-900 sm:text-xs">
                    {MOVE_META[selectedMove].label}
                  </span>
                </motion.div>
              ) : (
                <div className="relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 to-sky-100 shadow-md sm:h-36 sm:w-36">
                  <Image
                    src={activeAvatar.src}
                    alt={`${activeAvatar.label} challenger`}
                    fill
                    sizes="(max-width: 640px) 96px, 144px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleCycleAvatar}
                    title={`Switch avatar (currently ${activeAvatar.label})`}
                    aria-label="Change player avatar"
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/90 bg-white/90 text-blue-600 shadow-sm transition-transform hover:scale-110 hover:bg-white sm:top-2 sm:right-2 sm:h-7 sm:w-7"
                  >
                    <RefreshCw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 bg-blue-600/90 py-0.5 text-center text-[10px] font-bold text-white backdrop-blur-xs sm:py-1 sm:text-[11px]">
                    Pick a move
                  </div>
                </div>
              )}

              {/* Inline Player Name Input right below Player Photo */}
              <div className="mt-2.5 w-28 sm:mt-3 sm:w-44">
                <label htmlFor="player-name-input" className="sr-only">
                  Player Name
                </label>
                <div className="relative flex h-[30px] items-center rounded-xl border-2 border-sky-200 bg-sky-50/70 px-2 transition-colors focus-within:border-blue-600 focus-within:bg-white sm:h-[34px] sm:px-3">
                  <input
                    id="player-name-input"
                    type="text"
                    autoComplete="off"
                    suppressHydrationWarning
                    maxLength={24}
                    value={playerName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setPlayerName(nextName);
                      try {
                        if (nextName.trim()) {
                          window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, nextName.trim());
                        }
                      } catch {
                        // Ignore storage quota/privacy errors
                      }
                    }}
                    onBlur={() => {
                      if (!playerName.trim()) {
                        setPlayerName(guestFallback);
                        try {
                          window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, guestFallback);
                        } catch {
                          // Ignore storage errors
                        }
                      }
                    }}
                    placeholder="Your name"
                    className="w-full bg-transparent pr-4 text-center text-[11px] font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none sm:pr-5 sm:text-xs"
                  />
                  <Pencil className="pointer-events-none absolute right-2 h-3 w-3 text-sky-500 sm:right-2.5" />
                </div>
              </div>
            </div>
          </div>

          {/* Colorful Move Selection Buttons (3 columns side-by-side on mobile & desktop) */}
          <div className="grid grid-cols-3 gap-2 border-t border-sky-100 pt-4 sm:gap-4 sm:pt-6">
            {(['rock', 'paper', 'scissors'] as Move[]).map((move, idx) => {
              const busy = phase === 'thinking' || phase === 'countdown';
              return (
                <button
                  key={move}
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePlay(move)}
                  className={`group flex flex-col items-center gap-1.5 rounded-xl p-2.5 text-center transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-row sm:gap-4 sm:rounded-2xl sm:p-4 sm:text-left ${UNIFIED_MOVE_BTN_STYLE}`}
                >
                  <MoveVisual
                    move={move}
                    fluid
                    className="h-14 w-14 shrink-0 border-2 border-white shadow-sm transition-transform group-hover:scale-105 sm:h-[72px] sm:w-[72px]"
                  />
                  <div className="min-w-0 sm:flex-1">
                    <div className="flex items-center justify-center sm:justify-between">
                      <span className="font-display text-xs font-extrabold text-slate-900 sm:text-lg">
                        {MOVE_META[move].label}
                      </span>
                      <span className="hidden font-mono-tabular text-xs font-bold text-slate-400 sm:inline">
                        [{idx + 1}]
                      </span>
                    </div>
                    <p className="mt-0.5 hidden text-xs font-medium text-slate-600 sm:block">
                      {MOVE_META[move].beats}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Session Stats Cards (Wins, Losses, Draws, Streak) with Studio Photos */}
        <section className="space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-white sm:text-2xl [text-shadow:0_2px_6px_rgba(12,74,110,0.35)]">
                Your Match Scoreboard
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-white/95 sm:text-sm [text-shadow:0_1px_2px_rgba(12,74,110,0.3)]">
                Live stats for {playerName.trim() || guestFallback}
              </p>
            </div>
            <Link
              href="/leaderboard"
              onClick={() => soundEngine.playClick()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-sm transition-colors hover:bg-white sm:px-4 sm:py-2 whitespace-nowrap shrink-0"
            >
              View Leaderboard
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              {
                label: 'Wins',
                value: wins,
                sub: 'Rounds won vs AI',
                image: '/images/stat_wins_icon_1796672813739.jpg',
                alt: 'Winner trophy',
                valueColor: 'text-emerald-600',
                cardStyle:
                  'border-2 border-emerald-300 bg-gradient-to-br from-white via-emerald-50 to-emerald-100/75',
              },
              {
                label: 'Losses',
                value: losses,
                sub: 'Rounds lost to AI',
                image: '/images/stat_losses_icon_1796672814341.jpg',
                alt: 'Sparring shield',
                valueColor: 'text-rose-600',
                cardStyle:
                  'border-2 border-rose-300 bg-gradient-to-br from-white via-rose-50 to-rose-100/75',
              },
              {
                label: 'Draws',
                value: draws,
                sub: 'Tied rounds',
                image: '/images/stat_draws_icon_1796672814931.jpg',
                alt: 'Balanced scale',
                valueColor: 'text-sky-700',
                cardStyle:
                  'border-2 border-sky-300 bg-gradient-to-br from-white via-sky-50 to-sky-100/75',
              },
              {
                label: 'Streak',
                value: streak,
                sub: 'Consecutive wins',
                image: '/images/stat_streak_icon_1796672814914.jpg',
                alt: 'Win streak flame',
                valueColor: 'text-amber-600',
                cardStyle:
                  'border-2 border-amber-300 bg-gradient-to-br from-white via-amber-50 to-amber-100/75',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`flex items-center gap-3 rounded-2xl p-3 shadow-md transition-transform hover:-translate-y-0.5 sm:gap-4 sm:p-4 ${stat.cardStyle}`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-white shadow-xs sm:h-[72px] sm:w-[72px]">
                  <Image
                    src={stat.image}
                    alt={stat.alt}
                    fill
                    sizes="(max-width: 640px) 48px, 72px"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600 sm:text-xs">
                    {stat.label}
                  </p>
                  <p className={`mt-0.5 font-mono-tabular text-2xl font-black sm:text-3xl ${stat.valueColor}`}>
                    {stat.value}
                  </p>
                  <p className="mt-0.5 hidden text-xs font-medium text-slate-500 sm:block">
                    {stat.sub}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
