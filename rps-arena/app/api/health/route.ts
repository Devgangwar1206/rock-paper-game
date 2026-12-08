import { forwardToBackend } from '@/lib/server/backendProxy';

export const maxDuration = 60;

export async function GET() {
  return forwardToBackend('/api/health', { method: 'GET' });
}
