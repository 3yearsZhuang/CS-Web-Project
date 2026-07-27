import { NextResponse } from 'next/server';
import { getLeaderboard } from '@/modules/tools/server/points';

export const runtime = 'nodejs';

export async function GET() {
  const board = getLeaderboard(20);
  return NextResponse.json({ leaderboard: board });
}