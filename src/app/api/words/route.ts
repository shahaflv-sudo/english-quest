import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';

const PARENT_PASSWORD = process.env.PARENT_PASSWORD || '';

function isAdmin(req: Request): boolean {
  if (!PARENT_PASSWORD) return false;
  return req.headers.get('x-parent-password') === PARENT_PASSWORD;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get('category');
  const all = url.searchParams.get('all') === '1';
  const testId = url.searchParams.get('testId') || 'test_2026_05';
  const db = getDb();

  let sql = 'SELECT id, english, hebrew, category, image, active FROM eq_words WHERE test_id = ?';
  const params: unknown[] = [testId];
  if (!all) {
    sql += ' AND active = 1';
  }
  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  sql += ' ORDER BY category, english';
  const rows = db.prepare(sql).all(...params);
  return NextResponse.json({ rows });
}

// Admin endpoints (gated by PARENT_PASSWORD header)
export async function POST(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const english = String(body.english || '').trim();
  const hebrew = String(body.hebrew || '').trim();
  const category = String(body.category || 'other').trim();
  const image = body.image ? String(body.image).trim() : null;
  const testId = String(body.testId || 'test_2026_05');
  if (!english || !hebrew) return NextResponse.json({ error: 'english and hebrew required' }, { status: 400 });
  const db = getDb();
  db.prepare(
    'INSERT OR IGNORE INTO eq_words (english, hebrew, category, image, test_id) VALUES (?, ?, ?, ?, ?)'
  ).run(english, hebrew, category, image, testId);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  const english = String(body.english || '').trim();
  const hebrew = String(body.hebrew || '').trim();
  const category = String(body.category || 'other').trim();
  const image = body.image ? String(body.image).trim() : null;
  const active = body.active ? 1 : 0;
  const db = getDb();
  db.prepare(
    'UPDATE eq_words SET english=?, hebrew=?, category=?, image=?, active=? WHERE id=?'
  ).run(english, hebrew, category, image, active, id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const url = new URL(req.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  getDb().prepare('DELETE FROM eq_words WHERE id = ?').run(id);
  return NextResponse.json({ ok: true });
}
