// Limit only the 3D buffer. The UI and touch targets stay at native resolution.
export function renderingProfile(
  cores: number,
  memoryGB: number | undefined,
  mobile: boolean,
) {
  const light = cores <= 4 || (memoryGB !== undefined && memoryGB <= 4);
  return {
    light,
    antialias: !light && !mobile && cores >= 6,
    maxRatio: light ? 1 : mobile ? 1.25 : 1.6,
    pixels: light ? 850000 : mobile ? 1250000 : 2400000,
  };
}

export function pixelRatio(
  profile: ReturnType<typeof renderingProfile>,
  width: number,
  height: number,
  dpr: number,
) {
  return Math.min(
    dpr,
    profile.maxRatio,
    Math.sqrt(profile.pixels / (width * height)),
  );
}

// Ignore isolated hitches. Step down after sustained slow frames and recover
// only after several smooth seconds so the buffer isn't constantly reallocated.
export function adaptiveScale() {
  let scale = 1,
    frames = 0,
    elapsed = 0;
  return (dt: number) => {
    if (dt <= 0 || dt > 0.2) return scale;
    elapsed += dt;
    frames++;
    if (elapsed >= 1.5 && frames >= 15 && elapsed / frames > 1 / 35) {
      scale = Math.max(0.7, scale - 0.15);
    } else if (elapsed >= 6) {
      if (elapsed / frames < 1 / 53) scale = Math.min(1, scale + 0.1);
    } else return scale;
    elapsed = frames = 0;
    return scale;
  };
}
