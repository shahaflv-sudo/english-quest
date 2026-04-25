import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { setUserCookie } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const username = String(body.username || '').trim().slice(0, 20);
  if (!username) {
    return NextResponse.json({ error: 'username required' }, { status: 400 });
  }
  const db = getDb();
  db.prepare('INSERT OR IGNORE INTO eq_users (username) VALUES (?)').run(username);
  const row = db.prepare('SELECT id, username FROM eq_users WHERE username = ?').get(username) as { id: number; username: string };
  await setUserCookie(row);
  return NextResponse.json(row);
}
