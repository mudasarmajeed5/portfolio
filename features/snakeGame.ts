export type Point = [number, number];
export type Status = "ready" | "playing" | "paused" | "over" | "won";
export type Game = {
  snake: Point[];
  previous: Point[];
  food: Point;
  direction: Point;
  queue: Point[];
  status: Status;
  score: number;
  best: number;
};
export const STEP = 180;
export const SIZE = 16;
export function fresh(best = 0): Game {
  const snake: Point[] = [
    [8, 8],
    [7, 8],
    [6, 8],
  ];
  return {
    snake,
    previous: snake,
    food: [12, 8],
    direction: [1, 0],
    queue: [],
    status: "ready",
    score: 0,
    best,
  };
}
export function advance(game: Game) {
  const direction = game.queue.shift() || game.direction;
  const head: Point = [
    game.snake[0][0] + direction[0],
    game.snake[0][1] + direction[1],
  ];
  const ate = head[0] === game.food[0] && head[1] === game.food[1];
  const body = ate ? game.snake : game.snake.slice(0, -1);
  if (
    head.some((value) => value < 0 || value >= SIZE) ||
    body.some(([x, y]) => x === head[0] && y === head[1])
  ) {
    game.status = "over";
    return;
  }
  game.previous = game.snake;
  game.snake = [head, ...body];
  game.direction = direction;
  if (!ate) return;
  game.score++;
  game.best = Math.max(game.best, game.score);
  const occupied = new Set(game.snake.map(([x, y]) => y * SIZE + x));
  const free = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter(
    (i) => !occupied.has(i),
  );
  if (!free.length) {
    game.status = "won";
    return;
  }
  const next = free[Math.floor(Math.random() * free.length)];
  game.food = [next % SIZE, Math.floor(next / SIZE)];
}

export function queueTurn(model: Game, direction: Point) {
  if (model.status !== "playing" || model.queue.length >= 2) return;
  const lastDirection = model.queue.at(-1) || model.direction;
  if (direction[0] === lastDirection[0] && direction[1] === lastDirection[1])
    return;
  if (
    direction[0] + lastDirection[0] === 0 &&
    direction[1] + lastDirection[1] === 0
  )
    return;
  model.queue.push(direction);
}
