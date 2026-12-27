import { createClient, type Client } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

export function connect(directory?: string) {
  const {
    TURSO_DATABASE_URL: url,
    TURSO_AUTH_TOKEN: authToken,
    VERCEL,
  } = process.env;
  if (!directory && (url || authToken || VERCEL)) {
    if (!url || !authToken || !/^(libsql|https):\/\//.test(url))
      throw Error("Missing or incomplete Turso configuration");
    return createClient({
      url,
      authToken,
      fetch: (input: Request, init?: RequestInit) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          signal: AbortSignal.timeout(2000),
        }),
    });
  }
  const folder =
    directory || process.env.RACE_DATA_DIR || join(process.cwd(), ".race-data");
  mkdirSync(folder, { recursive: true });
  return createClient({ url: pathToFileURL(join(folder, "laps.sqlite")).href });
}

function transient(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = "code" in error ? String(error.code) : "";
  return (
    /^(SQLITE_BUSY|SQLITE_LOCKED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|UND_ERR_)/.test(
      code,
    ) ||
    error.name === "TimeoutError" ||
    /fetch failed|\b(408|429|500|502|503|504)\b/.test(error.message) ||
    transient(error.cause)
  );
}

// A response may be lost after a commit. Only retry idempotent operations.
export async function retry<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= 2 || !transient(error)) throw error;
      await delay(100 * 3 ** attempt);
    }
  }
}

export async function initialize(db: Client) {
  await retry(() =>
    db.batch(
      [
        "CREATE TABLE IF NOT EXISTS best_laps(player TEXT PRIMARY KEY, name TEXT NOT NULL, ms INTEGER NOT NULL CHECK(ms>0))",
        "CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, started INTEGER NOT NULL)",
        "CREATE INDEX IF NOT EXISTS attempts_started ON attempts(started)",
        "CREATE TABLE IF NOT EXISTS finishes(replay TEXT PRIMARY KEY, ticket TEXT UNIQUE, expires INTEGER NOT NULL, ms INTEGER NOT NULL)",
        "CREATE INDEX IF NOT EXISTS finishes_expiry ON finishes(expires) WHERE ticket IS NOT NULL",
      ],
      "write",
    ),
  );
}
