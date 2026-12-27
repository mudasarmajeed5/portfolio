"use client";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import { carSound } from "./carSound";
import { Flag, Megaphone, Moon, Sun, Trophy } from "lucide-react";
import { nightAmount } from "./night";
import { renderingProfile } from "./renderQuality";
import { world } from "./world";
import { advance, spawn, stops, autoDrive, tourDirection } from "./town";
import { directions, type Destination } from "./drive";
import styles from "./DesktopDrive.module.css";

import { registerStart, registerFinish } from "./raceSession";
import RaceBoard, { type RacePanel } from "./RaceBoard";
import raceStyles from "./RaceBoard.module.css";
import {
  encode,
  formatTime,
  nearStart,
  startLap,
  stepLap,
  hz,
  length,
  lapCount,
  maxTicks,
  type Lap,
} from "./race";

type Props = {
  tour: boolean;
  getAudio: () => AudioContext | undefined;
  soundEnabled: boolean;
  shortcuts: RefObject<HTMLDivElement | null>;
  driving: boolean;
  paused: boolean;
  reduced: boolean;
  onDriving: (v: boolean) => void;
  onOpen: (id: Destination) => void;
};
export default function DesktopDrive({
  tour,
  getAudio,
  soundEnabled,
  shortcuts,
  driving,
  paused,
  reduced,
  onDriving,
  onOpen,
}: Props) {
  const [auto, setAuto] = useState(0);
  const [panel, setPanel] = useState<RacePanel | null>(null);
  const [atStart, setAtStart] = useState(false);
  const [racing, setRacing] = useState(false);
  const attempt = useRef<Promise<string | null>>(Promise.resolve(null));
  const race = useRef<(Lap & { started: number }) | null>(null);
  const timer = useRef<HTMLTimeElement>(null);
  const progress = useRef<HTMLProgressElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const sign = useRef<HTMLButtonElement>(null);
  const audio = useRef<ReturnType<typeof carSound> | null>(null);
  useEffect(() => {
    if (!driving || panel) return;
    function stop() {
      audio.current?.stop();
      audio.current = null;
    }
    function start() {
      if (audio.current || document.hidden) return;
      const ctx = getAudio();
      if (ctx) audio.current = carSound(ctx);
    }
    function visibility() {
      if (document.hidden) stop();
      else start();
    }
    start();
    window.addEventListener("focus", start);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop();
      window.removeEventListener("focus", start);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [driving, getAudio, panel]);
  const activate = useEffectEvent((id: Destination) => onOpen(id));
  const hit = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const car = useRef(spawn());
  const elapsed = useRef(0);
  const [override, setOverride] = useState<boolean | null>(null);
  const [automaticNight, setAutomaticNight] = useState(false);
  const dark = override ?? automaticNight;
  const toggleLighting = (
    <button
      className={styles.lighting}
      aria-label="Night mode"
      aria-pressed={dark}
      title={dark ? "Switch to daylight" : "Switch to night"}
      onClick={(event) => {
        setOverride(!dark === automaticNight ? null : !dark);
        if (event.detail) event.currentTarget.blur();
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
  function play() {
    keys.current.clear();
    attempt.current = registerStart();
    race.current = { ...startLap(car.current), started: performance.now() };
    setPanel(null);
    setAuto(0);
    setRacing(true);
    onDriving(true);
  }
  const startFromKey = useEffectEvent(play);
  function cancel() {
    race.current = null;
    setRacing(false);
    keys.current.clear();
  }
  const [scene, setScene] = useState<ReturnType<typeof world>>();
  const [target, setTarget] = useState<Destination>();
  useEffect(() => {
    const node = canvas.current!,
      icons = shortcuts.current!;
    const profile = renderingProfile(
      navigator.hardwareConcurrency || 4,
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
      innerWidth < 760 || matchMedia("(pointer: coarse)").matches,
    );
    if (
      !node.getContext("webgl2", {
        alpha: false,
        antialias: profile.antialias,
      })
    )
      return;
    const view = world(node, icons, hit.current!, sign.current!, profile);
    icons.classList.add("mapped");
    const frame = requestAnimationFrame(() => setScene(view));
    return () => {
      cancelAnimationFrame(frame);
      view.dispose();
      icons.classList.remove("mapped");
    };
  }, [shortcuts]);
  useEffect(() => {
    if (!scene) return;
    if (!tour && racing) {
      const id = requestAnimationFrame(cancel);
      return () => cancelAnimationFrame(id);
    }
    if (panel) return;
    if (!tour) elapsed.current = 0;
    const held = keys.current,
      c = car.current;
    let last = performance.now(),
      frame = 0,
      near: Destination | undefined;
    const clear = () => {
      held.clear();
      c.v = c.side = c.turn = 0;
      c.brake = c.drift = false;
    };
    const blur = () => {
      if (race.current) held.clear();
      else clear();
      setAuto(0);
    };
    const resetClock = () => {
      last = performance.now();
    };
    let blocked = 0;
    let wasNear: boolean | undefined;
    function raceTick(lap: Lap, seconds: number) {
      const ticks = Math.min(maxTicks, Math.floor(seconds * hz));
      const bits = encode(held);
      while (lap.inputs.length < ticks && !lap.finished) {
        stepLap(lap, c, bits);
      }
      const ms = Math.round((lap.inputs.length * 1000) / hz);
      if (timer.current && timer.current.textContent !== formatTime(ms))
        timer.current.textContent = formatTime(ms);
      if (
        progress.current &&
        progress.current.value !== Math.max(0, lap.progress)
      )
        progress.current.value = Math.max(0, lap.progress);
      const message = lap.recovered
        ? "Back on track"
        : lap.progress < lap.bestProgress - 3
          ? "Wrong way"
          : `Lap ${lap.completed + 1}/${lapCount}`;
      if (status.current && status.current.textContent !== message)
        status.current.textContent = message;
      if (lap.finished || lap.inputs.length >= maxTicks) {
        clear();
        cancel();
        setPanel(
          lap.finished
            ? {
                ms,
                verification: registerFinish(attempt.current, lap.inputs, ms),
              }
            : "timeout",
        );
      }
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (now: number) => {
      const seconds = Math.max(0, (now - last) / 1000);
      if (driving && !document.hidden && document.hasFocus())
        elapsed.current += seconds;
      const dt = Math.min(0.1, seconds);
      last = now;
      if (driving) {
        if (race.current)
          raceTick(race.current, (now - race.current.started) / 1000);
        else if (auto) {
          const before = c.travel;
          autoDrive(c, auto, dt, scene.solids);
          blocked = Math.abs(c.travel - before) < dt * 0.4 ? blocked + dt : 0;
          if (blocked > 1) setAuto(0);
        } else advance(c, held, dt, scene.solids);
        audio.current?.update(
          c,
          Boolean(auto) ||
            held.has("w") ||
            held.has("arrowup") ||
            held.has("s") ||
            held.has("arrowdown"),
        );
      }
      const available = nearStart(c);
      if (available !== wasNear) {
        wasNear = available;
        setAtStart(available);
      }
      const stop =
        driving && !racing
          ? stops.find((s) => Math.hypot(s.x - c.x, s.z - c.z) < 8)?.id
          : undefined;
      if (stop !== near || !driving || dt === 0) {
        near = stop;
        setTarget(stop);
        shortcuts.current
          ?.querySelectorAll<HTMLElement>("[data-stop]")
          .forEach((b) =>
            b.toggleAttribute("data-arrived", b.dataset.stop === stop),
          );
      }
      const isNight = nightAmount(elapsed.current) >= 0.5;
      if (isNight !== automaticNight) setAutomaticNight(isNight);
      scene.draw(
        c,
        driving,
        dt,
        reduced || motion.matches,
        nightAmount(elapsed.current, override),
        racing,
      );
      if (driving) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      if (!driving) tick(performance.now());
    };
    const down = (e: KeyboardEvent) => {
      if (
        paused ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.defaultPrevented ||
        e.repeat
      )
        return;
      const k = e.key.toLowerCase();
      if (!racing && k === "p" && nearStart(c)) {
        e.preventDefault();
        startFromKey();
        return;
      }
      if (driving && k === "h") {
        e.preventDefault();
        audio.current?.honk();
        return;
      }
      if (driving && near && ["e", "f"].includes(k)) {
        e.preventDefault();
        activate(near);
        return;
      }
      if (
        k === " " &&
        e.target instanceof HTMLButtonElement &&
        e.target.matches(":focus-visible")
      )
        return;
      if (!directions.has(k) && !(driving && k === " ")) return;
      e.preventDefault();
      setAuto(0);
      held.add(k);
      if (!driving) onDriving(true);
    };
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase());
    if (!driving) {
      if (race.current) held.clear();
      else clear();
    }
    tick(last);
    window.addEventListener("focus", resetClock);
    document.addEventListener("visibilitychange", resetClock);
    window.addEventListener("resize", resize);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("focus", resetClock);
      document.removeEventListener("visibilitychange", resetClock);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [
    panel,
    automaticNight,
    override,
    racing,
    tour,
    scene,
    auto,
    driving,
    paused,
    reduced,
    onDriving,
    shortcuts,
  ]);
  function pad(key: string, label: string, icon: string) {
    return (
      <button
        aria-label={label}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setAuto(0);
          keys.current.add(key);
        }}
        onLostPointerCapture={() => keys.current.delete(key)}
      >
        {icon}
      </button>
    );
  }
  return (
    <>
      <button
        ref={hit}
        aria-label="Drive the yellow car"
        hidden={!scene || driving || paused}
        className={styles.car}
        onClick={() => {
          setAuto(0);
          onDriving(true);
        }}
      />
      <RaceBoard
        sign={sign}
        panel={panel}
        hidden={!scene || paused || racing}
        onShow={() => {
          keys.current.clear();
          setPanel("standings");
        }}
        onClose={() => setPanel(null)}
        onStart={play}
      />
      <canvas ref={canvas} className={styles.world} aria-hidden />
      {scene &&
        !paused &&
        (driving ? (
          <div className={styles.hud}>
            {racing ? (
              <div className={raceStyles.timer}>
                <Flag size={16} />
                <span ref={status}>Lap 1/{lapCount}</span>
                <progress
                  ref={progress}
                  max={length}
                  aria-label="Lap progress"
                />
                <time ref={timer}>0:00.00</time>
              </div>
            ) : (
              atStart && (
                <button
                  className={raceStyles.play}
                  aria-keyshortcuts="P"
                  onClick={play}
                >
                  <Flag size={16} fill="currentColor" />P · Play race
                </button>
              )
            )}
            <div className={styles.controls}>
              {racing ? (
                <button onClick={cancel}>End race</button>
              ) : (
                <>
                  <button
                    aria-label="Leaderboard"
                    onClick={() => {
                      keys.current.clear();
                      setPanel("standings");
                    }}
                  >
                    <Trophy size={16} />
                  </button>
                  <span>WASD · Arrows &nbsp; / &nbsp; Space to drift</span>
                  <button
                    className={styles.auto}
                    aria-pressed={Boolean(auto)}
                    onClick={(e) => {
                      keys.current.clear();
                      setAuto(auto ? 0 : tourDirection(car.current));
                      if (e.detail) e.currentTarget.blur();
                    }}
                  >
                    Auto Drive
                  </button>
                  {target && (
                    <button
                      className={styles.open}
                      onClick={() => onOpen(target)}
                    >
                      E — Open{" "}
                      {target === "about"
                        ? "About me"
                        : target[0].toUpperCase() + target.slice(1)}
                    </button>
                  )}
                </>
              )}
              {toggleLighting}
              {soundEnabled && (
                <button
                  className={styles.horn}
                  data-sound="horn"
                  aria-label="Honk horn"
                  title="Honk (H)"
                  aria-keyshortcuts="H"
                  onClick={() => audio.current?.honk()}
                >
                  <Megaphone size={18} />
                  <span>H</span>
                </button>
              )}
              <button onClick={() => onDriving(false)}>Exit</button>
            </div>
            <div className={styles.pad}>
              <div>
                {pad("a", "Steer left", "←")}
                {pad("d", "Steer right", "→")}
              </div>
              <div>
                {pad(" ", "Handbrake", "Ⅱ")}
                {pad("s", "Brake and reverse", "↓")}
                {pad("w", "Accelerate", "↑")}
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.launch}>
            <button
              className={styles.start}
              onClick={() => {
                setAuto(0);
                onDriving(true);
              }}
            >
              Drive <kbd>W</kbd>
            </button>
            {toggleLighting}
          </div>
        ))}
    </>
  );
}
