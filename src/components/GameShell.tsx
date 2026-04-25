'use client';
import { useRouter } from 'next/navigation';

export type Level = 'easy' | 'medium' | 'hard';

export function LevelTabs({ level, onChange }: { level: Level; onChange: (l: Level) => void }) {
  const opts: { key: Level; label: string; emoji: string }[] = [
    { key: 'easy',   label: 'קל',     emoji: '🟢' },
    { key: 'medium', label: 'בינוני', emoji: '🟡' },
    { key: 'hard',   label: 'קשה',    emoji: '🔴' },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 mb-3">
      {opts.map((o) => (
        <button key={o.key} type="button" onClick={() => onChange(o.key)}
          className={`btn-press min-h-10 text-sm font-bold rounded-xl border-2 transition ${
            level === o.key
              ? 'bg-primary-light border-primary text-primary-dark'
              : 'bg-surface border-border text-mute'
          }`}>
          {o.emoji} {o.label}
        </button>
      ))}
    </div>
  );
}

export function BackButton() {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push('/dashboard')}
      className="btn-press bg-surface border-2 border-border rounded-xl px-3 py-2 font-bold text-sm min-h-10"
    >
      ⬅️ חזרה
    </button>
  );
}

export function GameHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between mb-3 pt-2">
      <h2 className="text-xl font-extrabold m-0">{title}</h2>
      <BackButton />
    </div>
  );
}

export function StatsRow({ round, total, score, correct, hints }: { round: number; total: number; score: number; correct: number; hints?: number }) {
  return (
    <div className="grid grid-cols-3 gap-2 mb-4">
      <div className="text-center bg-secondary/10 text-secondary-dark px-2 py-1.5 rounded-full font-extrabold text-sm">סבב {round}/{total}</div>
      <div className="text-center bg-primary-light text-primary-dark px-2 py-1.5 rounded-full font-extrabold text-sm">⭐ {score}</div>
      <div className="text-center bg-accent/20 text-accent/100 px-2 py-1.5 rounded-full font-extrabold text-sm" style={{ color: '#946000' }}>
        {hints != null ? `💡 ${hints}` : `✅ ${correct}`}
      </div>
    </div>
  );
}

export function HebrewPrompt({ text, image }: { text: string; image?: string | null }) {
  return (
    <div className="text-center my-4">
      {image && <div className="text-7xl leading-none mb-2">{image}</div>}
      <div className="text-3xl font-extrabold">{text}</div>
    </div>
  );
}

export function FeedbackBanner({ verdict, hint, points }: { verdict: 'perfect' | 'almost' | 'wrong'; hint?: string; points?: number }) {
  const cls = verdict === 'perfect'
    ? 'bg-primary-light text-primary-dark border-primary'
    : verdict === 'almost'
      ? 'bg-accent/20 border-accent text-[#946000]'
      : 'bg-red-100 border-danger text-red-800';
  const icon = verdict === 'perfect' ? '🎉' : verdict === 'almost' ? '🟡' : '❌';
  const headline = verdict === 'perfect' ? 'מעולה!' : verdict === 'almost' ? 'כמעט!' : 'טעות';
  return (
    <div className={`pop-in border-2 rounded-2xl p-4 my-3 text-center font-bold ${cls}`}>
      <div className="text-2xl">{icon} {headline}</div>
      {points != null && points > 0 && <div className="text-base mt-1">+{points} נקודות</div>}
      {hint && <div className="text-base mt-2 font-medium">{hint}</div>}
    </div>
  );
}

export function HintBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-accent/20 border-2 border-accent text-[#946000] rounded-2xl px-4 py-3 my-3 text-center font-bold">
      💡 רמז: {children}
    </div>
  );
}

export function SpeakButton({ text, label = '🔊 שמע מילה' }: { text: string; label?: string }) {
  function speak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.85;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {}
  }
  return (
    <div className="text-center my-2">
      <button onClick={speak}
        className="btn-press bg-secondary text-white border-b-4 border-secondary-dark font-extrabold rounded-2xl px-5 py-2.5 min-h-12">
        {label}
      </button>
    </div>
  );
}

export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 bg-bg/95 backdrop-blur border-t-2 border-border px-3 py-3"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-2xl mx-auto space-y-2">{children}</div>
    </div>
  );
}

export function GameSummary({ score, correct, total, hints, onReplay }: { score: number; correct: number; total: number; hints?: number; onReplay: () => void }) {
  const router = useRouter();
  return (
    <div>
      <h2 className="text-2xl font-extrabold text-center mb-4">🎉 סיימת!</h2>
      <div className="text-center text-lg my-4 flex flex-wrap gap-2 justify-center">
        <span className="bg-primary-light text-primary-dark px-3 py-1 rounded-full font-extrabold">⭐ {score} נקודות</span>
        <span className="bg-accent/20 px-3 py-1 rounded-full font-extrabold" style={{ color: '#946000' }}>✅ {correct}/{total}</span>
        {hints != null && hints > 0 && (
          <span className="bg-secondary/10 text-secondary-dark px-3 py-1 rounded-full font-extrabold">💡 {hints} רמזים</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 mt-6">
        <button onClick={onReplay}
          className="btn-press bg-primary text-white border-b-4 border-primary-dark font-extrabold rounded-2xl py-3.5 min-h-14">
          🔄 שחק שוב
        </button>
        <button onClick={() => router.push('/dashboard')}
          className="btn-press bg-surface text-text border-2 border-border border-b-4 font-extrabold rounded-2xl py-3.5 min-h-14">
          🏠 לדשבורד
        </button>
      </div>
    </div>
  );
}
