'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, HebrewPrompt, FeedbackBanner, SpeakButton, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

type Word = { id: number; english: string; hebrew: string; image: string | null };

const GAME_KEY = 'anagram';
const ROUNDS = 10;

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

function scrambleWord(en: string): { pos: number; letter: string }[] {
  // strip spaces from "one hundred"-style words for letter scramble
  const cleaned = en.toLowerCase().replace(/\s+/g, '');
  const items = cleaned.split('').map((letter, pos) => ({ pos, letter }));
  for (let tries = 0; tries < 5; tries++) {
    const shuffled = shuffle(items);
    if (shuffled.map((x) => x.letter).join('') !== cleaned) return shuffled;
  }
  return items.slice(1).concat(items.slice(0, 1));
}

export default function AnagramGame() {
  const [allWords, setAllWords] = useState<Word[] | null>(null);
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<Word[]>([]);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintsThisRound, setHintsThisRound] = useState(0);
  const [scramble, setScramble] = useState<{ pos: number; letter: string }[]>([]);
  const [built, setBuilt] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ verdict: 'perfect' | 'wrong'; hint?: string; points?: number } | null>(null);
  const [locked, setLocked] = useState(false);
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
    const [lo, hi] = LEVEL_LEN[level];
    const filtered = allWords.filter((w) => {
      const len = w.english.replace(/\s+/g, '').length;
      return len >= lo && len <= hi;
    });
    if (filtered.length === 0) { setDeck([]); return; }
    const stretched: Word[] = [];
    const shuffled = shuffle(filtered);
    while (stretched.length < ROUNDS) stretched.push(...shuffled);
    const final = stretched.slice(0, ROUNDS);
    setDeck(final);
    setScramble(scrambleWord(final[0].english));
    setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintsThisRound(0);
    setBuilt([]); setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }, [allWords, level]);

  if (allWords === null) return <div className="text-center py-10">טוען...</div>;

  const word = deck[round];
  const wordLen = word ? word.english.replace(/\s+/g, '').length : 0;
  const wordChars = word ? word.english.toLowerCase().replace(/\s+/g, '') : '';
  const usedSet = new Set(built);
  const posMap = new Map(scramble.map((x) => [x.pos, x.letter]));
  const builtChars: string[] = built.map((p) => (posMap.get(p) || '_').toUpperCase());
  while (builtChars.length < wordLen) builtChars.push('_');

  function tap(pos: number) {
    if (locked || usedSet.has(pos) || built.length >= wordLen) return;
    setBuilt((b) => [...b, pos]);
  }
  function backspace() { if (!locked) setBuilt((b) => b.slice(0, -1)); }
  function hint() {
    if (locked || built.length >= wordLen) return;
    const nextLetter = wordChars[built.length];
    const nextPos = scramble.find((x) => !usedSet.has(x.pos) && x.letter === nextLetter)?.pos;
    if (nextPos == null) return;
    setBuilt((b) => [...b, nextPos]);
    setHintsUsed((h) => h + 1);
    setHintsThisRound((h) => h + 1);
  }
  function submit() {
    if (built.length !== wordLen) return;
    const builtWord = built.map((p) => posMap.get(p) || '').join('');
    const elapsed = (Date.now() - roundStarted.current) / 1000;
    if (builtWord === wordChars) {
      const speed = elapsed < 6 ? 4 : elapsed < 12 ? 2 : 0;
      const gained = Math.max(1, 10 + speed - hintsThisRound * 3);
      setScore((s) => s + gained);
      setCorrect((c) => c + 1);
      setFeedback({ verdict: 'perfect', points: gained });
    } else {
      setFeedback({ verdict: 'wrong', hint: `המילה הנכונה: ${word.english}` });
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
      const nextWord = deck[round + 1];
      setRound((r) => r + 1);
      setBuilt([]); setFeedback(null); setLocked(false); setHintsThisRound(0);
      setScramble(scrambleWord(nextWord.english));
      roundStarted.current = Date.now();
    }
  }
  function replay() {
    const [lo, hi] = LEVEL_LEN[level];
    const filtered = allWords!.filter((w) => {
      const len = w.english.replace(/\s+/g, '').length;
      return len >= lo && len <= hi;
    });
    const stretched: Word[] = [];
    const shuffled = shuffle(filtered);
    while (stretched.length < ROUNDS) stretched.push(...shuffled);
    const final = stretched.slice(0, ROUNDS);
    setDeck(final);
    setScramble(scrambleWord(final[0].english));
    setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintsThisRound(0);
    setBuilt([]); setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }

  const noLetters = built.length === 0;
  const allPlaced = built.length >= wordLen;
  const hintLabel = hintsThisRound === 0 ? '💡 רמז' : `💡 עוד רמז (${hintsThisRound})`;

  const rows: { pos: number; letter: string }[][] = [];
  for (let i = 0; i < scramble.length; i += 5) rows.push(scramble.slice(i, i + 5));

  return (
    <div>
      <GameHeader title="🧩 פאזל אותיות" />
      <LevelTabs level={level} onChange={setLevel} />

      {deck.length === 0 ? (
        <p className="text-center py-8">אין מילים באורך המתאים לרמה הזו.</p>
      ) : done ? (
        <GameSummary score={score} correct={correct} total={ROUNDS} hints={hintsUsed} onReplay={replay} />
      ) : (
        <>
          <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correct} />
          <HebrewPrompt text={word.hebrew} image={word.image} />
          <SpeakButton text={word.english} />
          <div dir="ltr" className="text-center font-extrabold text-4xl tracking-[0.4rem] my-4 min-h-12">
            {builtChars.join(' ')}
          </div>

          <div className="space-y-2 mb-3">
            {rows.map((row, ri) => (
              <div key={ri} className="grid grid-cols-5 gap-2">
                {row.map(({ pos, letter }) => {
                  const used = usedSet.has(pos);
                  return (
                    <button key={pos} type="button" onClick={() => tap(pos)} disabled={used || locked}
                      className={`btn-press min-h-16 text-2xl font-extrabold rounded-2xl border-b-4 transition ${
                        used ? 'bg-mute/40 text-white border-mute/60 opacity-40' : 'bg-primary text-white border-primary-dark active:bg-primary-dark'
                      }`}>
                      {letter.toUpperCase()}
                    </button>
                  );
                })}
                {Array.from({ length: 5 - row.length }).map((_, i) => <div key={`empty-${i}`} />)}
              </div>
            ))}
          </div>

          {locked ? (
            <ActionBar>
              {feedback && <FeedbackBanner {...feedback} />}
              <button onClick={next} className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14">
                המשך ➡️
              </button>
            </ActionBar>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={backspace} disabled={noLetters}
                className="btn-press bg-mute text-white font-extrabold rounded-2xl border-b-4 border-mute/80 min-h-14 disabled:opacity-40">⌫ מחק</button>
              <button type="button" onClick={submit} disabled={!allPlaced}
                className="btn-press bg-primary text-white font-extrabold rounded-2xl border-b-4 border-primary-dark min-h-14 disabled:opacity-40">✅ סיום</button>
              <button type="button" onClick={hint} disabled={allPlaced}
                className="btn-press bg-accent text-[#5a4400] font-extrabold rounded-2xl border-b-4 border-[#b88800] min-h-14 disabled:opacity-40">{hintLabel}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
