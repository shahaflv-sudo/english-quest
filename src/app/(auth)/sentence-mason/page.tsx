'use client';
import { useEffect, useRef, useState } from 'react';
import { GameHeader, StatsRow, HebrewPrompt, FeedbackBanner, GameSummary, LevelTabs, Level, ActionBar } from '@/components/GameShell';

const GAME_KEY = 'sentence_mason';
const ROUNDS = 10;

const SENTENCES: { he: string; en: string }[] = [
  // 3-word
  { he: 'אנחנו מאוחרים',           en: 'We are late' },
  { he: 'הבית נקי',                 en: 'The home is clean' },
  // 4-word
  { he: 'אני לובש מעיל',           en: 'I wear a coat' },
  { he: 'הסוודר חם',                en: 'The sweater is warm' },
  { he: 'היא נועלת מגפיים',        en: 'She wears boots' },
  { he: 'המכנסיים גדולים',          en: 'The pants are big' },
  { he: 'השמלה צבעונית',            en: 'The dress is colorful' },
  { he: 'החולצה חדשה',              en: 'The shirt is new' },
  // 5-word
  { he: 'הנעליים שלי קטנות',       en: 'My shoes are small' },
  { he: 'השעה עשר וחצי',            en: 'It is ten thirty' },
  { he: 'הוא אוהב את המשחק',       en: 'He likes the game' },
  { he: 'אני הולך הביתה',           en: 'I am going home' },
  { he: 'יש עשרים ילדים',           en: 'There are twenty kids' },
  { he: 'יש לי חיוך גדול',          en: 'I have a big smile' },
  // 6-word
  { he: 'הסוודר חם מאוד',           en: 'The sweater is very warm' },
  { he: 'הבית נקי וגדול',           en: 'The home is clean and big' },
  { he: 'יש שלושים תלמידים בכיתה',  en: 'There are thirty students in class' },
  { he: 'אני קונה חולצה חדשה',      en: 'I buy a new white shirt' },
];

const LEVEL_LEN: Record<Level, [number, number]> = {
  easy:   [3, 4],
  medium: [4, 5],
  hard:   [6, 99],
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function scrambleWords(sentence: string): { pos: number; word: string }[] {
  const items = sentence.split(/\s+/).map((word, pos) => ({ pos, word }));
  for (let tries = 0; tries < 5; tries++) {
    const sh = shuffle(items);
    if (sh.map((x) => x.word).join(' ') !== sentence) return sh;
  }
  return items.slice(1).concat(items.slice(0, 1));
}

function buildDeck(level: Level): { he: string; en: string }[] {
  const [lo, hi] = LEVEL_LEN[level];
  const filtered = SENTENCES.filter((s) => {
    const n = s.en.split(/\s+/).length;
    return n >= lo && n <= hi;
  });
  if (filtered.length === 0) return [];
  const shuffled = shuffle(filtered);
  const stretched: typeof SENTENCES = [];
  while (stretched.length < ROUNDS) stretched.push(...shuffled);
  return stretched.slice(0, ROUNDS);
}

export default function SentenceMasonGame() {
  const [level, setLevel] = useState<Level>('easy');
  const [deck, setDeck] = useState<{ he: string; en: string }[]>(() => buildDeck('easy'));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintsThisRound, setHintsThisRound] = useState(0);
  const [scramble, setScramble] = useState<{ pos: number; word: string }[]>([]);
  const [built, setBuilt] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ verdict: 'perfect' | 'wrong'; hint?: string; points?: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());
  const roundStarted = useRef(Date.now());

  useEffect(() => {
    const newDeck = buildDeck(level);
    setDeck(newDeck);
    if (newDeck.length > 0) setScramble(scrambleWords(newDeck[0].en));
    setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintsThisRound(0);
    setBuilt([]); setFeedback(null); setLocked(false); setDone(false);
    startedAt.current = Date.now(); roundStarted.current = Date.now();
  }, [level]);

  if (deck.length === 0) {
    return (
      <div>
        <GameHeader title="🧱 בונה המשפטים" />
        <LevelTabs level={level} onChange={setLevel} />
        <p className="text-center py-8">אין משפטים ברמה הזו.</p>
      </div>
    );
  }
  if (done) {
    return (
      <div>
        <GameHeader title="🧱 בונה המשפטים" />
        <LevelTabs level={level} onChange={setLevel} />
        <GameSummary score={score} correct={correct} total={ROUNDS} hints={hintsUsed}
          onReplay={() => {
            const reshuf = buildDeck(level);
            setDeck(reshuf);
            setRound(0); setScore(0); setCorrect(0); setHintsUsed(0); setHintsThisRound(0);
            setBuilt([]); setFeedback(null); setLocked(false); setDone(false);
            setScramble(scrambleWords(reshuf[0].en));
            startedAt.current = Date.now(); roundStarted.current = Date.now();
          }} />
      </div>
    );
  }

  const sentence = deck[round];
  const targetWords = sentence.en.split(/\s+/);
  const wordCount = targetWords.length;
  const usedSet = new Set(built);
  const posMap = new Map(scramble.map((x) => [x.pos, x.word]));
  const builtWords: string[] = built.map((p) => posMap.get(p) || '_');
  while (builtWords.length < wordCount) builtWords.push('___');

  function tap(pos: number) {
    if (locked || usedSet.has(pos) || built.length >= wordCount) return;
    setBuilt((b) => [...b, pos]);
  }
  function backspace() { if (!locked) setBuilt((b) => b.slice(0, -1)); }
  function hint() {
    if (locked || built.length >= wordCount) return;
    const nextWord = targetWords[built.length].toLowerCase();
    const nextPos = scramble.find((x) => !usedSet.has(x.pos) && x.word.toLowerCase() === nextWord)?.pos;
    if (nextPos == null) return;
    setBuilt((b) => [...b, nextPos]);
    setHintsUsed((h) => h + 1);
    setHintsThisRound((h) => h + 1);
  }
  function submit() {
    if (built.length !== wordCount) return;
    const builtSentence = built.map((p) => posMap.get(p) || '').join(' ');
    const elapsed = (Date.now() - roundStarted.current) / 1000;
    if (builtSentence.toLowerCase() === sentence.en.toLowerCase()) {
      const speed = elapsed < 10 ? 5 : elapsed < 20 ? 3 : 0;
      const gained = Math.max(1, 15 + speed - hintsThisRound * 4);
      setScore((s) => s + gained);
      setCorrect((c) => c + 1);
      setFeedback({ verdict: 'perfect', points: gained });
    } else {
      setFeedback({ verdict: 'wrong', hint: `המשפט הנכון: ${sentence.en}` });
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
      const nextSentence = deck[round + 1];
      setRound((r) => r + 1);
      setBuilt([]); setFeedback(null); setLocked(false); setHintsThisRound(0);
      setScramble(scrambleWords(nextSentence.en));
      roundStarted.current = Date.now();
    }
  }

  const noWords = built.length === 0;
  const allPlaced = built.length >= wordCount;
  const hintLabel = hintsThisRound === 0 ? '💡 רמז' : `💡 עוד רמז (${hintsThisRound})`;

  return (
    <div>
      <GameHeader title="🧱 בונה המשפטים" />
      <LevelTabs level={level} onChange={setLevel} />
      <StatsRow round={round + 1} total={ROUNDS} score={score} correct={correct} />
      <HebrewPrompt text={sentence.he} />
      <div dir="ltr" className="text-center text-2xl font-extrabold my-4 min-h-12 leading-relaxed">
        {builtWords.join(' ')}
      </div>
      <div className="flex flex-wrap gap-2 justify-center mb-3">
        {scramble.map(({ pos, word }) => {
          const used = usedSet.has(pos);
          return (
            <button key={pos} type="button" onClick={() => tap(pos)} disabled={used || locked}
              className={`btn-press min-h-14 px-4 text-lg font-extrabold rounded-2xl border-b-4 transition ${
                used ? 'bg-mute/30 text-white border-mute/50 opacity-40' : 'bg-secondary text-white border-secondary-dark active:bg-secondary-dark'
              }`}>
              {word}
            </button>
          );
        })}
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
          <button type="button" onClick={backspace} disabled={noWords}
            className="btn-press bg-mute text-white font-extrabold rounded-2xl border-b-4 border-mute/80 min-h-14 disabled:opacity-40">⌫ מחק</button>
          <button type="button" onClick={submit} disabled={!allPlaced}
            className="btn-press bg-primary text-white font-extrabold rounded-2xl border-b-4 border-primary-dark min-h-14 disabled:opacity-40">✅ סיום</button>
          <button type="button" onClick={hint} disabled={allPlaced}
            className="btn-press bg-accent text-[#5a4400] font-extrabold rounded-2xl border-b-4 border-[#b88800] min-h-14 disabled:opacity-40">{hintLabel}</button>
        </div>
      )}
    </div>
  );
}
