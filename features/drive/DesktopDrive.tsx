"use client";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import { carSound } from "./carSound";
import { Megaphone } from "lucide-react";
import { nightAmount } from "./night";
import { world } from "./world";
import { advance, spawn, stops, autoDrive, tourDirection } from "./town";
import { directions, type Destination } from "./drive";
import styles from "./DesktopDrive.module.css";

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
  const audio = useRef<ReturnType<typeof carSound> | null>(null);
  useEffect(() => {
    if (!driving) return;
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
  }, [driving, getAudio]);
  const activate = useEffectEvent((id: Destination) => onOpen(id));
  const hit = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const car = useRef(spawn());
  const elapsed = useRef(0);
  const [scene, setScene] = useState<ReturnType<typeof world>>();
  const [target, setTarget] = useState<Destination>();
  useEffect(() => {
    const node = canvas.current!,
      icons = shortcuts.current!;
    if (
      !node.getContext("webgl2", {
        alpha: false,
        antialias: innerWidth >= 760 && navigator.hardwareConcurrency >= 6,
      })
    )
      return;
    const view = world(node, icons, hit.current!);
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
      clear();
      setAuto(0);
    };
    const resetClock = () => {
      last = performance.now();
    };
    let blocked = 0;
    const tick = (now: number) => {
      const seconds = Math.max(0, (now - last) / 1000);
      if (driving && !document.hidden && document.hasFocus())
        elapsed.current += seconds;
      const dt = Math.min(0.1, seconds);
      last = now;
      if (driving) {
        if (auto) {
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
      const stop = driving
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
      scene.draw(
        c,
        driving,
        dt,
        reduced || matchMedia("(prefers-reduced-motion: reduce)").matches,
        nightAmount(elapsed.current),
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
      clear();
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
  }, [tour, scene, auto, driving, paused, reduced, onDriving, shortcuts]);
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
      <canvas ref={canvas} className={styles.world} aria-hidden />
      {scene &&
        !paused &&
        (driving ? (
          <div className={styles.hud}>
            <div className={styles.controls}>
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
                <button className={styles.open} onClick={() => onOpen(target)}>
                  E — Open{" "}
                  {target === "about"
                    ? "About me"
                    : target[0].toUpperCase() + target.slice(1)}
                </button>
              )}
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
          <button
            className={styles.start}
            onClick={() => {
              setAuto(0);
              onDriving(true);
            }}
          >
            Drive <kbd>W</kbd>
          </button>
        ))}
    </>
  );
}
