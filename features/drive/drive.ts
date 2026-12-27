export const desktopStops = ["projects", "experience", "contact"] as const;
export const destinations = [
  ...desktopStops,
  "about",
  "skills",
  "snake",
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

// The route follows the actual shortcut positions, including after resizing.
export function route(stops: Stop[], bounds: Point) {
  const [projects, , , about, skills, snake] = stops;
  const bottom = bounds.y - 50;
  const left = projects.x;
  const join = (snake.x + skills.x) / 2;
  return [
    `M ${left} ${projects.y}`,
    `H ${about.x}`,
    `C ${about.x + 130} ${about.y} ${skills.x - 150} ${skills.y} ${skills.x} ${skills.y}`,
    `C ${skills.x + 145} ${skills.y} ${snake.x + 165} ${snake.y} ${snake.x} ${snake.y}`,
    `C ${join - 190} ${snake.y} ${join - 140} ${bottom} ${bounds.x * 0.43} ${bottom}`,
    `H ${left + 70} Q ${left} ${bottom} ${left} ${bottom - 70} Z`,
  ].join(" ");
}
