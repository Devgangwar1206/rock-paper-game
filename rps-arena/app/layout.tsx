import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from '@/context/AppContext';
import Navbar from '@/components/Navbar';
import FloatingMusicPlayer from '@/components/FloatingMusicPlayer';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'RPS ARENA — Play Rock Paper Scissors vs AI',
  description:
    'Simple, clean Rock Paper Scissors game against adaptive AI with a live global player leaderboard.',
  openGraph: {
    title: 'RPS ARENA — Play Rock Paper Scissors vs AI',
    description:
      'Compete against Computer AI and track every player score on the live leaderboard.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RPS ARENA — Play Rock Paper Scissors vs AI',
    description:
      'Compete against Computer AI and track every player score on the live leaderboard.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${outfit.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body
        id="top"
        suppressHydrationWarning
        className="flex min-h-dvh flex-col bg-[#38BDF8] text-[#0F172A] antialiased"
      >
        <AppProvider>
          <Navbar />
          <main className="relative flex-1">{children}</main>
          <FloatingMusicPlayer />
          <Toaster
            position="top-right"
            containerStyle={{ top: 76 }}
            toastOptions={{
              style: {
                background: '#FFFFFF',
                color: '#0F172A',
                border: '1px solid #E2E8F0',
                fontSize: '14px',
              },
            }}
          />
        </AppProvider>
      </body>
    </html>
  );
}
