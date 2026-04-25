'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, HebrewPrompt, FeedbackBanner, HintBox, SpeakButton, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

type Word = { id: number; english: string; hebrew: string; image: string | null; category: string };
type Verdict = 'perfect' | 'almost' | 'wrong';
type Review = { hebrew: string; english: string; typed: string; verdict: Verdict; points: number; hint: boolean };

const GAME_KEY = 'inventory';
const ROUNDS = 10;

const LEVEL_CATEGORIES: Record<Level, string[]> = {
  easy:   ['clothes'],
  medium: ['clothes', 'rooms', 'numbers'],
  hard:   ['clothes', 'rooms', 'numbers', 'adjectives', 'verbs', 'long_vowels'],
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

export default function InventoryGame() {
  const [allWords, setAllWords] = useState<Word[] | null>(null);
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintActive, setHintActive] = useState(false);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ verdict: Verdict; hint?: string; points?: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const [pending, setPending] = useState(false);
  const [review, setReview] = useState<Review[]>([]);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const roundStarted = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/words')
      .then((r) => r.json())
      .then((data: { rows: Word[] }) => setAllWords(data.rows || []))
      .catch(() => setAllWords([]));
  }, []);

  // (Re)build deck when allWords loads or level changes
  useEffect(() => {
    if (!allWords) return;
    const cats = new Set(LEVEL_CATEGORIES[level]);
    const filtered = allWords.filter((w) => cats.has(w.category));
    if (filtered.length === 0) { setDeck([]); return; }
    const shuffled = shuffle(filtered);
    const stretched: Word[] = [];
    while (stretched.length < ROUNDS) stretched.push(...shuffled);
    setDeck(stretched.slice(0, ROUNDS));
    // Reset round state
    setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintActive(false);
    setTyped(''); setFeedback(null); setLocked(false); setReview([]); setDone(false);
    startedAt.current = Date.now();
    roundStarted.current = Date.now();
  }, [allWords, level]);

  useEffect(() => { if (!locked && !done) inputRef.current?.focus(); }, [round, locked, done]);

  if (allWords === null) return <div className="text-center py-10">טוען...</div>;

  const word = deck[round];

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
      const elapsed = (Date.now() - roundStarted.current) / 1000;
      const usedHint = hintActive;

      if (verdict === 'perfect') {
        const speed = elapsed < 3 ? 5 : elapsed < 6 ? 3 : elapsed < 10 ? 1 : 0;
        let gained = 10 + speed;
        if (usedHint) gained = Math.max(1, Math.floor(gained / 2));
        setScore((s) => s + gained);
        setCorrect((c) => c + 1);
        setReview((r) => [...r, { hebrew: word.hebrew, english: word.english, typed, verdict, points: gained, hint: usedHint }]);
        setFeedback({ verdict: 'perfect', points: gained });
      } else {
        setReview((r) => [...r, { hebrew: word.hebrew, english: word.english, typed, verdict, points: 0, hint: usedHint }]);
        setFeedback({ verdict: 'wrong', hint: `המילה הנכונה: ${word.english}` });
      }
      setLocked(true);
    } finally {
      setPending(false);
    }
  }

  function next() {
    if (round + 1 >= ROUNDS) {
      const duration = Math.floor((Date.now() - startedAt.current) / 1000);
      fetch('/api/score', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ game: GAME_KEY, points: score, rounds: ROUNDS, correct, durationS: duration }),
      });
      setDone(true);
    } else {
      setRound((r) => r + 1);
      setTyped(''); setFeedback(null); setLocked(false); setHintActive(false);
      roundStarted.current = Date.now();
    }
  }

  function replay() {
    // re-trigger the level effect by toggling state (set to same level forces reset via dependency)
    const cats = new Set(LEVEL_CATEGORIES[level]);
    const filtered = allWords!.filter((w) => cats.has(w.category));
    setDeck(shuffle(filtered).slice(0, ROUNDS));
    setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintActive(false);
    setTyped(''); setFeedback(null); setLocked(false); setReview([]); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }

  return (
    <div>
      <GameHeader title="💎 המלאי" />
      <LevelTabs level={level} onChange={setLevel} />

      {deck.length === 0 ? (
        <p className="text-center py-8">אין מספיק מילים ברמה הזו.</p>
      ) : done ? (
        <GameSummary score={score} correct={correct} total={ROUNDS} hints={hintsUsed} onReplay={replay} />
      ) : (
        <>
          <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correct} />
          <HebrewPrompt text={word.hebrew} image={word.image} />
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
                  {pending ? '...' : '✅ שלח'}
                </button>
                <button type="button" disabled={hintActive}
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
