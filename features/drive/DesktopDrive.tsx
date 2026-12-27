"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  destinations,
  directions,
  move,
  route,
  nearest,
  type Destination,
  type Stop,
} from "./drive";
import Coupe from "./Coupe";
import styles from "./DesktopDrive.module.css";

type Props = {
  shortcuts: RefObject<HTMLDivElement | null>;
  onOpen: (id: Destination) => void;
  onDriving: (value: boolean) => void;
  driving: boolean;
  reduced: boolean;
};

export default function DesktopDrive({
  shortcuts,
  onOpen,
  onDriving,
  driving,
  reduced,
}: Props) {
  const openDestination = useEffectEvent((id: Destination) => onOpen(id));
  const track = useRef<SVGPathElement>(null);
  const keys = useRef(new Set<string>());
  const start = useRef<HTMLButtonElement>(null);
  const arena = useRef<HTMLDivElement>(null);
  const car = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<Stop | null>(null);
  const [origin, setOrigin] = useState({ x: 56, y: 0 });
  const enter = useCallback(() => {
    const box = start.current?.querySelector("svg")?.getBoundingClientRect();
    if (!box) return;
    setTarget(null);
    setOrigin({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    onDriving(true);
  }, [onDriving]);

  useEffect(() => {
    if (driving) return;
    const begin = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        e.defaultPrevented ||
        !["w", "a", "s", "d"].includes(e.key.toLowerCase())
      )
        return;
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"]',
        )
      )
        return;
      e.preventDefault();
      keys.current.add(e.key.toLowerCase());
      enter();
    };
    window.addEventListener("keydown", begin);
    return () => window.removeEventListener("keydown", begin);
  }, [driving, enter]);

  useLayoutEffect(() => {
    const area = arena.current,
      vehicle = car.current,
      locations = shortcuts.current;
    if (!driving || !area || !vehicle || !locations) return;
    const held = keys.current;
    let position = { ...origin },
      bounds = { x: 0, y: 0 };
    let angle = 0,
      frame = 0,
      last = 0;
    let stops: Stop[] = [];
    let current: Stop | null = null;
    const instant =
      reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (next: typeof position) => {
      const dx = next.x - position.x,
        dy = next.y - position.y;
      if (dx || dy) {
        const desired = (Math.atan2(dx, -dy) * 180) / Math.PI;
        const delta = desired - angle;
        angle += delta - 360 * Math.round(delta / 360);
      }
      position = next;
      vehicle.style.transform = `translate3d(${position.x}px,${position.y}px,0)`;
      vehicle.style.setProperty("--bearing", angle + "deg");
      const nearby = nearest(position, stops);
      if (nearby !== current) {
        current = nearby;
        setTarget(nearby);
        locations
          .querySelector("[data-arrived]")
          ?.removeAttribute("data-arrived");
        if (nearby)
          locations
            .querySelector(`[data-stop="${nearby.id}"]`)
            ?.setAttribute("data-arrived", "");
      }
    };
    const measure = () => {
      const box = area.getBoundingClientRect();
      bounds = { x: box.width, y: box.height };
      stops = destinations.map((id) => {
        const button = locations.querySelector<HTMLElement>(
          `[data-stop="${id}"]`,
        )!;
        const icon = button.querySelector("span")!.getBoundingClientRect();
        return {
          id,
          name: button.getAttribute("aria-label") ?? id,
          x: icon.left + icon.width / 2 - box.left,
          y: icon.top + icon.height / 2 - box.top,
        };
      });
      track.current?.setAttribute("d", route(stops, bounds));
      paint(move(position, held, 0, bounds));
    };
    position.y -= area.getBoundingClientRect().top;
    measure();
    area.focus({ preventScroll: true });
    const tick = (time: number) => {
      frame = 0;
      if (!held.size) return;
      const dt = Math.max(0, Math.min((time - last) / 1000, 0.04));
      last = time;
      paint(move(position, held, current ? dt * 0.42 : dt, bounds));
      frame = requestAnimationFrame(tick);
    };
    function run() {
      if (frame || !held.size) return;
      last = performance.now();
      // A quick tap moves the car even when keyup precedes the next frame.
      paint(move(position, held, instant ? 0.07 : 0.045, bounds));
      frame = requestAnimationFrame(tick);
    }
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "f" && current && !event.repeat) {
        event.preventDefault();
        openDestination(current.id);
      }
      if (!directions.has(key)) return;
      event.preventDefault();
      if (event.repeat) return;
      held.add(key);
      run();
    };
    const up = (event: KeyboardEvent) => {
      held.delete(event.key.toLowerCase());
      if (!held.size) stop();
    };
    function stop() {
      held.clear();
      cancelAnimationFrame(frame);
      frame = 0;
    }
    run();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", stop);
    window.addEventListener("resize", measure);
    return () => {
      stop();
      locations
        .querySelector("[data-arrived]")
        ?.removeAttribute("data-arrived");
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", stop);
      window.removeEventListener("resize", measure);
    };
  }, [driving, origin, shortcuts, reduced]);

  if (!driving)
    return (
      <button
        className={styles.parked}
        ref={start}
        onClick={enter}
        aria-label="Drive around the desktop"
        title="Drive with WASD or arrow keys"
      >
        <Coupe />
        <span>
          Drive <kbd>WASD</kbd>
        </span>
      </button>
    );
  return (
    <>
      <svg
        className={styles.route}
        aria-hidden="true"
        width="100%"
        height="100%"
        fill="none"
      >
        <defs>
          <path id="drive-route" ref={track} />
        </defs>
        <use
          href="#drive-route"
          stroke="#fff"
          strokeOpacity=".38"
          strokeWidth="66"
        />
        <use href="#drive-route" stroke="#26302f" strokeWidth="62" />
        <use
          href="#drive-route"
          stroke="#fcde94"
          strokeWidth="2"
          strokeDasharray="14 12"
        />
      </svg>
      <div
        ref={arena}
        className={styles.arena}
        tabIndex={-1}
        role="group"
        aria-label="Drive to a folder using WASD or the arrow keys. Press F to open it, or Escape to leave."
      >
        <div ref={car} className={styles.car}>
          <Coupe />
        </div>
        <div className={styles.controls}>
          <span role="status">
            {target ? (
              <button onClick={() => onOpen(target.id)}>
                <kbd>F</kbd> Open {target.name}
              </button>
            ) : (
              <>
                <kbd>WASD</kbd> or arrow keys · Drive to a folder
              </>
            )}
          </span>
          <button onClick={() => onDriving(false)}>
            <kbd>Esc</kbd> Exit
          </button>
        </div>
      </div>
    </>
  );
}
