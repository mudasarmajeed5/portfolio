import {
  pixelRatio,
  adaptiveScale,
  type renderingProfile,
} from "./renderQuality";
import { circuit, pavilion } from "./circuit";
import { lighting } from "./night";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { scenery } from "./scenery";
import { stops, type Car } from "./town";
export function world(
  canvas: HTMLCanvasElement,
  icons: HTMLElement,
  hit: HTMLButtonElement,
  sign: HTMLButtonElement,
  profile: ReturnType<typeof renderingProfile>,
) {
  const { light, antialias } = profile;
  const quality = adaptiveScale();
  const renderer = new T.WebGLRenderer({ canvas, antialias });
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);

  const sun = new T.DirectionalLight(0xffedd0, 2.15);
  sun.position.set(-45, 75, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(antialias ? 2048 : 1024);
  Object.assign(sun.shadow.camera, {
    left: -78,
    right: 78,
    top: 68,
    bottom: -68,
    far: 200,
  });
  sun.shadow.normalBias = 0.07;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 3;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun);
  const focus = new T.Vector3(),
    { solids, street, showScenery } = scenery(scene, focus, light);
  const track = circuit(scene);
  const vehicle = new T.Group(),
    body = new T.Group();
  vehicle.add(body);
  scene.add(vehicle);
  const illuminate = lighting(scene, sun, vehicle, street);
  const box = new RoundedBoxGeometry(1, 1, 1, light ? 1 : 2, 0.16);
  const gold = "#ffb319",
    dark = "#192735";
  const paint = new T.MeshStandardMaterial({
    color: gold,
    emissive: gold,
    emissiveIntensity: 0,
  });
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    const m = new T.Mesh(
      box,
      color === gold ? paint : new T.MeshStandardMaterial({ color }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    body.add(m);
    return m;
  }
  part(0, 0.66, 0, 2, 0.89, 3.85, gold);
  part(0, 1.14, 0.15, 1.76, 0.86, 2.28, "#214158");
  part(0, 1.56, 0.2, 1.59, 0.18, 1.39, gold);
  const wheels: T.Mesh[] = [],
    brakes: ReturnType<typeof part>[] = [],
    reverse: ReturnType<typeof part>[] = [];
  for (const sign of [-1, 1]) {
    for (const [y, z, d] of [
      [1.66, 0.2, 1.15],
      [1.11, -1.43, 0.75],
      [1.11, 1.6, 0.43],
    ])
      part(sign * 0.16, y, z, 0.17, 0.03, d, dark);
    part(sign * 1.04, 1, -0.69, 0.31, 0.2, 0.29, gold);
    part(
      sign * 0.63,
      0.78,
      -1.89,
      0.48,
      0.29,
      0.14,
      "#ffffdd",
    ).material.emissive.set("#ffeeaa");
    brakes.push(part(sign * 0.66, 0.78, 1.89, 0.46, 0.3, 0.13, "#b72c21"));
    reverse.push(part(sign * 0.33, 0.78, 1.91, 0.15, 0.21, 0.12, "#606570"));
    for (const z of [-1.2, 1.2]) {
      const wheel = new T.Mesh(
        new T.CylinderGeometry(0.43, 0.43, 0.34, 16).rotateZ(Math.PI / 2),
        new T.MeshStandardMaterial({ color: "#182029" }),
      );
      wheel.position.set(sign * 0.96, 0.44, z);
      vehicle.add(wheel);
      wheels.push(wheel);
      const hub = part(sign * 0.18, 0, 0, 0.04, 0.55, 0.12, "#bec5c8");
      wheel.add(hub);
    }
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({
      color: 0x172012,
      transparent: true,
      opacity: 0.38,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.35, 2.28, 1);
  shadow.position.y = 0.04;
  vehicle.add(shadow);
  const traceShape = new T.BoxGeometry();
  const traces = Array.from({ length: light ? 16 : 54 }, () => {
    const p = new T.Mesh(
      traceShape,
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    );
    scene.add(p);
    p.visible = false;
    return p;
  });
  let tick = 0,
    index = 0,
    cx = 0,
    cz = 0,
    scale = 0,
    width = 0,
    height = 0;
  const touch = matchMedia("(pointer:coarse)");
  const buttons = Array.from(
    icons.querySelectorAll<HTMLElement>("[data-stop]"),
  );
  let idle = 0,
    lastNight = -1;
  function draw(
    c: Car,
    driving: boolean,
    dt: number,
    reduced: boolean,
    night: number,
    racing: boolean,
  ) {
    const parked =
      driving &&
      !racing &&
      !c.v &&
      Math.abs(c.side) < 0.001 &&
      Math.abs(c.turn) < 0.001 &&
      !c.brake;
    // Physics and input still run every tick. Let the camera and traces settle
    // before skipping identical parked frames.
    idle =
      parked &&
      dt > 0 &&
      night === lastNight &&
      width === innerWidth &&
      height === innerHeight
        ? idle + dt
        : 0;
    lastNight = night;
    if (idle > 2) return;
    track.visible = racing;
    illuminate(night);
    paint.emissiveIntensity = night * 0.29;
    const w = innerWidth,
      h = innerHeight;
    const ratio =
      pixelRatio(profile, w, h, devicePixelRatio) *
      (driving ? quality(parked ? 0 : dt) : 1);
    if (width !== w || height !== h || ratio !== renderer.getPixelRatio()) {
      if (width !== w || height !== h) scale = 0;
      width = w;
      height = h;
      renderer.setDrawingBufferSize(w, h, ratio);
    }
    const zoom = driving
      ? Math.min(w / 34, h / 32, 26) / (1 + Math.abs(c.v) * 0.009)
      : w < 760 || h <= 620
        ? Math.max(w / 128, h / 84)
        : Math.min(w / 128, (h - 150) / 74);
    const ease = !driving || !scale || reduced ? 1 : 1 - Math.exp(-6 * dt);
    scale += (Math.max(1, zoom) - scale) * ease;
    cx += ((driving ? c.x + Math.sin(c.yaw) * c.v * 0.26 : 0) - cx) * ease;
    cz +=
      ((driving ? c.z - Math.cos(c.yaw) * c.v * 0.26 : -2 + 20 / scale) - cz) *
      ease;
    Object.assign(camera, {
      left: -w / 2 / scale,
      right: w / 2 / scale,
      top: h / 2 / scale,
      bottom: -h / 2 / scale,
    });
    camera.position.set(cx, 160, cz + 120);
    camera.lookAt(cx, 0, cz);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    vehicle.position.set(c.x, 0, c.z);
    vehicle.rotation.y = -c.yaw;
    focus.copy(vehicle.position).y = 0.9;
    focus.applyMatrix4(camera.matrixWorldInverse).negate();
    body.position.y = reduced ? 0 : 0.035 * Math.sin(c.travel * 2);
    body.rotation.z = reduced ? 0 : c.turn * c.v * 0.004;
    body.rotation.x = c.brake && !reduced ? -0.06 : 0;
    wheels.forEach((wheel) =>
      wheel.rotation.set(
        -c.travel / 0.43,
        wheel.position.z < 0 ? -c.turn * 0.48 : 0,
        0,
        "YXZ",
      ),
    );
    brakes.forEach((m) =>
      m.material.emissive.set(
        c.brake ? "#ff3625" : night > 0.5 ? "#a50e04" : "#270000",
      ),
    );
    reverse.forEach((m) =>
      m.material.emissive.set(c.v < 0 ? "#ffffff" : "#000000"),
    );
    for (const p of traces)
      if (p.visible) {
        p.material.opacity -= dt * (p.scale.y < 0.05 ? 0.32 : 0.52);
        if (p.material.opacity <= 0) p.visible = false;
        if (p.scale.y > 0.05) p.position.y += dt * 0.55;
      }
    tick -= dt;
    if (driving && !parked && !reduced && tick <= 0) {
      tick = c.drift ? 0.025 : 0.12;
      for (const side of c.drift ? [-1, 1] : [1]) {
        const p = traces[index++ % traces.length],
          dust = c.grip < 0.85;
        p.visible = true;
        p.position
          .set(side * 0.8, c.drift ? 0.03 : 0.42, c.drift ? 1.2 : 2.1)
          .applyQuaternion(vehicle.quaternion)
          .add(vehicle.position);
        p.rotation.y = -c.yaw;
        p.material.opacity = c.drift ? 0.6 : dust ? 0.37 : 0.16;
        p.material.color.set(
          c.drift ? "#1e2222" : dust ? "#ebd39e" : "#eeeeee",
        );
        if (c.drift) p.scale.set(0.26, 0.02, 0.85);
        else p.scale.setScalar(dust ? 0.6 : 0.31);
      }
    }
    // Populate the static shadow map with all objects on its first render.
    if (!driving || (sun.shadow.needsUpdate && !light))
      showScenery(0, 0, 100, 100);
    else showScenery(cx, cz, w / (2 * scale), h / (1.6 * scale));
    renderer.render(scene, camera);
    if (!driving) {
      hit.style.left = w / 2 + (c.x - cx) * scale + "px";
      hit.style.top = h / 2 + ((c.z - cz) * 0.8 - 0.5) * scale + "px";
    }
    if (racing) {
      sign.style.visibility = "hidden";
      for (const button of buttons) button.style.visibility = "hidden";
      return;
    }
    const sx = w / 2 + (pavilion.x - cx) * scale,
      sy = h / 2 + ((pavilion.z - cz) * 0.8 - 2) * scale;
    sign.style.left = (driving ? sx : Math.max(sx, w / 2 + 130)) + "px";
    sign.style.top = sy + "px";
    sign.style.visibility =
      sx < 85 || sx > w - 85 || sy < 155 || sy > h - 90 ? "hidden" : "";
    buttons.forEach((button, i) => {
      const s = stops[i],
        x = w / 2 + (s.x - (i < 3 ? 11 : 0) - cx) * scale,
        y = h / 2 + ((s.z - (i < 3 ? 0 : 11) - cz) * 0.8 - 2) * scale;
      button.style.left = x + "px";
      button.style.top =
        Math.max(
          driving && (w < 900 || touch.matches) ? (h <= 520 ? 124 : 172) : 106,
          y,
        ) + "px";
      button.style.visibility =
        driving && (x < 45 || x > w - 45 || y < 15 || y > h - 96)
          ? "hidden"
          : "";
    });
  }
  return {
    draw,
    solids,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.lightMap?.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
