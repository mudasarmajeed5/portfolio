import test from "node:test";
import assert from "node:assert/strict";
import {
  autoDrive,
  tourDirection,
  advance,
  spawn,
  road,
  closest,
  stops,
  surface,
  bays,
} from "./town.ts";
import { destinations } from "./drive.ts";
test("every stop has a paved entrance and the same six shortcuts", () => {
  assert.deepEqual(
    stops.map((s) => s.id),
    destinations,
  );
  for (const p of road) assert.equal(surface(p.x, p.z), 1);
  for (const b of bays) assert.equal(surface(b.x, b.z), 0.95);
  assert.equal(surface(0, 0, 6), 0.95);
  assert.equal(surface(12, 24), 0.4);
  assert.equal(surface(-26, -6), 0.7);
  assert.equal(surface(0, 16), 0.55);
  assert.equal(surface(0, 14), 0.75);
});
test("a moderate speed lap reaches all destinations without cutting the bends", () => {
  const c = spawn(),
    visited = new Set();
  for (let i = 0; i < 600; i++) {
    const distance = (p) => Math.hypot(c.x - p.x, c.z - p.z);
    const index = road.reduce(
      (best, p, j) => (distance(p) < distance(road[best]) ? j : best),
      0,
    );
    const p = road[(index + road.length - 7) % (road.length - 1)];
    const delta = Math.sin(Math.atan2(p.x - c.x, c.z - p.z) - c.yaw);
    const key = Math.abs(delta) < 0.045 ? "" : delta < 0 ? "a" : "d";
    advance(c, new Set([key, c.v < 10 ? "w" : ""]), 0.05, []);
    assert.ok(closest(c.x, c.z).d < 2);
    for (const s of stops) if (distance(s) < 4) visited.add(s.id);
  }
  assert.deepEqual(visited, new Set(destinations));
});
test("cross grass, reverse to asphalt and stop under handbrake", () => {
  const c = spawn();
  c.yaw = Math.PI;
  advance(c, new Set(["w"]), 1.8, []);
  assert.ok(c.grip < 0.65);
  advance(c, new Set(["s"]), 1.1, []);
  assert.ok(c.v < 0);
  for (let i = 0; i < 85 && c.z > 9; i++) advance(c, new Set(["s"]), 0.05, []);
  assert.equal(surface(c.x, c.z), 1);
  advance(c, new Set(["w", " "]), 1, []);
  assert.equal(c.v, 0);
});
test("a wall stops forward travel and allows reversing away", () => {
  const c = spawn(),
    walls = [{ x: 6, z: 8, w: 2, h: 8 }];
  advance(c, new Set(["w"]), 2, walls);
  assert.equal(c.x, 4);
  advance(c, new Set(["s"]), 0.7, walls);
  assert.ok(c.x < 3);
});

test("steering buttons turn in opposite directions and release to center", () => {
  const left = spawn(),
    right = spawn();
  advance(left, new Set(["w", "a"]), 0.5, []);
  advance(right, new Set(["w", "d"]), 0.5, []);
  assert.ok(left.yaw < Math.PI / 2 && right.yaw > Math.PI / 2);
  advance(left, new Set(["w"]), 0.5, []);
  assert.ok(Math.abs(left.turn) < 0.001);
});

test("auto drive follows either direction, slowing at all six stops", () => {
  for (const direction of [1, -1]) {
    const c = spawn();
    c.yaw *= -direction;
    assert.equal(tourDirection(c), direction);
    const seen = new Set();
    for (let i = 0; i < 850; i++) {
      autoDrive(c, direction, 0.05, []);
      assert.ok(closest(c.x, c.z).d < 1);
      for (const s of stops)
        if (Math.hypot(c.x - s.x, c.z - s.z) < 3 && c.v < 5) seen.add(s.id);
    }
    assert.deepEqual(seen, new Set(destinations));
  }
});
