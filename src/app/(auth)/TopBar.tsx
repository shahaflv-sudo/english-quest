'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useTransition } from 'react';

export default function TopBar({ username }: { username: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      await fetch('/api/logout', { method: 'POST' });
      try { localStorage.removeItem('eq_user'); } catch {}
      router.push('/');
    });
  }

  // Hide top bar inside game pages so they're full-screen
  const inGame = /\/(inventory|letter-detective|anagram|time-machine|sentence-mason|boss-battle|picture-match)$/.test(pathname);

  if (inGame) {
    return null;
  }

  return (
    <header className="sticky top-0 z-10 bg-bg/95 backdrop-blur border-b border-border">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-3 py-2">
        <Link href="/dashboard" className="text-xl font-extrabold">🎮 English Quest</Link>
        <div className="flex items-center gap-2">
          <span className="text-secondary-dark font-bold">{username}</span>
          <button
            onClick={logout}
            disabled={pending}
            className="btn-press text-xs font-bold rounded-lg border-2 border-border px-2 py-1 bg-surface"
            title="התנתק"
          >
            🚪
          </button>
        </div>
      </div>
    </header>
  );
}
