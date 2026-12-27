import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { leaderboard } from "../../lib/laps.ts";
import { connect } from "../../lib/lapDatabase.ts";
import { spawn, road, nearestSample, topSpeed, acceleration } from "./town.ts";
import {
  startLap,
  stepLap,
  verifyLap,
  encode,
  hz,
  length,
  lapCount,
  trackDistance,
  minTicks,
  minDistance,
  minLapMs,
  startLine,
} from "./race.ts";
function recordedLap() {
  const c = spawn(),
    lap = startLap(c);
  while (!lap.finished && lap.inputs.length < hz * 40 * lapCount) {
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
test("three full laps are accepted only at the final forward crossing", () => {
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
test("reject a one-second finish even with a complete replay", async (t) => {
  const { board, advance } = fixture(t);
  const id = await board.start();
  advance(1000);
  assert.equal(verifyLap("1".repeat(hz)), null);
  assert.equal(await board.finish(id, lap.inputs), null);
  advance(duration - 1000);
  assert.equal(await board.finish(id, lap.inputs), null);
  assert.equal(await board.finish("unknown", lap.inputs), null);
  assert.equal(await board.claim("unknown", "A"), false);
  assert.deepEqual(await board.top(), []);
});
test("expired starts and expired finish tickets cannot rank", async (t) => {
  const { board, advance } = fixture(t);
  const stale = await board.start();
  advance(310000);
  assert.equal(await board.finish(stale, lap.inputs), null);
  const id = await board.start();
  advance(duration);
  const finish = await board.finish(id, lap.inputs);
  advance(601000);
  assert.equal(await board.claim(finish.ticket, "A"), false);
});
test("only one name can claim a replay and typing time is excluded", async (t) => {
  const { board, advance } = fixture(t);
  const id = await board.start();
  advance(duration + 200);
  const finish = await board.finish(id, lap.inputs);
  assert.equal(finish.ms, duration);
  advance(12000);
  assert.equal(await board.claim(finish.ticket, "A"), true);
  assert.equal(await board.claim(finish.ticket, "B"), false);
  const copy = await board.start();
  advance(duration);
  assert.equal(await board.finish(copy, lap.inputs), null);
  assert.equal((await board.top()).length, 1);
  assert.equal((await board.top())[0].ms, duration);
});
test("SQLite retains the fastest time per player and returns five names", async (t) => {
  const { board, advance, dir } = fixture(t);
  for (const [name, seconds] of [
    ["A", 4],
    ["B", 3],
    ["C", 2],
    ["D", 1],
    ["a", 0],
    ["A", 6],
    ["E", 5],
    ["F", 7],
  ]) {
    const id = await board.start();
    advance(duration + seconds * 1000);
    const finish = await board.finish(
      id,
      "0".repeat(seconds * hz) + lap.inputs,
    );
    assert.ok(await board.claim(finish.ticket, name));
  }
  const read = leaderboard(dir);
  try {
    assert.deepEqual(
      (await read.top()).map((r) => [r.name, r.ms]),
      [
        ["a", duration],
        ["D", duration + 1000],
        ["C", duration + 2000],
        ["B", duration + 3000],
        ["E", duration + 5000],
      ],
    );
  } finally {
    read.close();
  }
});

test("minimum ranked time follows the circuit and standing start speed limit", () => {
  assert.ok(trackDistance > 230 && trackDistance < 231);
  assert.equal(minDistance, trackDistance * 0.85);
  assert.ok(minLapMs > 28000);
  assert.equal(verifyLap("1".repeat(minTicks - 1)), null);
  assert.ok(
    lap.distance >= lapCount * minDistance &&
      lap.distance <= (duration * topSpeed) / 1000,
  );
  assert.ok(lap.checkpoints > 0);
  const c = spawn(),
    run = startLap(c);
  for (let i = 1; i <= 2 * hz; i++) {
    const before = run.distance;
    stepLap(run, c, 1);
    assert.ok(
      run.distance - before <=
        Math.min(topSpeed, (i * acceleration) / hz) / hz + 1e-8,
    );
  }
});
test("a half-lap cut through the center earns no reset or finish distance", () => {
  const c = spawn(),
    run = startLap(c);
  for (const input of lap.inputs) {
    stepLap(run, c, parseInt(input, 32));
    if (run.progress >= length / 2) break;
  }
  const { progress, distance, checkpoints } = run;
  for (const point of [{ x: 0, z: 0 }, startLine]) {
    c.x = point.x;
    c.z = point.z;
    stepLap(run, c, 0);
    assert.equal(run.distance, distance);
    assert.equal(run.progress, progress);
    assert.equal(run.checkpoints, checkpoints);
    assert.equal(run.finished, false);
    assert.ok(run.recovered > 0);
  }
});
test("distance and ordered checkpoints are independently required at the line", () => {
  for (const missing of ["distance", "checkpoints"]) {
    const c = spawn(),
      run = startLap(c);
    for (const input of lap.inputs.slice(0, -1))
      stepLap(run, c, parseInt(input, 32));
    run[missing] = 0;
    stepLap(run, c, parseInt(lap.inputs.at(-1), 32));
    assert.equal(run.finished, false);
  }
});
test("extra travel near the finish cannot replace a full lap", () => {
  const c = spawn(),
    run = startLap(c);
  for (let i = 0; i < 100 * hz; i++) stepLap(run, c, i % (3 * hz) < hz ? 1 : 2);
  assert.ok(run.distance > trackDistance);
  assert.equal(run.finished, false);
  assert.equal(verifyLap(run.inputs), null);
});

test("lost database responses cannot duplicate starts, finishes or scores", async (t) => {
  const { dir } = fixture(t);
  const db = connect(dir);
  const board = leaderboard(dir, Date.now, db);
  t.after(() => board.close());
  await board.top();
  for (const method of ["batch", "execute"]) {
    const original = db[method].bind(db);
    let lose = true;
    db[method] = async (...args) => {
      const result = await original(...args);
      lose = !lose;
      if (!lose) throw new TypeError("fetch failed");
      return result;
    };
  }
  const id = await board.start(10000);
  const finish = await board.finish(id, lap.inputs, 10000 + duration);
  assert.equal(finish.ms, duration);
  assert.ok(await board.claim(finish.ticket, "Player", 11000 + duration));
  assert.equal(
    await board.claim(finish.ticket, "Other", 11000 + duration),
    false,
  );
  assert.deepEqual(await board.top(), [{ name: "Player", ms: duration }]);
});

test("slow initialization cannot shorten the server clock and concurrent claims have one winner", async (t) => {
  const { dir } = fixture(t);
  let time = 10000;
  const board = leaderboard(dir, () => time);
  t.after(() => board.close());
  const pending = board.start();
  time += duration;
  const id = await pending;
  const finishes = await Promise.all([
    board.finish(id, lap.inputs),
    board.finish(id, lap.inputs),
  ]);
  assert.equal(finishes.filter(Boolean).length, 1);
  const { ticket } = finishes.find(Boolean);
  const claims = await Promise.all(
    ["A", "B"].map((name) => board.claim(ticket, name)),
  );
  assert.equal(claims.filter(Boolean).length, 1);
  time += 601000;
  const retry = await board.start();
  time += duration;
  assert.equal(await board.finish(retry, lap.inputs), null);
});

test("one or two laps never rank and every crossing resets the gates", () => {
  const c = spawn(),
    run = startLap(c);
  const splits = [];
  for (const key of lap.inputs) {
    const before = run.completed;
    stepLap(run, c, parseInt(key, 32));
    if (before === run.completed) continue;
    splits.push(run.inputs.length);
    if (run.completed < 3) {
      assert.equal(run.finished, false);
      assert.equal(run.checkpoints, 0);
      assert.equal(run.lapStartDistance, run.distance);
      assert.equal(verifyLap(run.inputs), null);
    }
  }
  assert.equal(splits.length, 3);
  assert.equal(run.finished, true);
  assert.equal(verifyLap(run.inputs), duration);
});
