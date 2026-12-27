export const desktopStops = ["projects", "experience", "contact"] as const;
export const destinations = [
  ...desktopStops,
  "about",
  "skills",
  "home",
] as const;
export type Destination = (typeof destinations)[number];
export type Point = { x: number; y: number };
export type Stop = Point & { id: Destination; name: string };
export const directions = new Map<string, Point>([
  ["w", { x: 0, y: -1 }],
  ["arrowup", { x: 0, y: -1 }],
  ["s", { x: 0, y: 1 }],
  ["arrowdown", { x: 0, y: 1 }],
  ["a", { x: -1, y: 0 }],
  ["arrowleft", { x: -1, y: 0 }],
  ["d", { x: 1, y: 0 }],
  ["arrowright", { x: 1, y: 0 }],
]);

export function nearest(point: Point, stops: Stop[]) {
  let distance = 47;
  let target: Stop | null = null;
  for (const stop of stops) {
    const d = Math.hypot(point.x - stop.x, point.y - stop.y);
    if (d < distance) {
      target = stop;
      distance = d;
    }
  }
  return target;
}

export function move(
  position: Point,
  keys: Set<string>,
  seconds: number,
  bounds: Point,
) {
  let x = 0,
    y = 0;
  for (const key of keys) {
    const dir = directions.get(key);
    if (dir) {
      x += dir.x;
      y += dir.y;
    }
  }
  const speed = (seconds * 265) / (Math.hypot(x, y) || 1);
  return {
    x: Math.max(30, Math.min(bounds.x - 30, position.x + x * speed)),
    y: Math.max(30, Math.min(bounds.y - 30, position.y + y * speed)),
  };
}
