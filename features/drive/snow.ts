// A shared boundary keeps the ground cover, frosted treetops and snowfall
// aligned as the driving camera moves between the town and the hills.
export function snowCover(x: number, z: number) {
  const edge =
    Math.abs(x) +
    1.32 * Math.abs(z) +
    2.3 * Math.sin(x * 0.44) +
    1.8 * Math.cos(z * 0.6);
  return Math.max(0, Math.min(1, (edge - 74) / 15));
}

export function paintSnow(ctx: CanvasRenderingContext2D) {
  ctx.save();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      ctx.save();
      ctx.scale(sx, sz);
      const drift = ctx.createLinearGradient(0, 0, 40, 52.8);
      drift.addColorStop(0.68, "#d3eeff00");
      drift.addColorStop(0.78, "#b7d5e6");
      drift.addColorStop(0.9, "#ebf8ff");
      drift.addColorStop(1, "#f7fbff");
      ctx.fillStyle = drift;
      ctx.fillRect(0, 0, 86, 86);
      for (let x = 1; x < 86; x += 1.35) {
        for (let z = 1; z < 72; z += 1.6) {
          const cover = snowCover(sx * x, sz * z);
          if (!cover) continue;
          const phase = x * 23.43 + z * 13.73;
          ctx.globalAlpha = 0.14 + cover * 0.56;
          ctx.fillStyle = Math.sin(phase) > -0.82 ? "#f7fdff" : "#bcd8eb";
          ctx.beginPath();
          ctx.ellipse(
            x + Math.sin(z * 4),
            z + Math.cos(x * 7),
            0.25 + cover * 2.7,
            0.18 + cover * 1.6,
            Math.sin(phase) * 0.5,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
