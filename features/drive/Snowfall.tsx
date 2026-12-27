import { useEffect, useRef } from "react";
import { snowCover } from "./snow";
import styles from "./DesktopDrive.module.css";

export type SnowView = { x: number; z: number; scale: number };

function crystal() {
  const path = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      x = Math.cos(a),
      y = Math.sin(a);
    path.moveTo(0, 0);
    path.lineTo(x, y);
    for (const side of [-1, 1]) {
      path.moveTo(x * 0.54, y * 0.54);
      path.lineTo(x * 0.8 - y * side * 0.24, y * 0.8 + x * side * 0.24);
    }
  }
  return path;
}

export function Snowfall({
  view,
  driving,
  reduced,
}: {
  view: SnowView;
  driving: boolean;
  reduced: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const star = crystal();
    let frame = 0,
      last = -Infinity;
    const random = (i: number) =>
      (((Math.sin(i * 128.37) * 4931.83) % 1) + 1) % 1;
    const seeds = Float32Array.from({ length: 4800 }, (_, i) => random(i));
    function draw(now: number) {
      if (!ctx) return;
      const freeze = reduced || motion.matches;
      if (!freeze) frame = requestAnimationFrame(draw);
      if (now - last < 1000 / 30) return;
      last = now;
      const w = innerWidth,
        h = innerHeight,
        dpr = Math.min(devicePixelRatio, 1.5);
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (freeze && driving) return;
      ctx.strokeStyle = ctx.fillStyle = "#f5fcff";
      ctx.lineCap = "round";
      const t = freeze ? 0 : now / 1000;
      const count = Math.min(1600, Math.max(460, (w * h) / 850));
      for (let i = 1; i < count; i++) {
        const depth = seeds[3 * i];
        const x = seeds[3 * i + 1] * w + Math.sin(t * 0.73 + i) * 13;
        const y =
          ((seeds[3 * i + 2] * (h + 24) + t * (14 + depth * 30)) % (h + 24)) -
          12;
        const dx = x - w / 2,
          dy = y - h / 2;
        // Portrait screens crop out the hills. Keep the four corners visible in the overview.
        const amount = driving
          ? snowCover(
              view.x + dx / view.scale,
              view.z + dy / (0.8 * view.scale),
            )
          : Math.min(1, (Math.abs(dx) / w + Math.abs(dy) / h - 0.56) * 4);
        if (amount <= 0) continue;
        ctx.globalAlpha = amount * (0.42 + depth * 0.58);
        if (i % 7 === 0) {
          const size = 4 + depth * 4;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(i + t * 0.28);
          ctx.scale(size, size);
          ctx.strokeStyle = "#395f884f";
          ctx.lineWidth = 2.8 / size;
          ctx.stroke(star);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.35 / size;
          ctx.stroke(star);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, 0.6 + 1.55 * depth, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = -Infinity;
      draw(performance.now());
    }
    restart();
    window.addEventListener("resize", restart);
    motion.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", restart);
      motion.removeEventListener("change", restart);
    };
  }, [driving, reduced, view]);
  return <canvas ref={ref} className={styles.snow} aria-hidden />;
}
