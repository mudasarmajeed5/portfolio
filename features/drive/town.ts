import { CatmullRomCurve3, Vector3 } from "three";
export const stops = [
  { id: "projects", x: -40, z: -17 },
  { id: "experience", x: -40, z: 1 },
  { id: "contact", x: -40, z: 19 },
  { id: "about", x: -10, z: -23 },
  { id: "skills", x: 34, z: -12 },
  { id: "home", x: 0, z: 8 },
] as const;
export const road = new CatmullRomCurve3(
  [
    [-40, -12],
    [-36, -21],
    [-24, -23],
    [-10, -23],
    [6, -22],
    [23, -14],
    [35, -12],
    [44, -5],
    [42, 5],
    [30, 9],
    [10, 8],
    [0, 8],
    [-9, 11],
    [-18, 24],
    [-32, 26],
    [-40, 19],
    [-40, 1],
  ].map(([x, z]) => new Vector3(x, 0, z)),
  true,
).getSpacedPoints(300);
export const path = [
  [-32, -9],
  [-26, -6],
  [-19, -10],
  [-14, -7],
  [-8, -10],
];
export function closest(x: number, z: number) {
  let d = Infinity,
    nx = 0,
    nz = 0;
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1],
      b = road[i],
      u = b.x - a.x,
      v = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v)),
    );
    const dx = x - a.x - u * t,
      dz = z - a.z - v * t,
      r = dx * dx + dz * dz;
    if (r < d) {
      d = r;
      nx = dx;
      nz = dz;
    }
  }
  d = Math.sqrt(d);
  return { d, nx: nx / (d || 1), nz: nz / (d || 1) };
}
export const bays = stops.map((s, i) => ({
  x: s.x - (i < 3 ? 5 : 0),
  z: s.z - (i < 3 ? 0 : 5),
  w: i < 3 ? 6 : 10,
  h: i < 3 ? 10 : 6,
}));
// Two residential lanes connect to the main loop.
export const lanes = [
  { x: -5, z: 21, w: 5, h: 26 },
  { x: 47, z: 16, w: 4, h: 32 },
  { x: 48, z: 33, w: 24, h: 4 },
];
export const lane = (x: number, z: number) =>
  lanes.some((s) => Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.h / 2);
export const bay = (x: number, z: number) =>
  lane(x, z) ||
  bays.some((s) => Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.h / 2);
export const pond = (x: number, z: number) =>
  Math.hypot((x - 22) / 10, (z - 24) / 7);
export function surface(x: number, z: number, d = closest(x, z).d) {
  if (d < 4) return 1;
  if (
    (x / 6) ** 2 + ((z + 3) / 5) ** 2 < 1 ||
    bay(x, z) ||
    d < 5.6 ||
    (Math.abs(x - 22) < 1.7 && Math.abs(z - 24) < 9)
  )
    return 0.95;
  if (d < 6.5) return 0.75;
  if (pond(x, z) < 1.25) return 0.4;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [c, e] = path[i];
    if (x >= a && x <= c && Math.abs(z - b - ((e - b) * (x - a)) / (c - a)) < 1)
      return 0.7;
  }
  return 0.55;
}
export type Solid = { x: number; z: number; w: number; h: number };
export function spawn() {
  return {
    x: 0,
    z: 8,
    yaw: Math.PI / 2,
    v: 0,
    side: 0,
    turn: 0,
    travel: 0,
    grip: 1,
    brake: false,
    drift: false,
  };
}
export type Car = ReturnType<typeof spawn>;
export function advance(
  c: Car,
  keys: Set<string>,
  dt: number,
  solids: Solid[],
  wheel = 0,
  speedLimit = 20,
) {
  const press = (key: string, arrow: string) =>
    Number(keys.has(key) || keys.has("arrow" + arrow));
  const steer = wheel || press("d", "right") - press("a", "left"),
    gas = press("w", "up") - press("s", "down");
  while (dt > 0) {
    const t = Math.min(dt, 1 / 100);
    dt -= t;
    const edge = closest(c.x, c.z);
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw);
    let grip = 0;
    for (const i of [-1, 1])
      for (const j of [-0.65, 0.65])
        grip += surface(c.x + i * sin + j * cos, c.z - i * cos + j * sin) / 4;
    c.grip += (grip - c.grip) * (1 - Math.exp(-10 * t));
    c.brake = gas * c.v < 0 || keys.has(" ");
    c.drift = keys.has(" ") && Math.abs(c.v) > 6;
    const target = keys.has(" ")
      ? 0
      : (gas > 0 ? speedLimit : gas < 0 ? -9 : 0) * c.grip;
    const rate = keys.has(" ") ? 17 : c.brake ? 28 : !gas ? 6 : 12;
    c.v += Math.sign(target - c.v) * Math.min(Math.abs(target - c.v), rate * t);
    c.turn += (steer - c.turn) * (1 - Math.exp(-14 * t));
    const rotation =
      c.turn *
      Math.sign(c.v) *
      Math.min(1, Math.abs(c.v) / 3) *
      (2.45 - 0.055 * Math.abs(c.v)) *
      (c.drift ? 1.35 : 1) *
      t;
    c.yaw += rotation;
    c.side =
      (c.side - c.v * rotation) *
      Math.exp(-(c.drift ? 2 : 18 * c.grip * c.grip) * t);
    let dx = c.v * sin + c.side * cos,
      dz = -c.v * cos + c.side * sin;
    const outward = Math.max(0, dx * edge.nx + dz * edge.nz);
    const assist = bay(c.x, c.z)
      ? 0
      : Math.max(0, 1 - Math.abs(edge.d - 3.4) / 1.5) *
        (0.9 - 0.76 * Math.abs(c.turn));
    dx -= outward * assist * edge.nx;
    dz -= outward * assist * edge.nz;
    const x = c.x,
      z = c.z;
    c.x = Math.max(-59, Math.min(59, x + dx * t));
    c.z = Math.max(-36, Math.min(36, z + dz * t));
    for (const s of solids) {
      const px = s.w / 2 + 1 - Math.abs(c.x - s.x),
        pz = s.h / 2 + 1 - Math.abs(c.z - s.z);
      if (px <= 0 || pz <= 0) continue;
      if (px < pz) c.x += Math.sign(c.x - s.x) * px;
      else c.z += Math.sign(c.z - s.z) * pz;
    }
    const distance = Math.hypot(c.x - x, c.z - z);
    if (distance < Math.abs(c.v) * t * 0.2) c.v *= Math.exp(-10 * t);
    c.travel += Math.sign(c.v) * distance;
  }
}

// Leave a small dead zone for thumb jitter and reserve full lock for long swipes.
export function wheelInput(dx: number, width: number) {
  const travel = Math.min(
    1,
    Math.max(0, (Math.abs(dx) - 3) / (width * 0.47 - 3)),
  );
  return Math.sign(dx) * travel * (0.36 + 0.64 * travel);
}

function nearestSample(c: Car) {
  let index = 0,
    distance = Infinity;
  for (let i = 0; i < road.length - 1; i++) {
    const d = (road[i].x - c.x) ** 2 + (road[i].z - c.z) ** 2;
    if (d < distance) {
      index = i;
      distance = d;
    }
  }
  return index;
}

export function tourDirection(c: Car) {
  const i = nearestSample(c);
  const tangent = road[i + 1].clone().sub(road[i]);
  return tangent.x * Math.sin(c.yaw) - tangent.z * Math.cos(c.yaw) > 0 ? 1 : -1;
}

// Track a point ahead on the loop using the same steering and traction as manual input.
const throttle = new Set(["w"]);
export function autoDrive(
  c: Car,
  direction: number,
  dt: number,
  solids: Solid[],
) {
  const count = road.length - 1;
  const i = nearestSample(c);
  const goal = road[(i + count + direction * 6) % count];
  const angle = Math.atan2(goal.x - c.x, c.z - goal.z) - c.yaw;
  const error = Math.atan2(Math.sin(angle), Math.cos(angle));
  const steer = Math.max(-1, Math.min(1, error * 2.4));
  const distance = Math.min(
    ...stops.map((s) => Math.hypot(s.x - c.x, s.z - c.z)),
  );
  const speed = Math.min(
    11,
    4 + Math.max(0, distance - 4),
    11 - 6 * Math.abs(steer),
  );
  advance(c, throttle, dt, solids, steer, speed);
}
