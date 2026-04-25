import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get('limit') || 50), 100);
  const game = url.searchParams.get('game');
  const db = getDb();
  const where = game ? 'WHERE s.game = ?' : '';
  const params: unknown[] = game ? [game] : [];
  const rows = db.prepare(
    `SELECT u.id AS user_id, u.username, COALESCE(SUM(s.points), 0) AS total_points,
            COUNT(s.id) AS games_played, MAX(s.played_at) AS last_played
       FROM eq_users u
  LEFT JOIN eq_scores s ON s.user_id = u.id
       ${where}
   GROUP BY u.id, u.username
     HAVING games_played > 0
   ORDER BY total_points DESC, last_played DESC
      LIMIT ?`
  ).all(...params, limit);
  return NextResponse.json({ rows });
}
