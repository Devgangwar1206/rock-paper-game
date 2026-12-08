import { NextRequest } from 'next/server';
import { forwardToBackend } from '@/lib/server/backendProxy';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const body = await req.json();
  return forwardToBackend('/api/simple-play', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
