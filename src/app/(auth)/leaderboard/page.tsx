import { getDb } from '@/lib/db';
import { getUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LeaderboardPage() {
  const user = (await getUser())!;
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT u.id as user_id, u.username,
             COALESCE(SUM(s.points), 0) as total_points,
             COUNT(s.id) as games_played
        FROM eq_users u
        JOIN eq_scores s ON s.user_id = u.id
    GROUP BY u.id, u.username
    ORDER BY total_points DESC
       LIMIT 100
    `).all() as { user_id: number; username: string; total_points: number; games_played: number }[];

  if (rows.length === 0) {
    return (
      <div className="text-center py-10">
        <div className="text-4xl mb-3">🏆</div>
        <p className="text-text-soft">עוד אף אחד לא שיחק. תהיה הראשון!</p>
      </div>
    );
  }

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-4">🏆 לוח המובילים</h1>
      <div className="space-y-2">
        {rows.map((row, i) => {
          const rank = i < 3 ? medals[i] : `#${i + 1}`;
          const me = row.user_id === user.id;
          return (
            <div key={row.user_id}
              className={`flex items-center gap-3 px-3 py-3 rounded-2xl border-2 ${me ? 'bg-primary-light border-primary' : 'bg-surface border-border'}`}>
              <span className="text-2xl min-w-12 text-center font-extrabold">{rank}</span>
              <span className="flex-1 font-bold">{row.username}</span>
              <div className="text-left">
                <div className="font-extrabold text-primary text-lg leading-tight">{row.total_points}</div>
                <div className="text-text-soft text-xs">{row.games_played} משחקים</div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-text-soft text-sm text-center mt-4">סה&quot;כ {rows.length} שחקנים</p>
    </div>
  );
}
