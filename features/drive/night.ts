import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function nightAmount(seconds: number, override: boolean | null = null) {
  return override === null
    ? T.MathUtils.smoothstep(seconds, 120, 128)
    : Number(override);
}

export type TownLights = {
  windows: T.Matrix4[];
  porches: T.Vector3[];
  trees: T.Vector3[];
};

// Bake static light pools once so the street doesn't need a light per pole.
export function streetLights(
  scene: T.Scene,
  lamps: T.Vector3[],
  ground: T.MeshStandardMaterial | T.MeshLambertMaterial,
  { windows, porches, trees }: TownLights,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.scale(3, 3);
  const bulbs = new T.InstancedMesh(
    new RoundedBoxGeometry(0.62, 0.8, 0.62, 1, 0.06),
    new T.MeshStandardMaterial({ color: 0xfff0cb, emissive: 0xffce6b }),
    lamps.length,
  );
  const glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  const g = glow.getContext("2d")!;
  const halo = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, "#fff9ca");
  halo.addColorStop(0.2, "#ffb83f99");
  halo.addColorStop(0.48, "#ff982b36");
  halo.addColorStop(1, "#ff982b00");
  g.fillStyle = halo;
  g.fillRect(0, 0, 128, 128);
  const points = [...porches, ...trees];
  const panes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      color: 0xffda84,
      transparent: true,
      depthWrite: false,
    }),
    windows.length,
  );
  windows.forEach((transform, i) => {
    panes.setMatrixAt(i, transform);
    panes.setColorAt(i, new T.Color(i % 3 === 0 ? 0xffbd80 : 0xfff8e2));
  });
  const lights = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xfff1b8,
      transparent: true,
      depthWrite: false,
    }),
    points.length,
  );
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(5, 5),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(glow),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    lamps.length + points.length,
  );
  const matrix = new T.Matrix4();
  lamps.forEach(({ x, z }, i) => {
    const pool = ctx.createRadialGradient(x, z, 0, x, z, 8);
    pool.addColorStop(0, "#ffb252");
    pool.addColorStop(0.4, "#c6843b");
    pool.addColorStop(1, "#ff9e3800");
    ctx.fillStyle = pool;
    ctx.fillRect(x - 8, z - 8, 16, 16);
    bulbs.setMatrixAt(i, matrix.makeTranslation(x, 4.2, z));
    halos.setMatrixAt(
      i,
      matrix.makeRotationX(-Math.atan2(4, 3)).setPosition(x, 4.55, z + 0.3),
    );
  });
  points.forEach(({ x, y, z }, i) => {
    const porch = i < porches.length;
    const size = porch ? 0.23 : 0.105;
    lights.setMatrixAt(
      i,
      matrix.makeScale(size, size, size).setPosition(x, y, z),
    );
    const scale = porch ? 1.1 : 0.45;
    halos.setMatrixAt(
      lamps.length + i,
      matrix
        .makeRotationX(-Math.atan2(4, 3))
        .scale(new T.Vector3(scale, scale, scale))
        .setPosition(x, y + size, z + size),
    );
    if (!porch && (i - porches.length) % 6 !== 0) return;
    const radius = porch ? 6 : 3.6;
    const pool = ctx.createRadialGradient(x, z, 0, x, z, radius);
    pool.addColorStop(0, porch ? "#ffb352" : "#ba823d");
    pool.addColorStop(1, "#ff982b00");
    ctx.fillStyle = pool;
    ctx.fillRect(x - radius, z - radius, 2 * radius, 2 * radius);
  });
  scene.add(bulbs, halos, panes, lights);
  ground.lightMap = new T.CanvasTexture(canvas);
  return (level: number) => {
    const power = T.MathUtils.smoothstep(level, 0.25, 0.88);
    ground.lightMapIntensity = power * 3.5;
    bulbs.material.emissiveIntensity = power * 2;
    panes.visible = lights.visible = halos.visible = power > 0;
    panes.material.opacity = lights.material.opacity = power;
    halos.material.opacity = power;
  };
}

export function lighting(
  scene: T.Scene,
  sun: T.DirectionalLight,
  vehicle: T.Group,
  street: (level: number) => void,
) {
  const sky = new T.HemisphereLight();
  scene.add(sky);
  const day = new T.Color(0xfffaff),
    night = new T.Color(0x829de5);
  const grass = new T.Color(0xbdc69a),
    shade = new T.Color(0x575e96);
  const daylight = new T.Color(0xffedd0),
    moon = new T.Color(0x779bff);
  const background = new T.Color();
  scene.background = background;
  const meadow = new T.Color(0x9bbe78),
    dusk = new T.Color(0x233252);
  const beam = new T.SpotLight(0xffedbc, 0, 13, 0.52, 0.85, 1.2);
  beam.position.set(0, 1.1, -1.95);
  beam.target.position.set(0, 0, -7);
  vehicle.add(beam, beam.target);
  let previous = -1;
  return (level: number) => {
    if (level === previous) return;
    previous = level;
    background.lerpColors(meadow, dusk, level);
    sky.color.lerpColors(day, night, level);
    sky.groundColor.lerpColors(grass, shade, level);
    sky.intensity = 1.75 - level * 1.04;
    sun.color.lerpColors(daylight, moon, level);
    sun.intensity = 2.15 - level * 1.6;
    beam.intensity = level * 78;
    street(level);
  };
}
