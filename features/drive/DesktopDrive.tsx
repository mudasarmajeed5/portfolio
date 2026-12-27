"use client";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import { world } from "./world";
import { advance, spawn, stops } from "./town";
import { directions, type Destination } from "./drive";
import styles from "./DesktopDrive.module.css";

type Props = {
  shortcuts: RefObject<HTMLDivElement | null>;
  driving: boolean;
  paused: boolean;
  reduced: boolean;
  onDriving: (v: boolean) => void;
  onOpen: (id: Destination) => void;
};
export default function DesktopDrive({
  shortcuts,
  driving,
  paused,
  reduced,
  onDriving,
  onOpen,
}: Props) {
  const activate = useEffectEvent((id: Destination) => onOpen(id));
  const hit = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const car = useRef(spawn());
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
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      if (driving) advance(c, held, dt, scene.solids);
      const stop = driving
        ? stops.find((s) => Math.hypot(s.x - c.x, s.z - c.z) < 8)?.id
        : undefined;
      if (stop !== near || !driving) {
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
      if (driving && near && ["e", "f"].includes(k)) {
        e.preventDefault();
        activate(near);
        return;
      }
      if (!directions.has(k) && !(driving && k === " ")) return;
      e.preventDefault();
      held.add(k);
      if (!driving) onDriving(true);
    };
    const up = (e: KeyboardEvent) => held.delete(e.key.toLowerCase());
    if (!driving) clear();
    tick(last);
    window.addEventListener("resize", resize);
    window.addEventListener("blur", clear);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [scene, driving, paused, reduced, onDriving, shortcuts]);
  function pad(key: string, label: string, icon: string) {
    return (
      <button
        aria-label={label}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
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
        onClick={() => onDriving(true)}
      />
      <canvas ref={canvas} className={styles.world} aria-hidden />
      {scene &&
        !paused &&
        (driving ? (
          <div className={styles.hud}>
            <div className={styles.controls}>
              <span>WASD · Arrows &nbsp; / &nbsp; Space to drift</span>
              {target && (
                <button className={styles.open} onClick={() => onOpen(target)}>
                  E — Open{" "}
                  {target === "about"
                    ? "About me"
                    : target[0].toUpperCase() + target.slice(1)}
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
          <button className={styles.start} onClick={() => onDriving(true)}>
            Drive <kbd>W</kbd>
          </button>
        ))}
    </>
  );
}
