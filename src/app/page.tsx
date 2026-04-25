'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = username.trim();
    if (!name) {
      setError('צריך להקליד כינוי');
      return;
    }
    startTransition(async () => {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: name }),
      });
      if (!r.ok) {
        setError('שגיאה — נסה שוב');
        return;
      }
      const user = await r.json();
      try { localStorage.setItem('eq_user', JSON.stringify(user)); } catch {}
      router.push('/dashboard');
    });
  }

  return (
    <main className="min-h-dvh flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🎮</div>
          <h1 className="text-3xl font-extrabold mb-2">English Quest</h1>
          <p className="text-mute text-base">בחר כינוי כדי להתחיל לשחק</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <input
            type="text"
            inputMode="text"
            autoFocus
            maxLength={20}
            value={username}
            onChange={(e) => { setUsername(e.target.value); setError(''); }}
            placeholder="לדוגמה: עומר, נועה, גיל..."
            className="w-full text-center text-lg font-bold rounded-2xl border-2 border-border bg-surface px-4 py-4 min-h-14 focus:outline-none focus:border-secondary"
          />
          {error && <p className="text-danger text-center font-bold">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14 disabled:opacity-60"
          >
            {pending ? '...' : '🎮 בוא נשחק!'}
          </button>
        </form>
      </div>
    </main>
  );
}
