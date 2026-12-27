import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Maximize2, Minus, X } from "lucide-react";

import { apps, type AppId } from "./apps";
function reduceMotion() {
  return (
    document.documentElement.dataset.motion === "reduced" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function AppWindow({
  id,
  front,
  maximized,
  minimized,
  onFocus,
  onClose,
  onMinimize,
  onMaximize,
  children,
}: {
  id: AppId;
  front: boolean;
  maximized: boolean;
  minimized: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  children: ReactNode;
}) {
  type Edge = "left" | "right" | "top" | null;
  const [snap, setSnap] = useState<Edge>(null);
  const [preview, setPreview] = useState<Edge>(null);
  const surface = useRef<HTMLElement>(null);
  const resizeAnimation = useRef<Animation | null>(null);
  function toggleMaximize() {
    const node = surface.current;
    if (!node || node.inert) return;
    // Commit the new layout once and animate only the difference in bounds.
    const before = node.getBoundingClientRect();
    resizeAnimation.current?.cancel();
    flushSync(onMaximize);
    if (reduceMotion()) return;
    const after = node.getBoundingClientRect();
    if (!after.width || !after.height) return;
    const transform = getComputedStyle(node).transform;
    const base = new DOMMatrix(transform === "none" ? undefined : transform);
    const start = base
      .translate(before.x - after.x, before.y - after.y)
      .scale(before.width / after.width, before.height / after.height);
    resizeAnimation.current = node.animate(
      [
        { transformOrigin: "top left", transform: start.toString() },
        { transformOrigin: "top left", transform: base.toString() },
      ],
      { duration: 210, easing: "cubic-bezier(.2,0,0,1)" },
    );
  }
  function dismiss(action: () => void) {
    const node = surface.current;
    if (!node || node.inert) return;
    const box = node.getBoundingClientRect();
    const target = document
      .querySelector(`.dock [data-app="${id}"]`)
      ?.getBoundingClientRect();
    const x =
      (target ? target.left + target.width / 2 : window.innerWidth / 2) -
      box.left -
      box.width / 2;
    const y = window.innerHeight - 55 - box.top - box.height / 2;
    const reduced = reduceMotion();
    node.inert = true;
    const animation = node.animate(
      [
        { opacity: 1 },
        reduced
          ? { opacity: 0 }
          : { opacity: 0, translate: `${x}px ${y}px`, scale: ".12" },
      ],
      { duration: reduced ? 100 : 180, easing: "ease-in", fill: "forwards" },
    );
    animation.onfinish = () => {
      // Hold the transparent frame until React has hidden or unmounted the window.
      flushSync(action);
      animation.cancel();
      node.inert = false;
    };
  }
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const drag = useRef<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    minX: number;
    maxX: number;
  } | null>(null);
  useEffect(() => {
    const reset = () => {
      setPosition({ x: 0, y: 0 });
      setPreview(null);
      setSnap(null);
      drag.current = null;
    };
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, []);
  const app = apps.find((a) => a.id === id)!;
  return (
    <>
      {preview && <div className="snap-preview" data-edge={preview} />}
      <section
        ref={surface}
        data-edge={maximized ? undefined : snap}
        aria-label={`${app.name} window`}
        hidden={minimized}
        className={`app-window ${front ? "front" : ""} ${maximized ? "maximized" : ""} app-${id}`}
        style={
          {
            "--drag-x": `${position.x}px`,
            "--drag-y": `${position.y}px`,
          } as React.CSSProperties
        }
        onPointerDown={onFocus}
        onFocus={onFocus}
      >
        <header
          className="window-bar"
          onDoubleClick={toggleMaximize}
          onPointerDown={(event) => {
            if (
              event.button !== 0 ||
              maximized ||
              window.innerWidth < 760 ||
              (event.target as HTMLElement).closest("button")
            )
              return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const bounds = event.currentTarget.getBoundingClientRect();
            drag.current = {
              minX: position.x - bounds.left + 8,
              maxX: position.x + window.innerWidth - bounds.right - 8,
              x: event.clientX,
              y: event.clientY,
              startX: position.x,
              startY: position.y,
            };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            if (snap) {
              // Measure the restored width once and keep the cursor on the title bar.
              const state = drag.current;
              if (
                Math.hypot(event.clientX - state.x, event.clientY - state.y) < 5
              )
                return;
              const bar = event.currentTarget;
              const ratio =
                (state.x - bar.getBoundingClientRect().left) / bar.offsetWidth;
              flushSync(() => setSnap(null));
              const bounds = bar.getBoundingClientRect();
              state.minX = 8 - bounds.left;
              state.maxX = window.innerWidth - bounds.right - 8;
              state.startX = state.x - bounds.left - ratio * bounds.width;
              state.startY = state.y - bounds.top - bounds.height / 2;
            }
            setPreview(
              event.clientX < 32
                ? "left"
                : event.clientX > window.innerWidth - 32
                  ? "right"
                  : event.clientY < 55
                    ? "top"
                    : null,
            );
            setPosition({
              x: Math.max(
                drag.current.minX,
                Math.min(
                  drag.current.maxX,
                  drag.current.startX + event.clientX - drag.current.x,
                ),
              ),
              y: Math.max(
                -25,
                Math.min(
                  window.innerHeight - 250,
                  drag.current.startY + event.clientY - drag.current.y,
                ),
              ),
            });
          }}
          onPointerUp={() => {
            if (drag.current && preview) {
              setPosition({ x: 0, y: 0 });
              if (preview === "top") toggleMaximize();
              else setSnap(preview);
            }
            setPreview(null);
            drag.current = null;
          }}
          onPointerCancel={() => {
            setPreview(null);
            drag.current = null;
          }}
        >
          <span className="window-app">
            <app.icon size={16} /> {id === "projects" ? "Files" : app.name}
          </span>
          <span className="window-owner">Mudassar Majeed</span>
          <div className="window-controls">
            <button
              aria-label={`Minimize ${app.name}`}
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={() => dismiss(onMinimize)}
            >
              <Minus size={15} />
            </button>
            <button
              aria-label={`Maximize ${app.name}`}
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={toggleMaximize}
            >
              <Maximize2 size={13} />
            </button>
            <button
              className="close"
              aria-label={`Close ${app.name}`}
              onDoubleClick={(e) => e.stopPropagation()}
              onClick={() => dismiss(onClose)}
            >
              <X size={16} />
            </button>
          </div>
        </header>
        <div className="window-body" tabIndex={-1}>
          {children}
        </div>
      </section>
    </>
  );
}
