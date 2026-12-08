import { NextResponse } from 'next/server';

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:8089'
).replace(/\/+$/, '');

const UPSTREAM_TIMEOUT_MS = 55_000;

/**
 * Forwards an API request to the Spring Boot backend with a bounded timeout
 * and safe JSON parsing so cold-starting hosts return a structured error.
 */
export async function forwardToBackend(path: string, init: RequestInit): Promise<NextResponse> {
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const rawText = await res.text();
    try {
      const data = JSON.parse(rawText);
      return NextResponse.json(data, { status: res.status });
    } catch {
      return NextResponse.json(
        {
          error:
            res.status >= 500
              ? 'Server is waking up, please wait a few seconds and try again.'
              : 'Unexpected response from backend.',
        },
        { status: res.status >= 400 ? res.status : 502 }
      );
    }
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return NextResponse.json(
      {
        error: isTimeout
          ? 'Backend took too long to wake up. Please try again in a few seconds.'
          : 'Spring Boot backend is unreachable. Start backend or check BACKEND_URL.',
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
