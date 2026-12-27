import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export function leaderboard(
  directory = process.env.RACE_DATA_DIR || join(process.cwd(), ".race-data"),
) {
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, "laps.sqlite"));
  db.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS best_laps(
 player TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 ms INTEGER NOT NULL CHECK(ms>0)
);`);
  return {
    save(name: string, ms: number) {
      db.prepare(
        `INSERT INTO best_laps(player,name,ms) VALUES(?,?,?)
ON CONFLICT(player) DO UPDATE SET name=excluded.name,ms=excluded.ms WHERE excluded.ms < best_laps.ms`,
      ).run(name.toLowerCase(), name, ms);
    },
    top() {
      return db
        .prepare("SELECT name,ms FROM best_laps ORDER BY ms,player LIMIT 3")
        .all();
    },
    close() {
      db.close();
    },
  };
}
