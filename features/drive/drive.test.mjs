import assert from "node:assert/strict";
import test from "node:test";
import { move, nearest } from "./drive.ts";

const center = { x: 500, y: 320 };
const bounds = { x: 1000, y: 640 };
const drive = (...keys) => move(center, new Set(keys), 1, bounds);

test("arrow keys and WASD give the same speed including diagonals", () => {
  assert.deepEqual(drive("w"), drive("arrowup"));
  assert.deepEqual(drive("w", "s"), center);
  const diagonal = drive("d", "w");
  assert.ok(
    Math.abs(Math.hypot(diagonal.x - center.x, diagonal.y - center.y) - 265) <
      0.001,
  );
});

test("the car remains inside the desktop when driving or resizing", () => {
  assert.deepEqual(move({ x: 4, y: 4 }, new Set(["w", "a"]), 1, bounds), {
    x: 30,
    y: 30,
  });
  assert.deepEqual(move(center, new Set(), 0, { x: 400, y: 240 }), {
    x: 370,
    y: 210,
  });
});

test("F only selects a nearby destination and prefers the closest one", () => {
  const stops = [
    { id: "experience", x: 56, y: 210 },
    { id: "contact", x: 56, y: 298 },
  ];
  assert.equal(nearest(center, stops), null);
  assert.equal(nearest({ x: 56, y: 253 }, stops).id, "experience");
  assert.equal(nearest({ x: 56, y: 255 }, stops).id, "contact");
});
