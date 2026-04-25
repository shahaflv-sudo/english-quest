'use client';
import { useCallback, useEffect, useState } from 'react';

type Word = { id: number; english: string; hebrew: string; category: string; image: string | null; active: number };

const CATEGORIES = ['clothes', 'long_vowels', 'time', 'verbs', 'adjectives', 'other'];

export default function AdminPage() {
  const [pw, setPw] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);

  // Add form
  const [newEn, setNewEn] = useState('');
  const [newHe, setNewHe] = useState('');
  const [newCat, setNewCat] = useState('clothes');
  const [newImg, setNewImg] = useState('');
  const [bulk, setBulk] = useState('');

  const loadWords = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/words?all=1');
      const data = await r.json();
      setWords(data.rows || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (authed) loadWords();
  }, [authed, loadWords]);

  async function tryAuth(e: React.FormEvent) {
    e.preventDefault();
    // Quick test: try a no-op admin call (POST with bogus body, should 401 if bad pw)
    const r = await fetch('/api/words', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-parent-password': pw },
      body: JSON.stringify({}), // missing required fields
    });
    if (r.status === 401) { setAuthError('סיסמה שגויה'); return; }
    setAuthError('');
    setAuthed(true);
    try { sessionStorage.setItem('eq_admin_pw', pw); } catch {}
  }

  function getPw(): string {
    try { return sessionStorage.getItem('eq_admin_pw') || pw; } catch { return pw; }
  }

  async function addWord() {
    if (!newEn.trim() || !newHe.trim()) return;
    const r = await fetch('/api/words', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-parent-password': getPw() },
      body: JSON.stringify({ english: newEn, hebrew: newHe, category: newCat, image: newImg || null }),
    });
    if (r.ok) {
      setNewEn(''); setNewHe(''); setNewImg('');
      loadWords();
    }
  }
  async function addBulk() {
    const lines = bulk.split('\n').map((l) => l.trim()).filter(Boolean);
    let added = 0;
    for (const line of lines) {
      const parts = line.split(',').map((p) => p.trim());
      if (parts.length < 2 || !parts[0] || !parts[1]) continue;
      const [english, hebrew, category = 'other', image = ''] = parts;
      const r = await fetch('/api/words', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-parent-password': getPw() },
        body: JSON.stringify({ english, hebrew, category, image: image || null }),
      });
      if (r.ok) added++;
    }
    setBulk('');
    alert(`נוספו ${added} מילים`);
    loadWords();
  }
  async function saveWord(w: Word, patch: Partial<Word>) {
    const merged = { ...w, ...patch, active: patch.active != null ? patch.active : w.active };
    const r = await fetch('/api/words', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-parent-password': getPw() },
      body: JSON.stringify({
        id: merged.id, english: merged.english, hebrew: merged.hebrew,
        category: merged.category, image: merged.image, active: Boolean(merged.active),
      }),
    });
    if (r.ok) loadWords();
  }
  async function deleteWord(id: number) {
    if (!confirm('למחוק את המילה?')) return;
    const r = await fetch(`/api/words?id=${id}`, {
      method: 'DELETE',
      headers: { 'x-parent-password': getPw() },
    });
    if (r.ok) loadWords();
  }

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto py-6">
        <h1 className="text-2xl font-extrabold text-center mb-2">🔒 ניהול מילים</h1>
        <p className="text-center text-mute mb-6">להורים בלבד</p>
        <form onSubmit={tryAuth} className="space-y-3">
          <input type="password" value={pw} onChange={(e) => { setPw(e.target.value); setAuthError(''); }} placeholder="סיסמת הורה"
            className="w-full text-center text-lg font-bold rounded-2xl border-2 border-border bg-surface px-4 py-4 min-h-14 focus:outline-none focus:border-secondary" />
          {authError && <p className="text-danger text-center font-bold">{authError}</p>}
          <button type="submit" className="btn-press w-full bg-primary text-white font-extrabold text-lg rounded-2xl border-b-4 border-primary-dark min-h-14">
            כניסה
          </button>
        </form>
      </div>
    );
  }

  const byCat: Record<string, Word[]> = {};
  for (const w of words) (byCat[w.category] = byCat[w.category] || []).push(w);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">⚙️ ניהול מילים</h1>
      <p className="text-mute text-sm">הוסף, ערוך או מחק מילים שיופיעו במשחקים. שינויים משפיעים מיד.</p>

      <details className="bg-surface border-2 border-border rounded-2xl p-4">
        <summary className="cursor-pointer font-bold">➕ הוסף מילה חדשה</summary>
        <div className="space-y-3 mt-3">
          <div className="grid grid-cols-2 gap-2">
            <input data-eng="true" placeholder="אנגלית (hat)" value={newEn} onChange={(e) => setNewEn(e.target.value)}
              className="rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-12" />
            <input placeholder="עברית (כובע)" value={newHe} onChange={(e) => setNewHe(e.target.value)}
              className="text-right rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-12" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={newCat} onChange={(e) => setNewCat(e.target.value)}
              className="rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-12">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="אימוג'י (🎩, אופציונלי)" value={newImg} onChange={(e) => setNewImg(e.target.value)}
              className="text-right rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-12" />
          </div>
          <button onClick={addWord} disabled={!newEn.trim() || !newHe.trim()}
            className="btn-press w-full bg-primary text-white font-extrabold rounded-2xl border-b-4 border-primary-dark min-h-12 disabled:opacity-50">
            שמור
          </button>
        </div>
      </details>

      <details className="bg-surface border-2 border-border rounded-2xl p-4">
        <summary className="cursor-pointer font-bold">📋 הדבק כמה מילים בבת אחת (CSV)</summary>
        <p className="text-mute text-xs mt-2">פורמט: <code dir="ltr">english,hebrew,category</code> — שורה לכל מילה</p>
        <textarea value={bulk} onChange={(e) => setBulk(e.target.value)} rows={6}
          placeholder="hat,כובע,clothes
gloves,כפפות,clothes"
          className="w-full mt-2 rounded-xl border-2 border-border bg-bg px-3 py-2 font-mono text-sm" />
        <button onClick={addBulk} disabled={!bulk.trim()}
          className="btn-press w-full mt-2 bg-primary text-white font-extrabold rounded-2xl border-b-4 border-primary-dark min-h-12 disabled:opacity-50">
          הוסף הכל
        </button>
      </details>

      <section>
        <h2 className="text-lg font-extrabold mb-2">המילים הקיימות {loading && '...'}</h2>
        {Object.keys(byCat).sort().map((cat) => (
          <div key={cat} className="mb-4">
            <h3 className="font-extrabold text-mute text-sm mb-1">{cat} ({byCat[cat].length})</h3>
            <div className="space-y-1">
              {byCat[cat].map((w) => (
                <details key={w.id} className="bg-surface border-2 border-border rounded-xl px-3 py-2">
                  <summary className="cursor-pointer flex items-center gap-2">
                    <span className="text-lg">{w.image || ''}</span>
                    <span dir="ltr" className="font-bold">{w.english}</span>
                    <span className="text-mute">·</span>
                    <span className="flex-1">{w.hebrew}</span>
                    {!w.active ? <span className="text-warn text-xs font-bold">(כבוי)</span> : null}
                  </summary>
                  <EditRow w={w} onSave={saveWord} onDelete={() => deleteWord(w.id)} />
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function EditRow({ w, onSave, onDelete }: { w: Word; onSave: (w: Word, patch: Partial<Word>) => void; onDelete: () => void }) {
  const [en, setEn] = useState(w.english);
  const [he, setHe] = useState(w.hebrew);
  const [cat, setCat] = useState(w.category);
  const [img, setImg] = useState(w.image || '');
  const [active, setActive] = useState(Boolean(w.active));
  return (
    <div className="space-y-2 mt-3 pt-3 border-t border-border">
      <div className="grid grid-cols-2 gap-2">
        <input data-eng="true" value={en} onChange={(e) => setEn(e.target.value)} className="rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-10" />
        <input value={he} onChange={(e) => setHe(e.target.value)} className="text-right rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-10" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-10">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input placeholder="אימוג'י" value={img} onChange={(e) => setImg(e.target.value)} className="text-right rounded-xl border-2 border-border bg-bg px-3 py-2 min-h-10" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        פעיל (יופיע במשחקים)
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onSave(w, { english: en, hebrew: he, category: cat, image: img || null, active: active ? 1 : 0 })}
          className="btn-press bg-primary text-white font-bold rounded-xl border-b-4 border-primary-dark min-h-10">
          💾 שמור
        </button>
        <button onClick={onDelete}
          className="btn-press bg-danger text-white font-bold rounded-xl border-b-4 border-red-700 min-h-10">
          🗑️ מחק
        </button>
      </div>
    </div>
  );
}
