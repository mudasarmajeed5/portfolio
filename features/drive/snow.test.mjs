import test from "node:test";
import assert from "node:assert/strict";
import { snowCover } from "./snow.ts";
import { road } from "./town.ts";

test("snow collects at all four corners, away from the circuit", () => {
  for (const x of [-60, 60])
    for (const z of [-37, 37]) assert.equal(snowCover(x, z), 1);
  for (const { x, z } of road) assert.equal(snowCover(x, z), 0);
  assert.equal(snowCover(0, 0), 0);
});
