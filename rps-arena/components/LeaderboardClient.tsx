'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search, Trophy } from 'lucide-react';
import { soundEngine } from '@/lib/audio';
import type { LeaderboardRow } from '@/lib/types';

export default function LeaderboardClient() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const queryKey = `${page}:${search}`;
  const [loadedKey, setLoadedKey] = useState('');
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      timeframe: 'all-time',
      page: String(page),
      pageSize: '15',
      search,
    });
    fetch(`/api/leaderboard?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setRows(Array.isArray(data.rows) ? data.rows : []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
        setLoadedKey(queryKey);
      })
      .catch(() => {
        if (active) setLoadedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [page, search, queryKey]);

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] w-full bg-[repeating-conic-gradient(from_-9deg_at_50%_42%,#38BDF8_0deg_10deg,#7DD3FC_10deg_20deg)] px-4 py-6 pb-24 sm:min-h-[calc(100dvh-4rem)] sm:px-6 sm:py-8 sm:pb-20">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        {/* Top Arcade Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-black tracking-tight text-[#FDE047] sm:text-4xl [text-shadow:0_2px_0_#D97706,0_4px_10px_rgba(12,74,110,0.3)]">
              All Players Leaderboard
            </h1>
            <p className="mt-1 text-sm font-bold text-white/95 [text-shadow:0_1px_2px_rgba(12,74,110,0.35)]">
              Scores, wins, losses, and win rates for all {total} players in RPS ARENA.
            </p>
          </div>

          <Link
            href="/"
            onClick={() => soundEngine.playClick()}
            className="inline-flex shrink-0 items-center justify-center self-start rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-blue-700 sm:self-auto"
          >
            Play vs AI
          </Link>
        </div>

        {/* Search Input */}
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-600" />
          <input
            type="search"
            autoComplete="off"
            suppressHydrationWarning
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search player name..."
            aria-label="Search player name"
            className="w-full rounded-xl border-2 border-white bg-white/95 py-2.5 pr-3 pl-10 text-sm font-semibold text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Full Spacious Players Table */}
        <div className="overflow-x-auto rounded-3xl border-[3px] border-white bg-white/95 shadow-[0_14px_34px_rgba(12,74,110,0.22)] backdrop-blur-md">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-sky-100 bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 text-xs font-extrabold tracking-wide text-sky-900 uppercase">
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Player</th>
                <th className="px-5 py-3.5 text-right">Matches</th>
                <th className="px-5 py-3.5 text-right">Wins</th>
                <th className="px-5 py-3.5 text-right">Losses</th>
                <th className="px-5 py-3.5 text-right">Draws</th>
                <th className="px-5 py-3.5 text-right">Win Rate</th>
                <th className="px-5 py-3.5 text-right">Best Streak</th>
                <th className="px-5 py-3.5 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100/70">
              {loading ? (
                Array.from({ length: 10 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="px-5 py-3.5">
                      <div className="h-4 w-7 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="h-4 w-32 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-8 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-8 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-8 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-8 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-12 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-8 rounded bg-sky-100" />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="ml-auto h-4 w-14 rounded bg-sky-100" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-500">
                    <Trophy className="mx-auto mb-2 h-6 w-6 text-amber-400" />
                    No players found matching your search.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const rankBadgeClass =
                    row.rankPosition === 1
                      ? 'border-amber-300 bg-amber-100 text-amber-800'
                      : row.rankPosition === 2
                      ? 'border-sky-300 bg-sky-100 text-sky-800'
                      : row.rankPosition === 3
                      ? 'border-orange-300 bg-orange-100 text-orange-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600';

                  return (
                    <tr key={row.userId} className="transition-colors hover:bg-sky-50/70">
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono-tabular text-xs font-extrabold ${rankBadgeClass}`}
                        >
                          #{row.rankPosition}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">{row.username}</td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-medium text-slate-600">
                        {row.totalMatches}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-bold text-emerald-600">
                        {row.wins}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-bold text-rose-600">
                        {row.losses}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular text-slate-500">
                        {row.draws}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-slate-700">
                        {row.winRate.toFixed(1)}%
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-amber-600">
                        {row.bestStreak}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-black text-blue-700">
                        {row.rating}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between pr-16 text-xs sm:pr-20">
          <span className="rounded-full bg-white/95 px-3.5 py-1.5 font-mono-tabular font-bold text-slate-700 shadow-sm">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                soundEngine.playClick();
                setPage((p) => Math.max(1, p - 1));
              }}
              className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-white/95 px-3.5 py-2 font-bold text-slate-800 shadow-sm transition-colors hover:bg-sky-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                soundEngine.playClick();
                setPage((p) => Math.min(totalPages, p + 1));
              }}
              className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-white/95 px-3.5 py-2 font-bold text-slate-800 shadow-sm transition-colors hover:bg-sky-50 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
