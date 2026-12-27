import {
  advance,
  acceleration,
  topSpeed,
  road,
  spawn,
  nearestSample,
  closest,
  type Car,
} from "./town.ts";

export const startIndex = 180;
export const startLine = road[startIndex];
export const length = road.length - 1;
export const hz = 60;
export const lapCount = 3;
export const maxTicks = hz * 300;
export const trackDistance = road
  .slice(1)
  .reduce((sum, p, i) => sum + p.distanceTo(road[i]), 0);
// Allow inside lines through bends. Every sector must still be visited in order.
export const minDistance = trackDistance * 0.85;
const checkpointCount = 25;
const spacing = length / checkpointCount;
// Accelerate from rest, then cruise. The physics integrator applies acceleration
// before displacement, so round down by one simulation step.
export const minTicks = Math.floor(
  hz * ((lapCount * minDistance) / topSpeed + topSpeed / (2 * acceleration)),
);
export const minLapMs = Math.round((minTicks * 1000) / hz);

export type Score = { name: string; ms: number };
export function formatTime(ms: number) {
  return (
    Math.floor(ms / 60000) +
    ":" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0") +
    "." +
    String(Math.floor(ms / 10) % 100).padStart(2, "0")
  );
}
export function nearStart(c: Car) {
  return Math.hypot(c.x - startLine.x, c.z - startLine.z) < 11;
}
function place(c: Car, i: number) {
  const p = road[i],
    ahead = road[(i + length - 1) % length];
  Object.assign(c, spawn(), {
    x: p.x,
    z: p.z,
    yaw: Math.atan2(ahead.x - p.x, p.z - ahead.z),
  });
}
export function startLap(c: Car) {
  place(c, startIndex);
  return {
    index: startIndex,
    completed: 0,
    lapStartDistance: 0,
    progress: 0,
    inputs: "",
    finished: false,
    recovered: 0,
    bestProgress: 0,
    distance: 0,
    checkpoints: 0,
    lastX: c.x,
    lastZ: c.z,
  };
}
export type Lap = ReturnType<typeof startLap>;
const buttons = ["w", "s", "a", "d", " "];
const aliases = ["arrowup", "arrowdown", "arrowleft", "arrowright", " "];
const controls = Array.from(
  { length: 32 },
  (_, bits) => new Set(buttons.filter((_, i) => bits & (1 << i))),
);
export function encode(keys: Set<string>) {
  return buttons.reduce(
    (bits, key, i) =>
      keys.has(key) || keys.has(aliases[i]) ? bits | (1 << i) : bits,
    0,
  );
}

// Run the same fixed steps in the browser and on the server. Forward progress
// decreases the spline index. Unwrap it so reversing cancels prior progress.
export function stepLap(lap: Lap, c: Car, bits: number) {
  const x = c.x,
    z = c.z;
  advance(c, controls[bits], 1 / hz, []);
  // Steering and drift add lateral velocity. Limit total race displacement to
  // the same acceleration and speed envelope used by the minimum time check.
  const limit =
    Math.min(topSpeed, (acceleration * (lap.inputs.length + 1)) / hz) / hz;
  const moved = Math.hypot(c.x - x, c.z - z);
  if (moved > limit) {
    c.x = x + ((c.x - x) * limit) / moved;
    c.z = z + ((c.z - z) * limit) / moved;
  }
  const index = nearestSample(c);
  const raw = lap.index - index;
  const delta = raw - length * Math.round(raw / length);
  const distance = Math.hypot(c.x - lap.lastX, c.z - lap.lastZ);
  // Never credit a position jump, an off-road excursion or the reset itself.
  if (
    distance > limit + 1e-8 ||
    Math.abs(delta) > spacing / 2 ||
    closest(c.x, c.z).d > 5.2
  ) {
    place(c, lap.index);
    lap.recovered = hz;
  } else {
    lap.distance += distance;
    lap.progress += delta;
    lap.bestProgress = Math.max(lap.bestProgress, lap.progress);
    lap.index = index;
    lap.recovered = Math.max(0, lap.recovered - 1);
    if (
      lap.checkpoints < checkpointCount - 1 &&
      lap.progress >= (lap.checkpoints + 1) * spacing
    ) {
      lap.checkpoints++;
    }
    if (
      lap.checkpoints === checkpointCount - 1 &&
      lap.distance - lap.lapStartDistance >= minDistance &&
      lap.progress >= length - 1 &&
      x < startLine.x &&
      c.x >= startLine.x &&
      Math.abs(c.z - startLine.z) <= 5.2
    ) {
      lap.completed++;
      if (lap.completed === lapCount) {
        lap.finished = lap.inputs.length + 1 >= minTicks;
      } else {
        // Keep the car's speed, input history and total race time across the line.
        lap.progress -= length;
        lap.bestProgress = lap.progress;
        lap.checkpoints = 0;
        lap.lapStartDistance = lap.distance;
      }
    }
  }
  lap.lastX = c.x;
  lap.lastZ = c.z;
  lap.inputs += bits.toString(32);
}

export function verifyLap(inputs: unknown) {
  if (
    typeof inputs !== "string" ||
    inputs.length > maxTicks ||
    inputs.length < minTicks ||
    !/^[0-9a-v]+$/.test(inputs)
  )
    return null;
  const c = spawn(),
    lap = startLap(c);
  for (const key of inputs) {
    if (lap.finished) return null;
    stepLap(lap, c, parseInt(key, 32));
  }
  return lap.finished ? Math.round((inputs.length * 1000) / hz) : null;
}
