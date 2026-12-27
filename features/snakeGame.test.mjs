import assert from "node:assert/strict";
import test from "node:test";
import { fresh, queueTurn, advance, SIZE } from "./snakeGame.ts";

const playing = () => ({ ...fresh(), status: "playing" });

test("turns cannot reverse the snake or skip a corner", () => {
  const game = playing();
  for (const turn of [
    [-1, 0],
    [0, -1],
    [0, 1],
    [-1, 0],
    [0, 1],
  ])
    queueTurn(game, turn);
  assert.equal(game.queue.length, 2);
  advance(game);
  assert.deepEqual(game.snake[0], [8, 7]);
  advance(game);
  assert.deepEqual(game.snake[0], [7, 7]);
});

test("food grows the snake, restart retains best score and a wall ends play", () => {
  const game = playing();
  for (let i = 0; i < 4; i++) advance(game);
  assert.equal(game.snake.length, 4);
  assert.equal(game.score, 1);
  assert.equal(fresh(game.best).best, 1);
  assert.ok(!game.snake.some((point) => String(point) === String(game.food)));
  for (let i = 0; i < 4; i++) advance(game);
  assert.equal(game.status, "over");
});

test("moving onto the departing tail is legal, hitting the body is not", () => {
  const game = playing();
  game.snake = [
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 1],
  ];
  advance(game);
  assert.equal(game.status, "playing");
  game.snake = [
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 1],
    [3, 1],
  ];
  advance(game);
  assert.equal(game.status, "over");
});

test("eating the last free square wins", () => {
  const game = playing();
  game.snake = Array.from({ length: SIZE * SIZE - 1 }, (_, i) => [
    i % SIZE,
    Math.floor(i / SIZE),
  ]).reverse();
  game.food = [SIZE - 1, SIZE - 1];
  advance(game);
  assert.equal(game.status, "won");
});
