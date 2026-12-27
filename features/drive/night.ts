import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function nightAmount(seconds: number) {
  return T.MathUtils.smoothstep(seconds, 60, 68);
}

// Bake static light pools once so the street doesn't need a light per pole.
export function streetLights(
  scene: T.Scene,
  lamps: T.Vector3[],
  ground: T.MeshStandardMaterial,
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
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(5, 5),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(glow),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    lamps.length,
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
  scene.add(bulbs, halos);
  ground.lightMap = new T.CanvasTexture(canvas);
  return (level: number) => {
    const power = T.MathUtils.smoothstep(level, 0.25, 0.88);
    ground.lightMapIntensity = power * 3.5;
    bulbs.material.emissiveIntensity = power * 2;
    halos.visible = power > 0;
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
