import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getUser } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'not authed' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const game = String(body.game || '').slice(0, 40);
  const points = Number(body.points) || 0;
  const rounds = Number(body.rounds) || 0;
  const correct = Number(body.correct) || 0;
  const durationS = body.durationS != null ? Number(body.durationS) : null;
  if (!game || rounds <= 0) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const db = getDb();
  db.prepare(
    'INSERT INTO eq_scores (user_id, game, points, rounds, correct, duration_s) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(user.id, game, points, rounds, correct, durationS);
  return NextResponse.json({ ok: true });
}
