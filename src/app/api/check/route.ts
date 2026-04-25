import { NextResponse } from 'next/server';
import { checkAnswer } from '@/lib/gemini';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const expected = String(body.expected || '');
  const typed = String(body.typed || '');
  const hebrew = String(body.hebrew || '');
  if (!expected) return NextResponse.json({ error: 'expected required' }, { status: 400 });
  const result = await checkAnswer(expected, typed, hebrew);
  return NextResponse.json(result);
}
