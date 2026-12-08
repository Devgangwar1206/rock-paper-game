import { NextRequest } from 'next/server';
import { forwardToBackend } from '@/lib/server/backendProxy';

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  return forwardToBackend(`/api/leaderboard?${searchParams.toString()}`, {
    method: 'GET',
  });
}
