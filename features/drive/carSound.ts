import type { Car } from "./town";

// The desktop owns the AudioContext. Each drive gets a disposable mixer.
export function carSound(ctx: AudioContext) {
  const mix = ctx.createGain();
  mix.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  function channel(source: AudioNode) {
    const level = ctx.createGain();
    level.gain.value = 0;
    source.connect(level).connect(mix);
    return level.gain;
  }
  function tone(harmonics: number[], frequency: number) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(harmonics.length),
        Float32Array.from(harmonics),
      ),
    );
    osc.frequency.value = frequency;
    sources.push(osc);
    osc.start();
    return osc;
  }
  const motor = tone([0, 0.58, 1, 0.32, 0.48, 0.09, 0.17, 0.06, 0.08], 39);
  const engine = channel(motor);
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer;
  noise.loop = true;
  const tread = ctx.createBiquadFilter();
  tread.type = "bandpass";
  noise.connect(tread);
  const tires = channel(tread);
  sources.push(noise);
  noise.start();
  const horn = ctx.createGain();
  const hornLevel = channel(horn);
  for (const hz of [390, 490])
    tone([0, 1, 0.65, 0.42, 0.28, 0.12, 0.09], hz).connect(horn);
  let last = -1;
  return {
    honk() {
      const t = ctx.currentTime;
      if (t - last < 0.14) return;
      last = t;
      hornLevel.cancelScheduledValues(t);
      hornLevel.setValueAtTime(hornLevel.value, t);
      hornLevel.linearRampToValueAtTime(0.085, t + 0.012);
      hornLevel.setTargetAtTime(0, t + 0.21, 0.025);
    },
    update(c: Car, throttle: boolean) {
      const t = ctx.currentTime,
        speed = Math.abs(c.v) / 20;
      const skid = c.drift || (c.brake && speed > 0.45);
      motor.frequency.setTargetAtTime(
        39 + speed * 79 + (throttle ? 12 : 0) + Math.sin(t * 12) * 0.8,
        t,
        0.085,
      );
      engine.setTargetAtTime(
        0.014 + speed * 0.032 + (throttle ? 0.018 : 0),
        t,
        0.055,
      );
      tread.frequency.setTargetAtTime(
        skid ? 900 + speed * 420 : 240 + speed * 440,
        t,
        0.04,
      );
      tread.Q.setTargetAtTime(skid ? 14 : 1, t, 0.04);
      tires.setTargetAtTime(
        skid ? 0.34 : speed * (0.045 + (1 - c.grip) * 0.34),
        t,
        0.045,
      );
    },
    stop() {
      const t = ctx.currentTime;
      mix.gain.setTargetAtTime(0, t, 0.008);
      for (const source of sources) source.stop(t + 0.06);
      noise.onended = () => mix.disconnect();
    },
  };
}
