'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { soundEngine } from '@/lib/audio';

interface AppContextValue {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  volume: number;
  reducedMotion: boolean;
  setSfxEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setVolume: (v: number) => void;
  setReducedMotion: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.85);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    void Promise.resolve().then(() => {
      if (mq.matches) setReducedMotion(true);
    });
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    soundEngine.configure({ sfxEnabled, musicEnabled, volume });
  }, [sfxEnabled, musicEnabled, volume]);

  return (
    <AppContext.Provider
      value={{
        sfxEnabled,
        musicEnabled,
        volume,
        reducedMotion,
        setSfxEnabled,
        setMusicEnabled,
        setVolume,
        setReducedMotion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
