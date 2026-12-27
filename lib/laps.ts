import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { verifyLap, hz, maxTicks, minLapMs } from "../features/drive/race.ts";

const nameWindow = 10 * 60 * 1000;
const raceWindow = (maxTicks * 1000) / hz + 5000;

export function leaderboard(
  directory = process.env.RACE_DATA_DIR || join(process.cwd(), ".race-data"),
  now = Date.now,
) {
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(join(directory, "laps.sqlite"));
  db.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS best_laps(
 player TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 ms INTEGER NOT NULL CHECK(ms>0)
);
CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, started INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS attempts_started ON attempts(started);
CREATE TABLE IF NOT EXISTS finishes(
 replay TEXT PRIMARY KEY, ticket TEXT UNIQUE, expires INTEGER NOT NULL, ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS finishes_expiry ON finishes(expires) WHERE ticket IS NOT NULL;`);
  return {
    start() {
      const time = now(),
        id = randomUUID();
      db.prepare("DELETE FROM attempts WHERE started < ?").run(
        time - raceWindow,
      );
      db.prepare(
        "DELETE FROM finishes WHERE ticket IS NOT NULL AND expires < ?",
      ).run(time);
      db.prepare("INSERT INTO attempts VALUES(?,?)").run(id, time);
      return id;
    },
    finish(id: string, inputs: unknown) {
      const time = now();
      // Atomically consume the start, including on a failed verification.
      const attempt = db
        .prepare("DELETE FROM attempts WHERE id=? RETURNING started")
        .get(id);
      if (!attempt || typeof inputs !== "string" || inputs.length > maxTicks)
        return null;
      const elapsed = time - Number(attempt.started);
      const duration = Math.round((inputs.length * 1000) / hz);
      // Allow for different request latencies. Name entry happens after this check.
      if (
        elapsed < minLapMs ||
        elapsed > raceWindow ||
        elapsed < duration - 1000 ||
        elapsed > duration + 5000
      )
        return null;
      const ms = verifyLap(inputs);
      if (!ms) return null;
      const replay = createHash("sha256").update(inputs).digest("hex");
      const ticket = randomUUID();
      const result = db
        .prepare(
          "INSERT INTO finishes VALUES(?,?,?,?) ON CONFLICT(replay) DO NOTHING",
        )
        .run(replay, ticket, time + nameWindow, ms);
      return result.changes ? { ticket, ms } : null;
    },
    claim(ticket: string, name: string) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const lap = db
          .prepare(
            "UPDATE finishes SET ticket=NULL WHERE ticket=? AND expires>=? RETURNING ms",
          )
          .get(ticket, now());
        if (lap)
          db.prepare(
            `INSERT INTO best_laps(player,name,ms) VALUES(?,?,?)
ON CONFLICT(player) DO UPDATE SET name=excluded.name,ms=excluded.ms WHERE excluded.ms < best_laps.ms`,
          ).run(name.toLowerCase(), name, lap.ms);
        db.exec("COMMIT");
        return Boolean(lap);
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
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
