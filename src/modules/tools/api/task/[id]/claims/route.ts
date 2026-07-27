import { NextResponse } from 'next/server';
import { getTaskClaims } from '@/modules/tools/server/task';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const claims = getTaskClaims(id);
  return NextResponse.json({ claims });
}