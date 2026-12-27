import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leaderboard } from "../../lib/laps.ts";
import { spawn, road, nearestSample } from "./town.ts";
import { startLap, stepLap, verifyLap, encode, hz, length } from "./race.ts";
test("a full lap is accepted only at the forward finish crossing", () => {
  const c = spawn(),
    lap = startLap(c);
  while (!lap.finished && lap.inputs.length < hz * 40) {
    const p = road[(nearestSample(c) + length - 6) % length];
    const delta = Math.sin(Math.atan2(p.x - c.x, c.z - p.z) - c.yaw);
    stepLap(
      lap,
      c,
      encode(
        new Set([
          c.v < 10 ? "w" : "",
          Math.abs(delta) < 0.05 ? "" : delta < 0 ? "a" : "d",
        ]),
      ),
    );
  }
  assert.ok(lap.finished);
  assert.equal(
    verifyLap(lap.inputs),
    Math.round((lap.inputs.length * 1000) / hz),
  );
  assert.equal(verifyLap(lap.inputs.slice(0, -1)), null);
  assert.equal(verifyLap(lap.inputs + "0"), null);
  assert.equal(verifyLap("1".repeat(500)), null);
  assert.equal(verifyLap(15000), null);
});
test("SQLite retains the fastest time per player and returns three names", () => {
  const dir = mkdtempSync(join(tmpdir(), "race-"));
  try {
    const board = leaderboard(dir);
    for (const [name, ms] of [
      ["A", 20000],
      ["B", 19000],
      ["C", 18000],
      ["D", 17000],
      ["a", 16000],
      ["A", 22000],
    ])
      board.save(name, ms);
    board.close();
    const read = leaderboard(dir);
    assert.deepEqual(
      read.top().map((r) => [r.name, r.ms]),
      [
        ["a", 16000],
        ["D", 17000],
        ["C", 18000],
      ],
    );
    read.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
