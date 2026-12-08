import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:8089'
).replace(/\/+$/, '');

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const res = await fetch(`${BACKEND_URL}/api/leaderboard?${searchParams.toString()}`, {
      method: 'GET',
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: 'Spring Boot backend is unreachable. Start backend or check BACKEND_URL.' },
      { status: 502 }
    );
  }
}
