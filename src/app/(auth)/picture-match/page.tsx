'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, FeedbackBanner, SpeakButton, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

type Word = { id: number; english: string; hebrew: string; category: string; image: string | null };
type Round = { target: Word; choices: Word[] };

const GAME_KEY = 'picture_match';
const ROUNDS = 10;

const LEVEL_CATEGORIES: Record<Level, string[]> = {
  easy:   ['clothes'],
  medium: ['clothes', 'rooms'],
  hard:   ['clothes', 'rooms', 'long_vowels', 'adjectives', 'verbs', 'numbers'],
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildRounds(words: Word[], level: Level): Round[] {
  const cats = new Set(LEVEL_CATEGORIES[level]);
  const pool = words.filter((w) => w.image && w.image.trim() && cats.has(w.category));
  if (pool.length < 4) return [];
  const byCategory: Record<string, Word[]> = {};
  for (const w of pool) (byCategory[w.category] = byCategory[w.category] || []).push(w);

  const targets = shuffle(pool).slice(0, ROUNDS);
  return targets.map((target) => {
    const same = (byCategory[target.category] || []).filter((w) => w.id !== target.id);
    const distractors = shuffle(same).slice(0, 3);
    while (distractors.length < 3) {
      const r = pool[Math.floor(Math.random() * pool.length)];
      if (r.id !== target.id && !distractors.find((x) => x.id === r.id)) distractors.push(r);
    }
    return { target, choices: shuffle([target, ...distractors]) };
  });
}

export default function PictureMatchGame() {
  const [allWords, setAllWords] = useState<Word[] | null>(null);
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<Round[]>([]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ verdict: 'perfect' | 'wrong'; hint?: string; points?: number } | null>(null);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const roundStarted = useRef(Date.now());

  useEffect(() => {
    fetch('/api/words')
      .then((r) => r.json())
      .then((data: { rows: Word[] }) => setAllWords(data.rows || []))
      .catch(() => setAllWords([]));
  }, []);

  useEffect(() => {
    if (!allWords) return;
    setDeck(buildRounds(allWords, level));
    setRound(0); setScore(0); setCorrectCount(0); setPicked(null);
    setFeedback(null); setDone(false);
    startedAt.current = Date.now();
    roundStarted.current = Date.now();
  }, [allWords, level]);

  if (allWords === null) return <div className="text-center py-10">טוען...</div>;

  function pick(w: Word) {
    if (picked != null) return;
    const r = deck[round];
    setPicked(w.id);
    const elapsed = (Date.now() - roundStarted.current) / 1000;
    if (w.id === r.target.id) {
      const speed = elapsed < 3 ? 4 : elapsed < 6 ? 2 : 0;
      const gained = 8 + speed;
      setScore((s) => s + gained);
      setCorrectCount((c) => c + 1);
      setFeedback({ verdict: 'perfect', points: gained });
    } else {
      setFeedback({ verdict: 'wrong', hint: `המילה הנכונה: ${r.target.english}` });
    }
  }

  function next() {
    if (round + 1 >= ROUNDS) {
      const duration = Math.floor((Date.now() - startedAt.current) / 1000);
      fetch('/api/score', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ game: GAME_KEY, points: score, rounds: ROUNDS, correct: correctCount, durationS: duration }),
      });
      setDone(true);
    } else {
      setRound((x) => x + 1);
      setPicked(null); setFeedback(null);
      roundStarted.current = Date.now();
    }
  }

  function replay() {
    setDeck(buildRounds(allWords!, level));
    setRound(0); setScore(0); setCorrectCount(0); setPicked(null);
    setFeedback(null); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }

  return (
    <div>
      <GameHeader title="🖼️ התאם תמונה" />
      <LevelTabs level={level} onChange={setLevel} />

      {deck.length === 0 ? (
        <p className="text-center py-8">אין מספיק מילים עם תמונות ברמה הזו.</p>
      ) : done ? (
        <GameSummary score={score} correct={correctCount} total={ROUNDS} onReplay={replay} />
      ) : (
        <>
          <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correctCount} />
          <p className="text-center text-mute text-sm mt-2">איזו מילה מתאימה לתמונה?</p>
          <div className="text-center my-4 text-7xl">{deck[round].target.image}</div>
          <SpeakButton text={deck[round].target.english} />

          <div className="grid grid-cols-2 gap-3 mt-4">
            {deck[round].choices.map((opt) => {
              const isPicked = picked === opt.id;
              const isCorrect = opt.id === deck[round].target.id;
              let cls = 'bg-surface border-border';
              if (picked != null) {
                if (isCorrect) cls = 'bg-primary-light border-primary text-primary-dark';
                else if (isPicked) cls = 'bg-red-100 border-danger text-red-800';
                else cls = 'bg-surface border-border opacity-60';
              }
              return (
                <button key={opt.id} type="button" disabled={picked != null} onClick={() => pick(opt)}
                  className={`btn-press border-2 rounded-2xl px-3 py-4 min-h-16 font-extrabold text-lg transition ${cls}`}
                  dir="ltr">
                  {opt.english}
                </button>
              );
            })}
          </div>

          {feedback && (
            <ActionBar>
              <FeedbackBanner {...feedback} />
              <button onClick={next} className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14">
                המשך ➡️
              </button>
            </ActionBar>
          )}
        </>
      )}
    </div>
  );
}
