import {
  advance,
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
export const maxTicks = hz * 300;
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
    progress: 0,
    inputs: "",
    finished: false,
    recovered: 0,
    bestProgress: 0,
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
  const x = c.x;
  advance(c, controls[bits], 1 / hz, []);
  const index = nearestSample(c);
  if (closest(c.x, c.z).d > 5.2) {
    place(c, lap.index);
    lap.recovered = hz;
  } else {
    const delta = lap.index - index;
    lap.progress += delta - length * Math.round(delta / length);
    lap.bestProgress = Math.max(lap.bestProgress, lap.progress);
    lap.index = index;
    lap.recovered = Math.max(0, lap.recovered - 1);
    lap.finished =
      lap.progress >= length - 1 &&
      x < startLine.x &&
      c.x >= startLine.x &&
      Math.abs(c.z - startLine.z) <= 5.2;
  }
  lap.inputs += bits.toString(32);
}

export function verifyLap(inputs: unknown) {
  if (
    typeof inputs !== "string" ||
    inputs.length > maxTicks ||
    inputs.length < 10 * hz ||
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
