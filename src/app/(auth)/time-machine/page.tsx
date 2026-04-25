'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, FeedbackBanner, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';
import { Clock } from '@/components/Clock';

const GAME_KEY = 'time_machine';
const ROUNDS = 10;

const HOUR_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const MIN_OPTIONS_BY_LEVEL: Record<Level, { mins: number; words: string }[]> = {
  easy:   [{ mins: 0,  words: "o'clock" }],
  medium: [{ mins: 0,  words: "o'clock" }, { mins: 30, words: 'thirty' }],
  hard:   [{ mins: 0,  words: "o'clock" }, { mins: 15, words: 'fifteen' }, { mins: 30, words: 'thirty' }],
};

type TimeOpt = { hours: number; minutes: number; sentence: string };
type Round = { correct: TimeOpt; choices: TimeOpt[] };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeOpt(h: number, m: { mins: number; words: string }): TimeOpt {
  return { hours: h, minutes: m.mins, sentence: `It's ${HOUR_WORDS[h]} ${m.words}` };
}

function makeRound(level: Level): Round {
  const minOpts = MIN_OPTIONS_BY_LEVEL[level];
  const h = 1 + Math.floor(Math.random() * 12);
  const m = minOpts[Math.floor(Math.random() * minOpts.length)];
  const correct = makeOpt(h, m);
  const distractors: TimeOpt[] = [];
  const tried = new Set<string>([`${h}:${m.mins}`]);
  while (distractors.length < 3) {
    const dh = 1 + Math.floor(Math.random() * 12);
    const dm = minOpts[Math.floor(Math.random() * minOpts.length)];
    const k = `${dh}:${dm.mins}`;
    if (tried.has(k)) continue;
    tried.add(k);
    distractors.push(makeOpt(dh, dm));
  }
  return { correct, choices: shuffle([correct, ...distractors]) };
}

export default function TimeMatchGame() {
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<Round[]>(() => Array.from({ length: ROUNDS }, () => makeRound('easy')));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ verdict: 'perfect' | 'wrong'; hint?: string; points?: number } | null>(null);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const roundStarted = useRef(Date.now());

  useEffect(() => {
    setDeck(Array.from({ length: ROUNDS }, () => makeRound(level)));
    setRound(0); setScore(0); setCorrectCount(0); setPicked(null);
    setFeedback(null); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }, [level]);

  function pick(opt: TimeOpt) {
    if (picked) return;
    const r = deck[round];
    const key = `${opt.hours}:${opt.minutes}`;
    setPicked(key);
    const elapsed = (Date.now() - roundStarted.current) / 1000;
    if (key === `${r.correct.hours}:${r.correct.minutes}`) {
      const speed = elapsed < 4 ? 5 : elapsed < 8 ? 3 : 1;
      const gained = 10 + speed;
      setScore((s) => s + gained);
      setCorrectCount((c) => c + 1);
      setFeedback({ verdict: 'perfect', points: gained });
    } else {
      setFeedback({ verdict: 'wrong', hint: `התשובה הנכונה: ${r.correct.sentence}` });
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
    setDeck(Array.from({ length: ROUNDS }, () => makeRound(level)));
    setRound(0); setScore(0); setCorrectCount(0); setPicked(null);
    setFeedback(null); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }

  return (
    <div>
      <GameHeader title="⏰ מכונת הזמן" />
      <LevelTabs level={level} onChange={setLevel} />

      {done ? (
        <GameSummary score={score} correct={correctCount} total={ROUNDS} onReplay={replay} />
      ) : (
        <>
          <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correctCount} />
          <p className="text-center text-mute text-sm mt-2">איזה שעון מתאים למשפט?</p>
          <div dir="ltr" className="text-center my-3 text-3xl font-extrabold">
            {deck[round].correct.sentence}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {deck[round].choices.map((opt) => {
              const correctKey = `${deck[round].correct.hours}:${deck[round].correct.minutes}`;
              const k = `${opt.hours}:${opt.minutes}`;
              const isPicked = picked === k;
              const isCorrect = k === correctKey;
              let cls = 'bg-surface border-border';
              if (picked) {
                if (isCorrect) cls = 'bg-primary-light border-primary';
                else if (isPicked) cls = 'bg-red-100 border-danger';
                else cls = 'bg-surface border-border opacity-60';
              }
              return (
                <button key={k} type="button" disabled={!!picked} onClick={() => pick(opt)}
                  className={`btn-press border-2 rounded-2xl p-2 transition ${cls}`}>
                  <Clock hours={opt.hours} minutes={opt.minutes} size={120} />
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
