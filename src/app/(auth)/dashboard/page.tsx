import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const GAMES = [
  { key: 'picture_match',    href: '/picture-match',     title: '🖼️ התאם תמונה',     subtitle: 'בחר את המילה שמתאימה לתמונה',   active: true },
  { key: 'time_machine',     href: '/time-machine',      title: '⏰ מכונת הזמן',      subtitle: 'בחר את השעון שמתאים למשפט',     active: true },
  { key: 'letter_detective', href: '/letter-detective',  title: '🔍 בלש האותיות',    subtitle: 'השלם את האות החסרה במילה',       active: true },
  { key: 'inventory',        href: '/inventory',         title: '💎 המלאי',          subtitle: 'כתוב את שם פריט הלבוש באנגלית', active: true },
  { key: 'anagram',          href: '/anagram',           title: '🧩 פאזל אותיות',    subtitle: 'סדר את האותיות לבניית המילה',    active: true },
  { key: 'sentence_mason',   href: '/sentence-mason',    title: '🧱 בונה המשפטים',   subtitle: 'סדר את המילים למשפט',           active: true },
  { key: 'boss_battle',      href: '/boss-battle',       title: '👹 קרב מנהיג',       subtitle: 'מבחן סופי על כל החומר',          active: true },
];

export default async function Dashboard() {
  const user = (await getUser())!;
  const db = getDb();
  const totalRow = db
    .prepare('SELECT COALESCE(SUM(points), 0) as total FROM eq_scores WHERE user_id = ?')
    .get(user.id) as { total: number };
  const top = db
    .prepare(`
      SELECT u.id as user_id, u.username, COALESCE(SUM(s.points), 0) as total_points
        FROM eq_users u
        JOIN eq_scores s ON s.user_id = u.id
    GROUP BY u.id, u.username
    ORDER BY total_points DESC
       LIMIT 3
    `).all() as { user_id: number; username: string; total_points: number }[];

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">שלום, {user.username}!</h1>
        <span className="bg-primary-light text-primary-dark px-3 py-1 rounded-full font-extrabold text-base">
          ⭐ {totalRow.total}
        </span>
      </div>

      {top.length > 0 && (
        <section>
          <h2 className="text-lg font-extrabold mb-2">🏆 שלושת המובילים</h2>
          <div className="space-y-2">
            {top.map((row, i) => (
              <div key={row.user_id} className={`flex items-center gap-3 px-3 py-3 rounded-2xl border-2 ${row.user_id === user.id ? 'bg-primary-light border-primary' : 'bg-surface border-border'}`}>
                <span className="text-2xl min-w-10 text-center">{medals[i]}</span>
                <span className="flex-1 font-bold">{row.username}</span>
                <span className="font-extrabold text-primary text-lg">{row.total_points}</span>
              </div>
            ))}
          </div>
          <div className="mt-2">
            <Link href="/leaderboard" className="text-secondary-dark text-sm font-bold underline">
              לוח מלא ←
            </Link>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-extrabold mb-2">🎯 בחר משחק</h2>
        <div className="space-y-3">
          {GAMES.map((g) =>
            g.active ? (
              <Link
                key={g.key}
                href={g.href}
                className="btn-press block bg-surface border-2 border-border rounded-2xl p-4 hover:border-primary transition"
              >
                <div className="text-lg font-extrabold mb-1">{g.title}</div>
                <p className="text-text-soft text-sm m-0">{g.subtitle}</p>
              </Link>
            ) : (
              <div key={g.key} className="bg-surface border-2 border-border rounded-2xl p-4 opacity-50">
                <div className="text-lg font-extrabold mb-1">🔒 {g.title}</div>
                <p className="text-text-soft text-sm m-0">
                  {g.subtitle} <span className="text-warn font-bold">(בקרוב)</span>
                </p>
              </div>
            )
          )}
        </div>
      </section>

      <div className="pt-2">
        <Link href="/admin" className="text-text-soft text-sm underline">⚙️ ניהול מילים (להורים)</Link>
      </div>
    </div>
  );
}
