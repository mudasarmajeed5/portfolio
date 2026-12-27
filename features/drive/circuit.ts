import * as T from "three";
import { road } from "./town";
import { startLine } from "./race";

export const pavilion = { x: 13, z: -3 };
export function paintStart(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(startLine.x, startLine.z);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 14; j++) {
      ctx.fillStyle = (i + j) % 2 ? "#fff9e6" : "#252933";
      ctx.fillRect(i * 0.5 - 0.75, j * 0.5 - 3.5, 0.51, 0.51);
    }
  ctx.restore();
}

// Each strip follows the same sampled center line used by lap validation.
export function circuit(scene: T.Scene) {
  const group = new T.Group();
  const edges = new T.InstancedMesh(
    new T.BoxGeometry(0.26, 0.02, 0.96),
    new T.MeshBasicMaterial({ color: 0xffcb43 }),
    2 * (road.length - 1),
  );
  const arrow = new T.Shape();
  arrow.moveTo(-1.35, 0.65);
  arrow.lineTo(0, -0.12);
  arrow.lineTo(1.35, 0.65);
  arrow.lineTo(1.35, -0.02);
  arrow.lineTo(0, -0.82);
  arrow.lineTo(-1.35, -0.02);
  arrow.closePath();
  const arrows = new T.InstancedMesh(
    new T.ShapeGeometry(arrow).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffdf74, side: T.DoubleSide }),
    30,
  );
  const m = new T.Matrix4();
  let count = 0;
  road.slice(1).forEach((p, i) => {
    const a = road[i],
      angle = Math.atan2(p.x - a.x, p.z - a.z);
    for (const side of [-1, 1]) {
      m.makeRotationY(angle).setPosition(
        (p.x + a.x) / 2 + side * 3.64 * Math.cos(angle),
        0.045,
        (p.z + a.z) / 2 - side * 3.64 * Math.sin(angle),
      );
      edges.setMatrixAt(i * 2 + (side + 1) / 2, m);
    }
    if (i % 10 === 5)
      arrows.setMatrixAt(
        count++,
        m.makeRotationY(angle + Math.PI).setPosition(p.x, 0.055, p.z),
      );
  });
  group.add(edges, arrows);
  scene.add(group);
  return group;
}
