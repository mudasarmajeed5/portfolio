import test from "node:test";
import assert from "node:assert/strict";
import { DirectionalLight, Group, Scene } from "three";
import { lighting, nightAmount } from "./night.ts";

test("night fades in after a minute of driving", () => {
  assert.equal(nightAmount(0), 0);
  assert.equal(nightAmount(60), 0);
  assert.equal(nightAmount(64), 0.5);
  assert.equal(nightAmount(68), 1);
  assert.equal(nightAmount(3600), 1);
});

test("night lights follow the vehicle and switch off when the drive ends", () => {
  const vehicle = new Group();
  const sun = new DirectionalLight();
  const street = [];
  const update = lighting(new Scene(), sun, vehicle, (level) =>
    street.push(level),
  );
  update(0);
  const day = sun.intensity;
  const beam = vehicle.children.find((child) => child.isSpotLight);
  assert.equal(beam.intensity, 0);
  assert.equal(beam.target.parent, vehicle);
  update(1);
  assert.ok(sun.intensity < day);
  assert.ok(beam.intensity > 0);
  update(0);
  assert.equal(beam.intensity, 0);
  assert.equal(sun.intensity, day);
  assert.deepEqual(street, [0, 1, 0]);
});
