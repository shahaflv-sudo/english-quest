'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, FeedbackBanner, HintBox, SpeakButton, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

type Word = { id: number; english: string; hebrew: string; image: string | null; category: string };
type Verdict = 'perfect' | 'almost' | 'wrong';

const GAME_KEY = 'boss_battle';
const BOSS_MAX_HP = 100;

const LEVEL_CONFIG: Record<Level, { rounds: number; maxHints: number; categories: string[] }> = {
  easy:   { rounds: 10, maxHints: 5, categories: ['clothes', 'rooms', 'numbers'] },
  medium: { rounds: 15, maxHints: 3, categories: ['clothes', 'rooms', 'numbers', 'adjectives', 'verbs'] },
  hard:   { rounds: 20, maxHints: 1, categories: ['clothes', 'rooms', 'numbers', 'adjectives', 'verbs', 'long_vowels'] },
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hintPattern(english: string): string {
  const en = english.toUpperCase();
  const n = en.length;
  if (n <= 2) return en[0] + ' _';
  if (n === 3) return `${en[0]} _ ${en[2]}`;
  const first = Math.ceil(n / 2);
  const middle = n - first - 1;
  return [...en.slice(0, first), ...Array(middle).fill('_'), en[n - 1]].join(' ');
}

export default function BossBattleGame() {
  const [allWords, setAllWords] = useState<Word[] | null>(null);
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [bossHp, setBossHp] = useState(BOSS_MAX_HP);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintActive, setHintActive] = useState(false);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ verdict: Verdict; hint?: string; points?: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const cfg = LEVEL_CONFIG[level];

  useEffect(() => {
    fetch('/api/words')
      .then((r) => r.json())
      .then((data: { rows: Word[] }) => setAllWords(data.rows || []))
      .catch(() => setAllWords([]));
  }, []);

  useEffect(() => {
    if (!allWords) return;
    const cats = new Set(LEVEL_CONFIG[level].categories);
    const filtered = allWords.filter((w) => cats.has(w.category));
    if (filtered.length === 0) { setDeck([]); return; }
    const stretched: Word[] = [];
    const shuffled = shuffle(filtered);
    while (stretched.length < LEVEL_CONFIG[level].rounds) stretched.push(...shuffled);
    setDeck(stretched.slice(0, LEVEL_CONFIG[level].rounds));
    setRound(0); setScore(0); setCorrect(0); setBossHp(BOSS_MAX_HP);
    setHintsUsed(0); setHintActive(false);
    setTyped(''); setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now();
  }, [allWords, level]);

  useEffect(() => { if (!locked && !done) inputRef.current?.focus(); }, [round, locked, done]);

  if (allWords === null) return <div className="text-center py-10">טוען...</div>;

  const word = deck[round];
  const hintsLeft = cfg.maxHints - hintsUsed;
  const hpPct = Math.max(0, (bossHp / BOSS_MAX_HP) * 100);

  async function submit() {
    if (!typed.trim() || pending || locked || !word) return;
    setPending(true);
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ expected: word.english, typed, hebrew: word.hebrew }),
      });
      const result = await r.json();
      const verdict: Verdict = result.verdict || 'wrong';
      const usedHint = hintActive;

      if (verdict === 'perfect') {
        const gained = usedHint ? 10 : 20;
        const damage = Math.ceil(BOSS_MAX_HP / cfg.rounds);
        setScore((s) => s + gained);
        setCorrect((c) => c + 1);
        setBossHp((hp) => Math.max(0, hp - damage));
        setFeedback({ verdict: 'perfect', points: gained });
      } else {
        setFeedback({ verdict: 'wrong', hint: `המילה הנכונה: ${word.english}` });
      }
      setLocked(true);
    } finally { setPending(false); }
  }

  function next() {
    if (round + 1 >= cfg.rounds) {
      const duration = Math.floor((Date.now() - startedAt.current) / 1000);
      fetch('/api/score', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ game: GAME_KEY, points: score, rounds: cfg.rounds, correct, durationS: duration }),
      });
      setDone(true);
    } else {
      setRound((r) => r + 1);
      setTyped(''); setFeedback(null); setLocked(false); setHintActive(false);
    }
  }

  function replay() {
    const cats = new Set(cfg.categories);
    const filtered = allWords!.filter((w) => cats.has(w.category));
    setDeck(shuffle(filtered).slice(0, cfg.rounds));
    setRound(0); setScore(0); setCorrect(0); setBossHp(BOSS_MAX_HP);
    setHintsUsed(0); setHintActive(false);
    setTyped(''); setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now();
  }

  return (
    <div>
      <GameHeader title="👹 קרב מנהיג" />
      <LevelTabs level={level} onChange={setLevel} />

      {deck.length === 0 ? (
        <p className="text-center py-8">אין מספיק מילים ברמה הזו.</p>
      ) : done ? (
        <div>
          <div className="text-center my-6">
            <div className="text-7xl mb-3">{bossHp <= 0 ? '🏆' : '💀'}</div>
            <h2 className="text-2xl font-extrabold">{bossHp <= 0 ? 'ניצחת את המנהיג!' : 'המנהיג שרד...'}</h2>
          </div>
          <GameSummary score={score} correct={correct} total={cfg.rounds} hints={hintsUsed} onReplay={replay} />
        </div>
      ) : (
        <>
          {/* Boss HP */}
          <div className="bg-surface border-2 border-border rounded-2xl p-3 mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl">👹</span>
              <span className="font-extrabold text-sm">{bossHp}/{BOSS_MAX_HP} HP</span>
            </div>
            <div className="h-3 bg-border rounded-full overflow-hidden">
              <div className="h-full bg-danger transition-all duration-500" style={{ width: `${hpPct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="text-center bg-secondary/10 text-secondary-dark px-2 py-1.5 rounded-full font-extrabold text-sm">סבב {round + 1}/{cfg.rounds}</div>
            <div className="text-center bg-primary-light text-primary-dark px-2 py-1.5 rounded-full font-extrabold text-sm">⭐ {score}</div>
            <div className="text-center bg-accent/20 px-2 py-1.5 rounded-full font-extrabold text-sm" style={{ color: '#946000' }}>
              💡 {hintsLeft} נשארו
            </div>
          </div>

          {word.image && <div className="text-center text-7xl my-2">{word.image}</div>}
          <div className="text-center my-3">
            <span className="bg-mute/10 text-mute text-xs font-bold px-2 py-1 rounded-full">{word.category}</span>
          </div>
          <div className="text-center text-3xl font-extrabold my-3">{word.hebrew}</div>
          <SpeakButton text={word.english} />

          {hintActive && <HintBox><span dir="ltr" style={{ letterSpacing: '0.4rem', fontSize: '1.4rem' }}>{hintPattern(word.english)}</span></HintBox>}

          {locked ? (
            <ActionBar>
              {feedback && <FeedbackBanner {...feedback} />}
              <button onClick={next} className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14">
                המשך ➡️
              </button>
            </ActionBar>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-3">
              <input ref={inputRef} data-eng="true" type="text" inputMode="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="type here…"
                className="w-full text-2xl font-bold rounded-2xl border-2 border-border bg-surface px-4 py-4 min-h-16 focus:outline-none focus:border-secondary" />
              <div className="grid grid-cols-3 gap-2">
                <button type="submit" disabled={pending || !typed.trim()}
                  className="btn-press col-span-2 bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14 disabled:opacity-50">
                  {pending ? '...' : '⚔️ תקוף!'}
                </button>
                <button type="button" disabled={hintActive || hintsLeft <= 0}
                  onClick={() => { setHintActive(true); setHintsUsed((h) => h + 1); }}
                  className="btn-press bg-accent text-[#5a4400] font-extrabold rounded-2xl border-b-4 border-[#b88800] min-h-14 disabled:opacity-40">
                  💡 רמז
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
