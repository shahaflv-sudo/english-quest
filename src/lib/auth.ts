import 'server-only';
import { cookies } from 'next/headers';

export type User = { id: number; username: string };

const COOKIE_NAME = 'eq_user';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function getUser(): Promise<User | null> {
  const c = await cookies();
  const raw = c.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw));
  } catch {
    return null;
  }
}

export async function setUserCookie(user: User): Promise<void> {
  const c = await cookies();
  c.set(COOKIE_NAME, encodeURIComponent(JSON.stringify(user)), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: MAX_AGE,
    path: '/',
  });
}

export async function clearUserCookie(): Promise<void> {
  const c = await cookies();
  c.delete(COOKIE_NAME);
}
