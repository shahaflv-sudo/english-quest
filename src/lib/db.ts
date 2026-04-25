import 'server-only';
import path from 'node:path';
import fs from 'node:fs';
import Database from 'better-sqlite3';
import { SEED_WORDS } from './words-data';

const DB_PATH = process.env.DB_PATH || './data/english_quest.db';

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const dir = path.dirname(DB_PATH);
  if (dir && !fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS eq_users (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        username    TEXT    UNIQUE NOT NULL,
        created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS eq_words (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        english     TEXT    NOT NULL,
        hebrew      TEXT    NOT NULL,
        category    TEXT    NOT NULL,
        image       TEXT,
        test_id     TEXT    NOT NULL DEFAULT 'test_2026_05',
        active      INTEGER NOT NULL DEFAULT 1,
        created_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (english, test_id)
    );

    CREATE TABLE IF NOT EXISTS eq_scores (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id     INTEGER NOT NULL REFERENCES eq_users(id) ON DELETE CASCADE,
        game        TEXT    NOT NULL,
        points      INTEGER NOT NULL,
        rounds      INTEGER NOT NULL,
        correct     INTEGER NOT NULL,
        duration_s  INTEGER,
        played_at   TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS eq_scores_user_idx   ON eq_scores (user_id);
    CREATE INDEX IF NOT EXISTS eq_scores_played_idx ON eq_scores (played_at DESC);
  `);

  // Seed initial vocab. INSERT OR IGNORE so existing rows survive editor/admin changes,
  // and any new vocab added to SEED_WORDS gets picked up on next startup.
  const ins = db.prepare(
    "INSERT OR IGNORE INTO eq_words (category, english, hebrew, image, test_id) VALUES (?, ?, ?, ?, 'test_2026_05')"
  );
  const tx = db.transaction((rows: typeof SEED_WORDS) => {
    for (const r of rows) ins.run(r.category, r.english, r.hebrew, r.image ?? null);
  });
  tx(SEED_WORDS);

  _db = db;
  return db;
}
