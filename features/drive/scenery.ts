import { paintSnow, snowCover } from "./snow";
import { paintStart, pavilion } from "./circuit";
import { streetLights, type TownLights } from "./night";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  road,
  path,
  lanes,
  closest,
  bays,
  bay,
  pond,
  type Solid,
} from "./town";

// Low rolling hills beyond the level streets.
export function elevation(x: number, z: number) {
  const edge = Math.max(0, Math.abs(z) - 37, Math.abs(x) - 60);
  return (
    Math.min(1, (edge * edge) / 64) *
    (1.8 + Math.sin(x * 0.24) * Math.cos(z * 0.18))
  );
}
export function scenery(scene: T.Scene, focus: T.Vector3) {
  let seed = 427;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const g = canvas.getContext("2d")!;
  g.translate(1024, 1024);
  g.scale(12, 12);
  function oval(x: number, z: number, w: number, h: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, z, w, h, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = "#98bc79";
  g.fillRect(-86, -86, 172, 172);
  for (let i = 0; i < 2800; i++)
    oval(
      rand() * 166 - 83,
      rand() * 140 - 70,
      rand() * 5,
      rand() * 4,
      rand() < 0.5 ? "#e3d68020" : "#397d6220",
    );
  paintSnow(g);
  oval(22, 24, 12.5, 8.75, "#e8cc94");
  oval(22, 24, 10, 7, "#7fcac1");
  oval(22, 24, 9, 6, "#56a8ac");
  for (let i = 0; i < 80; i++)
    oval(
      22 + rand() * 16 - 8,
      24 + rand() * 7 - 3.5,
      rand() * 0.65,
      0.06,
      "#b3eee5",
    );
  g.beginPath();
  path.forEach(([x, z]) => g.lineTo(x, z));
  g.strokeStyle = "#c89e6c";
  g.lineWidth = 2;
  g.stroke();
  for (const { x, z, w, h } of lanes) {
    g.fillStyle = "#b9b7ae";
    g.fillRect(x - w / 2, z - h / 2, w, h);
  }
  g.beginPath();
  road.forEach((p) => g.lineTo(p.x, p.z));
  g.closePath();
  function stripe(width: number, color: string) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  stripe(13, "#bbaf90");
  stripe(11.2, "#d7d0bc");
  stripe(8.4, "#eee6d2");
  for (const { x, z, w, h } of bays) {
    g.fillStyle = "#b9b7ae";
    g.fillRect(x - w / 2, z - h / 2, w, h);
    for (const n of [-3, 0, 3]) {
      g.fillStyle = "#fff8df";
      if (w > h) g.fillRect(x + n, z - 2.8, 0.13, 3);
      else g.fillRect(x - 2.8, z + n, 3, 0.13);
    }
  }
  stripe(8, "#485057");
  stripe(7.42, "#faf2db");
  stripe(7.15, "#485057");
  g.setLineDash([1.8, 1.65]);
  stripe(0.16, "#ffe4a3");
  g.setLineDash([]);
  for (let i = 0; i < 140000; i++) {
    g.fillStyle = rand() < 0.5 ? "#ffffff20" : "#14202318";
    g.fillRect(rand() * 136 - 68, rand() * 90 - 45, 0.09, 0.1);
  }
  paintStart(g);
  const solids: Solid[] = [];
  const block = (x: number, z: number, w: number, h: number) =>
    solids.push({ x, z, w, h });
  const shapes = [
    new T.BoxGeometry(),
    new T.IcosahedronGeometry(0.5, 0),
    new T.ConeGeometry(0.5, 1, 8),
    new T.CylinderGeometry(0.5, 0.5, 1, 16),
    new RoundedBoxGeometry(1, 1, 1, 1, 0.08),
  ];
  const batches = shapes.map(
    () => [] as { matrix: T.Matrix4; color: string }[],
  );
  const dummy = new T.Object3D();
  function put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    k = 0,
    angle = 0,
    tilt = 0,
  ) {
    dummy.position.set(x, y + h / 2 + elevation(x, z), z);
    dummy.rotation.set(tilt, angle, 0, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches[k].push({ matrix: dummy.matrix.clone(), color });
  }
  function shade(x: number, z: number, r: number) {
    const gradient = g.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, "#162e38aa");
    gradient.addColorStop(1, "#20371700");
    g.fillStyle = gradient;
    g.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  const wood = "#955d3c",
    iron = "#344858",
    cream = "#fff0cb",
    glass = "#38637a",
    red = "#cb5537";
  road.slice(1).forEach((p, i) => {
    const a = road[i],
      angle = Math.atan2(p.x - a.x, p.z - a.z);
    for (const sign of [-1, 1]) {
      const x = p.x + sign * 4.1 * Math.cos(angle),
        z = p.z - sign * 4.1 * Math.sin(angle);
      if (!bay(x, z)) put(x, 0, z, 0.24, 0.14, 0.86, "#d2cdbf", 0, angle);
      if (i % 2 === 0 && !bay(x, z)) {
        g.fillStyle = "#857e743f";
        g.save();
        g.translate(x, z);
        g.rotate(-angle);
        g.fillRect(sign * 0.1, 0, sign * 1.45, 0.065);
        g.restore();
      }
    }
    if ([22, 88, 151, 224].includes(i)) {
      g.save();
      g.translate(p.x, p.z);
      g.rotate(-angle);
      g.fillStyle = "#fff5dc";
      g.beginPath();
      g.moveTo(1.9, -1.35);
      g.lineTo(2.65, -0.3);
      g.lineTo(2.1, -0.3);
      g.lineTo(2.1, 1);
      g.lineTo(1.7, 1);
      g.lineTo(1.7, -0.3);
      g.lineTo(1.15, -0.3);
      g.fill();
      g.restore();
    }
  });
  const accents: TownLights = { windows: [], porches: [], trees: [] };
  let treeIndex = 0;
  function tree(x: number, z: number, r: number, pine = false) {
    // A short garland on selected trees. Preserve the seeded scenery layout.
    if (treeIndex++ % 4 === 0 || (pine && closest(x, z).d < 12)) {
      for (let i = 0; i < 6; i++) {
        const angle = i * 2.4;
        const radius = r * (0.86 - i * 0.065);
        accents.trees.push(
          new T.Vector3(
            x + Math.cos(angle) * radius,
            elevation(x, z) + r * (0.87 + i * 0.29),
            z + Math.sin(angle) * radius,
          ),
        );
      }
    }
    shade(x, z, r * 1.25);
    block(x, z, 0.55, 0.55);
    put(x, 0, z, 0.45, r * 1.6, 0.45, wood, 3);
    const green = ["#47845a", "#589352", "#81a643", "#317864", "#e39a39"][
      Math.floor(rand() * 5)
    ];
    const frost = snowCover(x, z);
    for (let i = 0; i < 3; i++) {
      const tx = x + (pine ? 0 : (rand() - 0.5) * r);
      const tz = z + (pine ? 0 : (rand() - 0.5) * r);
      put(
        tx,
        r * (0.52 + i * 0.52),
        tz,
        r * (1.8 - i * 0.32),
        r * 1.7,
        r * (1.8 - i * 0.32),
        pine ? "#30705a" : green,
        pine ? 2 : 1,
      );
      if (frost > 0.15 && (pine || i === 2)) {
        const w = r * (1.8 - i * 0.32) * (0.62 + frost * 0.34);
        put(
          tx,
          r * (pine ? 1.05 + i * 0.52 : 2.48),
          tz,
          w,
          r * (pine ? 1.27 : 0.9),
          w,
          "#edf8ff",
          pine ? 2 : 1,
        );
      }
    }
    for (let i = 0; i < 14; i++)
      oval(x + rand() * 4 - 2, z + rand() * 4 - 2, 0.15, 0.07, "#b3883d");
  }
  function mail(x: number, z: number) {
    put(x, 0, z, 0.19, 1.4, 0.19, wood);
    put(x, 1.3, z, 0.85, 0.65, 1.1, red, 4);
    put(x, 1.65, z + 0.56, 0.55, 0.12, 0.06, iron);
  }
  function house(x: number, z: number, index: number) {
    const h = [4, 8, 4, 4, 4, 3][index] ?? 3;
    const color =
      ["#e3ab50", "#7799ac", red, cream, "#54a69c"][index] ?? "#eed197";
    shade(x, z, 8);
    block(x, z, 8, 5);
    put(x, 0, z, 8, h, 5, color, 4);
    accents.porches.push(
      new T.Vector3(
        x,
        index === 4 ? 3.75 : index === 0 ? 3.32 : 2.75,
        z + (index === 4 ? 3.6 : 3),
      ),
    );
    for (let y = 0.8; y < h - 1; y += 2) {
      put(x, y, z, 8.12, 1.3, 5.12, glass);
      for (const side of [-1, 1]) {
        accents.windows.push(
          new T.Matrix4()
            .makeScale(0.035, 1.08, 3.8)
            .setPosition(x + side * 4.07, y + 0.65, z),
        );
        if (index !== 4 && !(index === 0 && y < 2))
          accents.windows.push(
            new T.Matrix4()
              .makeScale(1.65, 1.1, 0.035)
              .setPosition(x + side * 2, y + 0.65, z + 2.58),
          );
      }
      for (let j = -3; j <= 3; j += 2)
        put(x + j, y, z + 0.1, 0.22, 1.4, 5.12, cream);
    }
    put(x, h, z, 8.6, 0.4, 5.5, cream);
    put(x, h + 0.4, z, 8, 0.15, 5, iron);
    put(x, 0, z + 2.6, 1.6, 2.6, 0.3, iron);
    if (index === 0) {
      put(x, 0, z + 2.7, 5, 3, 0.25, iron);
      for (let i = 0; i < 6; i++)
        put(x, 0.1 + i * 0.46, z + 2.85, 4.5, 0.38, 0.1, "#b6c4c3");
      for (const a of [-3, 3]) put(x + a, 0, z + 4, 0.7, 1, 0.7, "#ff7927", 2);
    } else if (index === 4) {
      for (let j = -3; j <= 3; j += 2) {
        put(x + j, 0, z + 2.85, 1.65, 3.5, 1, iron);
        for (let i = 0; i < 6; i++) {
          put(x + j, 0.3 + i * 0.5, z + 3.38, 1.4, 0.33, 0.08, "#142f41");
          put(
            x + j - 0.45,
            0.4 + i * 0.5,
            z + 3.44,
            0.25,
            0.12,
            0.08,
            "#6cffdf",
          );
        }
      }
    } else if (index === 1 || index === 3) {
      put(x - 2, h + 0.55, z, 2, 1, 2, cream);
      put(x + 1.7, h + 0.55, z, 3, 0.25, 3, glass);
    } else {
      for (const sign of [-1, 1])
        put(
          x,
          h + 0.85,
          z + sign * 1.4,
          8.8,
          0.38,
          3.45,
          index === 2 ? iron : red,
          0,
          0,
          sign * 0.52,
        );
      put(x + 2, h, z, 1, 2.6, 1, wood);
    }
    if (index >= 2 && index !== 4) mail(x + 3, z + 3.6);
    if (index === 2) {
      put(x, 3, z + 2.7, 3, 0.84, 0.18, cream);
      put(x, 3.3, z + 2.8, 2, 0.14, 0.1, red);
    }
  }
  {
    house(-51, -17, 0);
    house(-51, 1, 1);
    house(-51, 19, 2);
    house(-10, -34, 3);
    house(34, -23, 4);
    // Fountain and paved square
    oval(0, -3, 6, 5, "#decdb1");
    block(0, -3, 5, 5);
    for (const [y, r, h, color] of [
      [0, 6, 0.6, cream],
      [0.6, 5.4, 0.1, "#4badbd"],
      [0.7, 1, 2, cream],
      [2.7, 3, 0.4, cream],
      [3.1, 2.6, 0.1, "#75dadb"],
    ] as const)
      put(0, y, -3, r, h, r, color, 3);
    put(0, 3.2, -3, 0.5, 1.7, 0.5, "#b0eceb", 3);
  }
  // Trackside pavilion, striped awning, flag and play area
  const { x: pit, z: stand } = pavilion;
  shade(pit, stand, 6);
  block(pit, stand, 7, 4);
  put(pit, 0, stand, 7, 3, 4, cream, 4);
  put(pit, 1, stand + 0.12, 7.1, 1.55, 4.1, glass);
  put(pit, 3, stand, 8, 0.45, 5, iron);
  for (let i = -3; i <= 3; i++)
    put(
      pit + i,
      2.65,
      stand + 2.35,
      1,
      0.26,
      1.55,
      i % 2 ? red : cream,
      0,
      0,
      0.24,
    );
  put(pit - 3, 3, stand, 0.14, 3, 0.14, iron);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++)
      put(
        pit - 2.75 + i * 0.5,
        4.5 + j * 0.5,
        stand,
        0.5,
        0.5,
        0.1,
        (i + j) % 2 ? cream : iron,
      );
  oval(22, -2, 4.8, 3.8, "#dfbc82");
  for (const x of [20, 24])
    for (const sign of [-1, 1])
      put(x, 0, -2 + sign * 0.7, 0.23, 3.5, 0.23, red, 0, 0, -sign * 0.4);
  put(22, 3.32, -2, 4.6, 0.28, 0.3, red);
  for (const x of [21, 23]) {
    for (const side of [-0.48, 0.48])
      put(x + side, 0.78, -2, 0.07, 2.55, 0.07, iron);
    put(x, 0.65, -2, 1.2, 0.18, 0.75, wood);
  }
  block(22, -2, 4, 2);
  for (const x of [-5, 5]) {
    put(x, 0.6, -3, 1, 0.25, 3, wood);
    put(x, 0.65, -3, 0.2, 1.1, 3, wood);
    for (const z of [-4, -2]) put(x, 0, z, 0.5, 0.6, 0.2, iron);
  }
  for (const x of [-17, -14, -6, -3])
    for (let i = 0; i < 6; i++)
      put(
        x + rand(),
        0,
        -32 + rand() * 3,
        1,
        1,
        1,
        i % 2 ? "#619552" : "#ea8468",
        1,
      );
  for (const x of [4, 40, 54]) {
    house(x, 26, 6);
    for (let i = -5; i <= 5; i++) put(x + i, 0, 31, 0.48, 1.4, 0.18, cream);
    put(x, 0.7, 31, 11, 0.23, 0.14, wood);
  }
  for (let i = -9; i <= 9; i++) {
    put(22, 0.06, 24 + i, 3.4, 0.23, 0.94, "#b68150");
    if (Math.abs(i) < 8)
      for (const x of [20.4, 23.6]) put(x, 0.28, 24 + i, 0.14, 1, 0.14, wood);
  }
  for (const x of [20.4, 23.6]) put(x, 1.25, 24, 0.24, 0.18, 15, wood);
  for (let i = -9; i <= 9; i++) {
    const depth = 6.7 * Math.sqrt(1 - (i * i) / 100);
    if (Math.abs(i) > 2) block(22 + i, 24, 1, depth * 2);
  }
  // Cemetery gate and masonry
  for (let i = -31; i <= -14; i++) {
    put(i, 0, -15, 0.97, 1, 0.65, "#838b80", 4);
    if (Math.abs(i + 23) > 2) put(i, 0, -1, 0.97, 1, 0.65, "#929986", 4);
    else
      for (let j = 0; j < 3; j++) put(i + j * 0.32, 0, -1, 0.11, 2, 0.11, iron);
  }
  for (const x of [-31, -14]) {
    put(x, 0, -8, 0.6, 1, 14, "#989e92");
    block(x, -8, 0.6, 14);
  }
  for (const z of [-12, -4])
    for (const x of [-28, -25, -22, -19, -16]) {
      put(x, 0, z, 1.5, 0.35, 1, "#737e79");
      put(x, 0.28, z, 1.1, 1 + rand(), 0.5, "#bfc3ae", 4);
    }
  for (const x of [-32, -13])
    for (const z of [-14, -6, -1]) tree(x, z, 2.5, true);
  const lamps: T.Vector3[] = [];
  for (let i = 0; i < 23; i++) {
    const p = road[i * 13],
      b = road[i * 13 + 1],
      a = Math.atan2(b.x - p.x, b.z - p.z),
      x = p.x + 5.25 * Math.cos(a),
      z = p.z - 5.25 * Math.sin(a);
    if (bay(x, z)) continue;
    put(x, 0, z, 0.16, 3.8, 0.16, iron);
    lamps.push(new T.Vector3(x, 4.2, z));
    put(x, 4.6, z, 0.9, 0.4, 0.9, iron, 2);
  }
  block(30, 14, 9, 0.2);
  block(-22.5, -15, 18, 0.6);
  block(-22.5, -1, 18, 0.6);
  for (let i = 0; i < 9; i++) {
    put(26 + i, 0, 14, 0.18, 0.9, 0.18, iron);
    put(26 + i, 0.6, 14, 1, 0.3, 0.16, "#bbc3c5");
  }
  for (let i = 0; i < 2300; i++) {
    const x = rand() * 154 - 77,
      z = rand() * 108 - 54;
    if (
      (x > 7 && x < 28 && z > -7 && z < 4) ||
      closest(x, z).d < 6.6 ||
      pond(x, z) < 1.3 ||
      bay(x, z) ||
      solids.some(
        (s) =>
          Math.abs(x - s.x) < s.w / 2 + 1.8 &&
          Math.abs(z - s.z) < s.h / 2 + 1.8,
      ) ||
      (x > -33 && x < 8 && z < 1 && z > -17)
    )
      continue;
    if (i < 440) tree(x, z, 1.25 + rand() * 1.5, rand() < 0.32);
    else if (i < 820)
      put(x, 0, z, 1.7, 0.5 + rand(), 1.3, i % 5 ? "#659243" : "#929780", 1);
    else
      for (let j = 0; j < 3; j++)
        put(
          x + rand(),
          0,
          z + rand(),
          0.23,
          0.18 + rand() * 0.35,
          0.23,
          j ? "#729643" : i % 2 ? "#fff2b2" : "#ffab62",
          2,
        );
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const terrain = new T.PlaneGeometry(2048 / 12, 2048 / 12, 128, 128);
  const vertices = terrain.attributes.position;
  for (let i = 0; i < vertices.count; i++)
    vertices.setZ(i, elevation(vertices.getX(i), -vertices.getY(i)));
  terrain.computeVertexNormals();
  const ground = new T.Mesh(terrain, new T.MeshStandardMaterial({ map }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const material = new T.MeshStandardMaterial({ roughness: 0.84 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.car = { value: focus };
    shader.fragmentShader =
      "uniform vec3 car;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `if(vViewPosition.z < car.z-1.6 && length(vViewPosition.xy-car.xy) < 2.4 && mod(gl_FragCoord.x+gl_FragCoord.y,3.)<2.) discard;
#include <opaque_fragment>`,
      );
  };
  batches.forEach((items, k) => {
    const group = new T.InstancedMesh(shapes[k], material, items.length);
    items.forEach(({ matrix, color }, i) => {
      group.setMatrixAt(i, matrix);
      group.setColorAt(i, new T.Color(color));
    });
    group.castShadow = group.receiveShadow = true;
    scene.add(group);
  });
  return {
    solids,
    street: streetLights(scene, lamps, ground.material, accents),
  };
}
