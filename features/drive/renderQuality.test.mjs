import test from "node:test";
import assert from "node:assert/strict";
import {
  renderingProfile,
  pixelRatio,
  adaptiveScale,
} from "./renderQuality.ts";

test("low memory and low core count independently select the light renderer", () => {
  for (const profile of [
    renderingProfile(4, 8, true),
    renderingProfile(8, 2, false),
  ]) {
    assert.equal(profile.light, true);
    assert.equal(profile.antialias, false);
    assert.equal(pixelRatio(profile, 390, 844, 3), 1);
    const ratio = pixelRatio(profile, 1920, 1080, 2);
    assert.ok(1920 * 1080 * ratio ** 2 <= 850001);
  }
  assert.equal(renderingProfile(8, undefined, false).antialias, true);
});
test("render scale responds to sustained load, ignores pauses and recovers", () => {
  const sample = adaptiveScale();
  const run = (frames, dt) => {
    let value;
    for (let i = 0; i < frames; i++) value = sample(dt);
    return value;
  };
  assert.equal(sample(5), 1);
  assert.equal(run(10, 0.05), 1);
  assert.equal(run(25, 0.05), 0.85);
  assert.equal(run(100, 0.05), 0.7);
  assert.equal(run(1800, 1 / 60), 1);
});

test("camera culling reuses batches and restores every instance on exit", async () => {
  const { sceneryBatches } = await import("./sceneryBatches.ts");
  const { Scene, BoxGeometry, MeshBasicMaterial, Matrix4 } =
    await import("three");
  const scene = new Scene();
  const items = [-60, 0, 60].map((x) => ({
    matrix: new Matrix4().makeTranslation(x, 0, 0),
    color: "white",
  }));
  const show = sceneryBatches(
    scene,
    [new BoxGeometry()],
    new MeshBasicMaterial(),
    [items],
  );
  const mesh = scene.children[0];
  show(0, 0, 100, 100);
  assert.equal(mesh.count, 3);
  show(0, 0, 18, 20);
  assert.equal(mesh.count, 1);
  const version = mesh.instanceMatrix.version;
  show(3, 0, 18, 20);
  assert.equal(mesh.instanceMatrix.version, version);
  show(55, 0, 18, 20);
  assert.equal(mesh.instanceMatrix.array[12], 60);
  show(0, 0, 100, 100);
  assert.equal(mesh.count, 3);
  assert.equal(scene.children.length, 1);
});
