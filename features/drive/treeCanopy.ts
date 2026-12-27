import { snowCover } from "./snow";

type Place = (
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: string,
  shape: number,
) => void;
export function treeCanopy(
  x: number,
  z: number,
  r: number,
  pine: boolean,
  rand: () => number,
  put: Place,
) {
  const green = ["#47845a", "#589352", "#81a643", "#317864", "#e39a39"][
    Math.floor(rand() * 5)
  ];
  const frost = snowCover(x, z);
  for (let i = 0; i < 3; i++) {
    const tx = x + (pine ? 0 : (rand() - 0.5) * r);
    const tz = z + (pine ? 0 : (rand() - 0.5) * r);
    put(
      tx,
      r * (0.52 + i * 0.52),
      tz,
      r * (1.8 - i * 0.32),
      r * 1.7,
      r * (1.8 - i * 0.32),
      pine ? "#30705a" : green,
      pine ? 2 : 1,
    );
    if (frost > 0.15 && (pine || i === 2)) {
      const w = r * (1.8 - i * 0.32) * (0.62 + frost * 0.34);
      put(
        tx,
        r * (pine ? 1.05 + i * 0.52 : 2.48),
        tz,
        w,
        r * (pine ? 1.27 : 0.9),
        w,
        "#edf8ff",
        pine ? 2 : 1,
      );
    }
  }
}
