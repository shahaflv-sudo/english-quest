import 'server-only';
import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || '';
const MODEL_NAME = 'gemini-2.5-flash-lite';

let _model: ReturnType<GoogleGenerativeAI['getGenerativeModel']> | null = null;
function model() {
  if (_model) return _model;
  _model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
  });
  return _model;
}

export type CheckResult = { verdict: 'perfect' | 'almost' | 'wrong'; hint: string; show_correct: boolean };

const PROMPT = (expected: string, hebrew: string, typed: string) => `אתה מורה לאנגלית סלחני שעוזר לילד בכיתה ד' בישראל ללמוד מילים לקראת מבחן.

מילה מצופה (אנגלית): "${expected}"
תרגום לעברית: "${hebrew}"
הילד הקליד: "${typed}"

החזר JSON בלבד:
{"verdict":"perfect"|"almost"|"wrong","hint":"טיפ קצר בעברית או ריק","show_correct":true/false}

כללים:
- "perfect" — אותיות זהות, או הבדל באותיות גדולות/רווחים. ללא רמז.
- "almost" — שגיאת כתיב קטנה (אות אחת חסרה/מוחלפת). תן רמז קונקרטי בעברית. show_correct=false.
- "wrong" — מילה אחרת או 2+ שגיאות. show_correct=true.`;

export async function checkAnswer(expected: string, typed: string, hebrew = ''): Promise<CheckResult> {
  const e = (expected || '').trim().toLowerCase();
  const t = (typed || '').trim().toLowerCase();
  if (!t) return { verdict: 'wrong', hint: 'לא הקלדת תשובה', show_correct: true };
  if (t === e) return { verdict: 'perfect', hint: '', show_correct: false };
  if (!apiKey) return offlineCheck(e, t);

  try {
    const r = await model().generateContent(PROMPT(expected, hebrew, typed));
    const text = (r.response.text() || '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    const data = JSON.parse(text);
    const verdict = (['perfect', 'almost', 'wrong'].includes(data.verdict) ? data.verdict : 'wrong') as CheckResult['verdict'];
    return {
      verdict,
      hint: String(data.hint || '').trim().slice(0, 140),
      show_correct: Boolean(data.show_correct ?? verdict === 'wrong'),
    };
  } catch (err) {
    console.error('[gemini] check_answer failed:', err);
    return offlineCheck(e, t);
  }
}

function offlineCheck(expected: string, typed: string): CheckResult {
  const dist = levenshtein(expected, typed);
  if (dist === 0) return { verdict: 'perfect', hint: '', show_correct: false };
  if (dist <= 1 && expected.length >= 4) return { verdict: 'almost', hint: 'כמעט! בדוק את האותיות.', show_correct: false };
  return { verdict: 'wrong', hint: 'התשובה לא נכונה.', show_correct: true };
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    prev = cur;
  }
  return prev[b.length];
}
