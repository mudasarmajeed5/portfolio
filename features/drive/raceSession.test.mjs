import test from "node:test";
import assert from "node:assert/strict";
import { registerFinish, registerStart } from "./raceSession.ts";
import { leaderboard } from "../../lib/laps.ts";

test("a database outage leaves the lap unranked without a cheating warning", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 }),
  );
  const start = registerStart();
  assert.equal(await start, null);
  for (const attempt of [start, Promise.resolve("started")]) {
    const result = await registerFinish(attempt, "1", 1000);
    assert.match(result.error, /unavailable.*unranked/);
  }
});

test("Turso retries temporary errors, resets failed initialization and stops on authorization errors", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    VERCEL: "1",
    TURSO_DATABASE_URL: "libsql://test.invalid",
    TURSO_AUTH_TOKEN: "",
  };
  t.after(() => {
    process.env = original;
  });
  assert.throws(() => leaderboard(), /configuration/);
  process.env.TURSO_AUTH_TOKEN = "fixture";
  let status = 503;
  const request = t.mock.method(globalThis, "fetch", async (req) => {
    assert.equal(new URL(req.url).hostname, "test.invalid");
    return new Response(null, { status });
  });
  const board = leaderboard();
  t.after(() => board.close());
  await assert.rejects(board.top());
  assert.equal(request.mock.callCount(), 3);
  status = 401;
  await assert.rejects(board.top());
  assert.equal(request.mock.callCount(), 4);
});
