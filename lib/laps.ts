import { createHash, randomUUID } from "node:crypto";
import { verifyLap, hz, maxTicks, minLapMs } from "../features/drive/race.ts";
import { connect, initialize, retry } from "./lapDatabase.ts";

const nameWindow = 10 * 60 * 1000;
const raceWindow = (maxTicks * 1000) / hz + 5000;
const standings = "SELECT name,ms FROM best_laps ORDER BY ms,player LIMIT 5";

export function leaderboard(
  directory?: string,
  now = Date.now,
  db = connect(directory),
) {
  let initializing: Promise<void> | undefined;
  function ready() {
    return (initializing ??= initialize(db).catch((error) => {
      initializing = undefined;
      throw error;
    }));
  }
  return {
    async start(time = now()) {
      const id = randomUUID();
      await ready();
      await retry(() =>
        db.batch(
          [
            {
              sql: "DELETE FROM attempts WHERE started < ?",
              args: [time - raceWindow],
            },
            {
              sql: "DELETE FROM finishes WHERE ticket IS NOT NULL AND expires < ? AND ticket NOT LIKE 'claimed:%'",
              args: [time],
            },
            {
              sql: "UPDATE finishes SET ticket=NULL WHERE expires < ? AND ticket LIKE 'claimed:%'",
              args: [time],
            },
            {
              sql: "INSERT INTO attempts VALUES(?,?) ON CONFLICT(id) DO NOTHING",
              args: [id, time],
            },
          ],
          "write",
        ),
      );
      return id;
    },
    async finish(id: string, inputs: unknown, time = now()) {
      await ready();
      // Rotate the public start ID once. Only this request can retry the reservation.
      const reserved = randomUUID();
      const attempt = await retry(() =>
        db.execute({
          sql: "UPDATE attempts SET id=? WHERE id IN (?,?) RETURNING started",
          args: [reserved, id, reserved],
        }),
      );
      if (
        !attempt.rows.length ||
        typeof inputs !== "string" ||
        inputs.length > maxTicks
      )
        return null;
      const elapsed = time - Number(attempt.rows[0].started);
      const duration = Math.round((inputs.length * 1000) / hz);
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
      const result = await retry(() =>
        db.execute({
          sql: `INSERT INTO finishes VALUES(?,?,?,?) ON CONFLICT(replay)
         DO UPDATE SET ticket=excluded.ticket WHERE finishes.ticket=excluded.ticket RETURNING ms`,
          args: [replay, ticket, time + nameWindow, ms],
        }),
      );
      return result.rows.length ? { ticket, ms } : null;
    },
    async claim(ticket: string, name: string, time = now()) {
      if (ticket.startsWith("claimed:")) return false;
      await ready();
      // A private receipt distinguishes a retried batch from a second public claim.
      const receipt = "claimed:" + randomUUID();
      const [, , result] = await retry(() =>
        db.batch(
          [
            {
              sql: `INSERT INTO best_laps(player,name,ms)
          SELECT ?,?,ms FROM finishes WHERE ticket=? AND expires>=?
          ON CONFLICT(player) DO UPDATE SET name=excluded.name,ms=excluded.ms WHERE excluded.ms < best_laps.ms`,
              args: [name.toLowerCase(), name, ticket, time],
            },
            {
              sql: "UPDATE finishes SET ticket=? WHERE ticket=? AND expires>=?",
              args: [receipt, ticket, time],
            },
            { sql: "SELECT 1 FROM finishes WHERE ticket=?", args: [receipt] },
          ],
          "write",
        ),
      );
      return result.rows.length === 1;
    },
    async top() {
      await ready();
      return (await retry(() => db.execute(standings))).rows.map(
        ({ name, ms }) => ({ name, ms }),
      );
    },
    close() {
      db.close();
    },
  };
}
