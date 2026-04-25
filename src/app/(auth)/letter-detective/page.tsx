'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, HebrewPrompt, FeedbackBanner, SpeakButton, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

type Word = { id: number; english: string; hebrew: string; image: string | null };
type Puzzle = { word: Word; display: string; missing: string };

const GAME_KEY = 'letter_detective';
const ROUNDS = 10;

// Word-length ranges per level (long-vowel words: 3-9 chars)
const LEVEL_LEN: Record<Level, [number, number]> = {
  easy:   [3, 4],
  medium: [5, 6],
  hard:   [7, 99],
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makePuzzle(en: string): { display: string; missing: string } {
  const chars = en.toLowerCase().split('');
  const vowelIdxs = chars.map((c, i) => 'aeiou'.includes(c) ? i : -1).filter((i) => i >= 0);
  const idx = vowelIdxs.length ? vowelIdxs[Math.floor(Math.random() * vowelIdxs.length)] : Math.floor(Math.random() * chars.length);
  const missing = chars[idx];
  const display = chars.map((c, i) => i === idx ? '_' : c).join('');
  return { display, missing };
}

export default function LetterDetectiveGame() {
  const [allWords, setAllWords] = useState<Word[] | null>(null);
  const [level, setLevel] = useState<Level>('easy');
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ verdict: 'perfect' | 'wrong'; hint?: string; points?: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const roundStarted = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/words?category=long_vowels')
      .then((r) => r.json())
      .then((data: { rows: Word[] }) => setAllWords(data.rows || []))
      .catch(() => setAllWords([]));
  }, []);

  useEffect(() => {
    if (!allWords) return;
    const [lo, hi] = LEVEL_LEN[level];
    const filtered = allWords.filter((w) => w.english.length >= lo && w.english.length <= hi);
    if (filtered.length === 0) { setPuzzles([]); return; }
    const stretched: Word[] = [];
    const shuffled = shuffle(filtered);
    while (stretched.length < ROUNDS) stretched.push(...shuffled);
    setPuzzles(stretched.slice(0, ROUNDS).map((w) => ({ word: w, ...makePuzzle(w.english) })));
    setRound(0); setScore(0); setCorrect(0); setTyped('');
    setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }, [allWords, level]);

  useEffect(() => { if (!locked && !done) inputRef.current?.focus(); }, [round, locked, done]);

  if (allWords === null) return <div className="text-center py-10">טוען...</div>;

  function submit() {
    const p = puzzles[round];
    if (!typed.trim() || locked || !p) return;
    const elapsed = (Date.now() - roundStarted.current) / 1000;
    if (typed.trim().toLowerCase() === p.missing.toLowerCase()) {
      const speed = elapsed < 3 ? 4 : elapsed < 6 ? 2 : 0;
      const gained = 8 + speed;
      setScore((s) => s + gained);
      setCorrect((c) => c + 1);
      setFeedback({ verdict: 'perfect', points: gained });
    } else {
      setFeedback({ verdict: 'wrong', hint: `המילה הנכונה: ${p.word.english}` });
    }
    setLocked(true);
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
      setTyped(''); setFeedback(null); setLocked(false);
      roundStarted.current = Date.now();
    }
  }

  function replay() {
    const [lo, hi] = LEVEL_LEN[level];
    const filtered = allWords!.filter((w) => w.english.length >= lo && w.english.length <= hi);
    const stretched: Word[] = [];
    const shuffled = shuffle(filtered);
    while (stretched.length < ROUNDS) stretched.push(...shuffled);
    setPuzzles(stretched.slice(0, ROUNDS).map((w) => ({ word: w, ...makePuzzle(w.english) })));
    setRound(0); setScore(0); setCorrect(0); setTyped('');
    setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }

  return (
    <div>
      <GameHeader title="🔍 בלש האותיות" />
      <LevelTabs level={level} onChange={setLevel} />

      {puzzles.length === 0 ? (
        <p className="text-center py-8">אין מילים באורך המתאים לרמה הזו.</p>
      ) : done ? (
        <GameSummary score={score} correct={correct} total={ROUNDS} onReplay={replay} />
      ) : (
        <>
          <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correct} />
          <HebrewPrompt text={puzzles[round].word.hebrew} image={puzzles[round].word.image} />
          <div className="text-center my-4">
            <span dir="ltr" className="font-extrabold text-5xl tracking-[0.4rem]">{puzzles[round].display}</span>
          </div>
          <SpeakButton text={puzzles[round].word.english} />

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
                maxLength={4} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="?"
                className="w-full text-3xl font-bold rounded-2xl border-2 border-border bg-surface px-4 py-4 min-h-16 focus:outline-none focus:border-secondary" />
              <button type="submit" disabled={!typed.trim()}
                className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14 disabled:opacity-50">
                ✅ שלח
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
