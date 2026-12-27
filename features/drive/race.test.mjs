import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leaderboard } from "../../lib/laps.ts";
import { spawn, road, nearestSample } from "./town.ts";
import { startLap, stepLap, verifyLap, encode, hz, length } from "./race.ts";
function recordedLap() {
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
  return lap;
}
const lap = recordedLap();
test("a full lap is accepted only at the forward finish crossing", () => {
  assert.equal(
    verifyLap(lap.inputs),
    Math.round((lap.inputs.length * 1000) / hz),
  );
  assert.equal(verifyLap(lap.inputs.slice(0, -1)), null);
  assert.equal(verifyLap(lap.inputs + "0"), null);
  assert.equal(verifyLap("1".repeat(500)), null);
  assert.equal(verifyLap(15000), null);
});
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "race-"));
  let time = 1000000;
  const board = leaderboard(dir, () => time);
  t.after(() => {
    board.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return { board, dir, advance: (ms) => (time += ms) };
}
const duration = Math.round((lap.inputs.length * 1000) / hz);
test("reject a one-second finish even with a complete replay", (t) => {
  const { board, advance } = fixture(t);
  const id = board.start();
  advance(1000);
  assert.equal(verifyLap("1".repeat(hz)), null);
  assert.equal(board.finish(id, lap.inputs), null);
  advance(duration - 1000);
  assert.equal(board.finish(id, lap.inputs), null);
  assert.equal(board.finish("unknown", lap.inputs), null);
  assert.equal(board.claim("unknown", "A"), false);
  assert.deepEqual(board.top(), []);
});
test("expired starts and expired finish tickets cannot rank", (t) => {
  const { board, advance } = fixture(t);
  const stale = board.start();
  advance(310000);
  assert.equal(board.finish(stale, lap.inputs), null);
  const id = board.start();
  advance(duration);
  const finish = board.finish(id, lap.inputs);
  advance(601000);
  assert.equal(board.claim(finish.ticket, "A"), false);
});
test("only one name can claim a replay and typing time is excluded", (t) => {
  const { board, advance } = fixture(t);
  const id = board.start();
  advance(duration + 200);
  const finish = board.finish(id, lap.inputs);
  assert.equal(finish.ms, duration);
  advance(12000);
  assert.equal(board.claim(finish.ticket, "A"), true);
  assert.equal(board.claim(finish.ticket, "B"), false);
  const copy = board.start();
  advance(duration);
  assert.equal(board.finish(copy, lap.inputs), null);
  assert.equal(board.top().length, 1);
  assert.equal(board.top()[0].ms, duration);
});
test("SQLite retains the fastest time per player and returns three names", (t) => {
  const { board, advance, dir } = fixture(t);
  for (const [name, seconds] of [
    ["A", 4],
    ["B", 3],
    ["C", 2],
    ["D", 1],
    ["a", 0],
    ["A", 6],
  ]) {
    const id = board.start();
    advance(duration + seconds * 1000);
    const finish = board.finish(id, "0".repeat(seconds * hz) + lap.inputs);
    assert.ok(board.claim(finish.ticket, name));
  }
  const read = leaderboard(dir);
  try {
    assert.deepEqual(
      read.top().map((r) => [r.name, r.ms]),
      [
        ["a", duration],
        ["D", duration + 1000],
        ["C", duration + 2000],
      ],
    );
  } finally {
    read.close();
  }
});
