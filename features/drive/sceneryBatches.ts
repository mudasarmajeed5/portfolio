import * as T from "three";

type Instance = { matrix: T.Matrix4; color: string };

// Each shape stays in one draw call. Keep a margin beyond the camera so we
// only have to refresh the visible instances after several units of travel.
export function sceneryBatches(
  scene: T.Scene,
  shapes: T.BufferGeometry[],
  material: T.Material,
  batches: Instance[][],
) {
  const groups = batches.map((items, k) => {
    const mesh = new T.InstancedMesh(shapes[k], material, items.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    const colors = items.map((item) => new T.Color(item.color));
    return (left: number, right: number, back: number, front: number) => {
      let count = 0;
      for (let i = 0; i < items.length; i++) {
        const matrix = items[i].matrix;
        const x = matrix.elements[12],
          z = matrix.elements[14];
        if (x < left || x > right || z < back || z > front) continue;
        mesh.setMatrixAt(count, matrix);
        mesh.setColorAt(count, colors[i]);
        count++;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
  });
  let left = Infinity,
    right = -Infinity,
    back = Infinity,
    front = -Infinity;
  return (x: number, z: number, halfWidth: number, halfDepth: number) => {
    if (
      Math.abs(x - halfWidth - left) < 6 &&
      Math.abs(x + halfWidth - right) < 6 &&
      Math.abs(z - halfDepth - back) < 6 &&
      Math.abs(z + halfDepth - front) < 6
    )
      return;
    left = x - halfWidth;
    right = x + halfWidth;
    back = z - halfDepth;
    front = z + halfDepth;
    // Allow for the bridge, tall buildings, and the angled camera.
    for (const update of groups)
      update(left - 15, right + 15, back - 16, front + 22);
  };
}
