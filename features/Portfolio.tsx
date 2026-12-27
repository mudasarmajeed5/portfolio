"use client";
import { email, summary } from "./profile";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import type { Project } from "@/lib/projects";
import {
  ProjectDocument,
  ExperienceContent,
  SkillsContent,
  ContactContent,
} from "./ResumeContent";
import { useDesktopSound } from "./hooks/useDesktopSound";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryFull,
  Building2 as BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  Code2,
  FolderOpen as Folder,
  Gamepad2,
  LayoutGrid as Grid3X3,
  List,
  Home,
  LockKeyhole,
  Mail,
  Maximize2,
  Minus,
  Search,
  SquareTerminal,
  Moon,
  SlidersHorizontal as Settings,
  CircleUserRound as UserRound,
  Volume2,
  VolumeX,
  ScanEye,
  Wifi,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import ResumeLink from "./ResumeLink";
import ProjectFolder from "./ProjectFolder";
import { destinations, type Destination } from "./drive/drive";
import { useAppearance, themes, accents } from "./hooks/useAppearance";
import {
  usePortfolioNavigation,
  type FileSection,
} from "./hooks/usePortfolioNavigation";
import NavigationHint from "./navigation/NavigationHint";
import MobileNavigation from "./navigation/MobileNavigation";
import MobileAppBar from "./navigation/MobileAppBar";
import { AboutEngineering } from "./AboutEngineering";
import { useSwipeAction } from "./hooks/useSwipeAction";

const DesktopDrive = dynamic(() => import("./drive/DesktopDrive"));
const Snake = dynamic(() => import("./Snake"));
const Terminal = dynamic(() => import("./Terminal"));

type AppId =
  | "about"
  | "projects"
  | "experience"
  | "skills"
  | "terminal"
  | "snake"
  | "settings"
  | "contact";
const apps = [
  { id: "about", name: "About me", icon: UserRound, color: "blue" },
  { id: "projects", name: "Projects", icon: Folder, color: "amber" },
  {
    id: "experience",
    name: "Experience",
    icon: BriefcaseBusiness,
    color: "violet",
  },
  { id: "skills", name: "Skills", icon: Code2, color: "teal" },
  { id: "terminal", name: "Terminal", icon: SquareTerminal, color: "slate" },
  { id: "snake", name: "Snake", icon: Gamepad2, color: "green" },
  { id: "settings", name: "Appearance", icon: Settings, color: "slate" },
  { id: "contact", name: "Contact", icon: Mail, color: "coral" },
] as const;
function Clock({ large = false }: { large?: boolean }) {
  const [date, setDate] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time>
      {date
        ? date.toLocaleString(
            "en-US",
            large
              ? { hour: "2-digit", minute: "2-digit" }
              : {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                },
          )
        : "Welcome"}
    </time>
  );
}
function reduceMotion() {
  return (
    document.documentElement.dataset.motion === "reduced" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function AppWindow({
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
export default function Portfolio({ projects }: { projects: Project[] }) {
  const [list, setList] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState<AppId[]>([]);
  const { location, navigate, back, forward, canBack, canForward } =
    usePortfolioNavigation();
  const fileSection = location.section;
  const projectIndex = projects.findIndex(
    (project) => project.slug === location.projectSlug,
  );
  const selected = projects[projectIndex] ?? null;
  const {
    enabled: soundEnabled,
    getAudio,
    play: playSound,
    toggle: toggleSound,
  } = useDesktopSound();
  const unlock = () => {
    if (!unlocked) {
      playSound("unlock");
      setUnlocked(true);
    }
  };
  const [minimized, setMinimized] = useState<AppId[]>([]);
  const [maximized, setMaximized] = useState<AppId[]>([]);
  const shortcuts = useRef<HTMLDivElement>(null);
  const [tour, setDriving] = useState(false);
  const [overview, setOverview] = useState(false);
  const lastSurfaceFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(
      "(max-width: 759px), (pointer: coarse) and (max-height: 500px)",
    );
    const update = () => {
      setCompact(media.matches);
    };
    const frame = requestAnimationFrame(update);
    media.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!overview) return;
    const previous = lastSurfaceFocus.current;
    return () => {
      if (
        previous instanceof HTMLElement &&
        !previous.closest(".app-window:not(.front)") &&
        !document.activeElement?.closest(".app-window.front")
      )
        previous.focus();
      setQuery("");
    };
  }, [overview]);
  const { theme, accent, wallpaper, reduced, update } = useAppearance();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const quick = useRef<HTMLDivElement>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const dark = theme === "mint";
  const toggleMode = () => update({ theme: dark ? "blue" : "mint" });
  const lock = () => {
    setDriving(false);
    playSound("lock");
    setUnlocked(false);
    setOverview(false);
  };
  const lockGesture = useSwipeAction(lock);
  const unlockGesture = useSwipeAction(unlock);
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [fileSection, selected]);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: Event) => {
      if (!(
        event.target instanceof Element && event.target.closest(".desktop-menu")
      ))
        setMenu(null);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [menu]);
  const focus = (id: AppId) =>
    setOpen((current) =>
      current[current.length - 1] === id
        ? current
        : [...current.filter((item) => item !== id), id],
    );
  const restore = (id: AppId) => {
    focus(id);
    setMinimized((current) => current.filter((item) => item !== id));
    setOverview(false);
    setMenu(null);
    quick.current?.hidePopover();
  };
  const launch = (id: AppId) => {
    const location = [
      "about",
      "projects",
      "experience",
      "skills",
      "contact",
    ].includes(id);
    const windowId = location ? "projects" : id;
    if (location) {
      navigate(id as FileSection);
    }
    restore(windowId);
  };
  const front = [...open].reverse().find((id) => !minimized.includes(id));
  const driving =
    tour && !front && !overview && !menu && !quickOpen && unlocked;
  const openStop = (id: Destination) => {
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
    if (id === "home") {
      navigate("home");
      restore("projects");
    } else launch(id);
  };
  const hasMaximizedWindow = Boolean(front && maximized.includes(front));
  const dockHidden = hasMaximizedWindow && !overview && !compact;
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        !unlocked &&
        event.key === "Enter" &&
        !(
          event.target instanceof HTMLElement &&
          event.target.closest("button,a,input")
        )
      ) {
        playSound("unlock");
        setUnlocked(true);
      }
      if (event.key === "Escape") {
        setDriving(false);
        setOverview(false);
        setMenu(null);
        setQuery("");
      }
      if (!unlocked || event.repeat) return;
      if (driving && event.ctrlKey) setDriving(false);
      if (event.ctrlKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        quick.current?.hidePopover();
        setMenu(null);
        setOverview((value) => !value);
        setQuery("");
      }
      if (!overview && event.ctrlKey && event.key === "`" && open.length > 1) {
        event.preventDefault();
        const next = open.find((id) => id !== front)!;
        setOpen((current) => [...current.filter((id) => id !== next), next]);
        setMinimized((current) => current.filter((id) => id !== next));
        requestAnimationFrame(() =>
          (
            document.querySelector<HTMLElement>(
              ".app-window.front :is(input, .game-card)",
            ) ??
            document.querySelector<HTMLElement>(
              ".app-window.front .window-body",
            )
          )?.focus(),
        );
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [unlocked, playSound, open, front, overview, driving]);
  useEffect(() => {
    const handleNavigation = (event: KeyboardEvent) => {
      if (
        !unlocked ||
        overview ||
        front !== "projects" ||
        driving ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest(
          'input,textarea,select,[contenteditable="true"],[role="slider"],[role="tablist"]',
        )
      )
        return;
      if (event.key === "ArrowLeft" && canBack) {
        event.preventDefault();
        back();
      }
      if (event.key === "ArrowRight" && canForward) {
        event.preventDefault();
        forward();
      }
    };
    window.addEventListener("keydown", handleNavigation);
    return () => window.removeEventListener("keydown", handleNavigation);
  }, [unlocked, overview, front, canBack, canForward, back, forward, driving]);
  const content = (id: AppId) => {
    if (id === "projects")
      return (
        <div className="files-app">
          <aside className="files-sidebar" aria-label="File locations">
            <span>Places</span>
            <button
              className={fileSection === "home" ? "selected" : ""}
              onClick={() => {
                navigate("home");
              }}
            >
              <Home size={17} /> Home
            </button>
            {apps
              .filter((app) =>
                [
                  "about",
                  "projects",
                  "experience",
                  "skills",
                  "contact",
                ].includes(app.id),
              )
              .map((app) => (
                <button
                  key={app.id}
                  className={fileSection === app.id ? "selected" : ""}
                  aria-current={fileSection === app.id ? "page" : undefined}
                  onClick={() => {
                    navigate(app.id as FileSection);
                  }}
                >
                  <app.icon size={17} />
                  {app.name}
                  {app.id === "projects" && <small>{projects.length}</small>}
                </button>
              ))}
            <ResumeLink />
          </aside>
          <div className="file-content" ref={contentRef}>
            <div className="file-toolbar">
              <button
                aria-label="Go back"
                disabled={!canBack}
                onClick={back}
                title="Back (←)"
              >
                <ArrowLeft size={18} />
              </button>
              <button
                aria-label="Go forward"
                title="Forward (→)"
                disabled={!canForward}
                onClick={forward}
              >
                <ArrowRight size={18} />
              </button>
              <span>
                <button
                  className="crumb"
                  onClick={() => {
                    navigate("home");
                  }}
                  aria-label="Home"
                >
                  <Home size={15} />
                </button>
                <ChevronRight size={13} />
                {fileSection === "home" ? (
                  "Home"
                ) : selected ? (
                  <button
                    className="crumb"
                    onClick={() => navigate("projects")}
                  >
                    Projects
                  </button>
                ) : (
                  apps.find((app) => app.id === fileSection)?.name
                )}
                {selected && (
                  <>
                    <ChevronRight size={13} />
                    {selected.title}
                  </>
                )}
              </span>
              <Link
                className="preview-link"
                href={`/preview#${selected?.slug || fileSection}`}
                target="_blank"
                rel="noreferrer"
                title="Read as a page"
              >
                <ScanEye size={17} />
                <span>Read as a page</span>
              </Link>
            </div>
            <nav className="mobile-file-locations" aria-label="File locations">
              {[
                "home",
                "projects",
                "experience",
                "skills",
                "about",
                "contact",
              ].map((section) => (
                <button
                  key={section}
                  aria-current={fileSection === section ? "page" : undefined}
                  onClick={() => {
                    navigate(section as FileSection);
                  }}
                >
                  {section === "home"
                    ? "Home"
                    : apps.find((app) => app.id === section)?.name}
                </button>
              ))}
            </nav>
            {fileSection === "home" ? (
              <div className="file-home">
                <div className="folder-heading">
                  <div>
                    <h1>Your guide to my work</h1>
                    <p>Choose a folder to explore.</p>
                  </div>
                </div>
                <div className="folder-grid">
                  {apps
                    .filter((app) =>
                      [
                        "about",
                        "projects",
                        "experience",
                        "skills",
                        "contact",
                      ].includes(app.id),
                    )
                    .map((app) => (
                      <button
                        className="file-folder"
                        key={app.id}
                        onClick={() => launch(app.id)}
                      >
                        <span className={`app-icon ${app.color}`}>
                          <app.icon size={31} />
                        </span>
                        <strong>{app.name}</strong>
                      </button>
                    ))}
                </div>
              </div>
            ) : fileSection !== "projects" ? (
              content(fileSection)
            ) : selected ? (
              <>
                <ProjectDocument project={selected} />
                <nav className="project-pager" aria-label="Browse projects">
                  {projects[projectIndex - 1] && (
                    <button
                      onClick={() =>
                        navigate("projects", projects[projectIndex - 1].slug)
                      }
                    >
                      <ArrowLeft size={16} />
                      {projects[projectIndex - 1].title}
                    </button>
                  )}
                  {projects[projectIndex + 1] && (
                    <button
                      className="next-project"
                      onClick={() =>
                        navigate("projects", projects[projectIndex + 1].slug)
                      }
                    >
                      {projects[projectIndex + 1].title}
                      <ArrowRight size={16} />
                    </button>
                  )}
                </nav>
              </>
            ) : (
              <>
                <div className="folder-heading">
                  <div>
                    <h1>
                      Projects{" "}
                      <span className="folder-count">{projects.length}</span>
                    </h1>
                  </div>
                  <div
                    className="view-switch"
                    role="group"
                    aria-label="Project layout"
                  >
                    <button
                      aria-label="Grid view"
                      aria-pressed={!list}
                      onClick={() => setList(false)}
                    >
                      <Grid3X3 size={18} />
                    </button>
                    <button
                      aria-label="List view"
                      aria-pressed={list}
                      onClick={() => setList(true)}
                    >
                      <List size={19} />
                    </button>
                  </div>
                </div>
                <div
                  className={`folder-grid project-grid ${list ? "list-view" : ""}`}
                >
                  {projects.map((p) => (
                    <button
                      className="file-folder"
                      key={p.title}
                      onClick={() => navigate("projects", p.slug)}
                    >
                      <ProjectFolder slug={p.slug} />
                      <strong>{p.title}</strong>
                      <small>{p.kind}</small>
                      <ChevronRight
                        className="open-project"
                        size={17}
                        aria-hidden="true"
                      />
                      <p>{p.text}</p>
                      <span className="project-stack">
                        {p.tech
                          .split("·")
                          .slice(0, 3)
                          .map((item) => (
                            <span key={item}>{item.trim()}</span>
                          ))}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      );
    if (id === "about")
      return (
        <article className="welcome-app">
          <div className="avatar-mark">
            m<span>.</span>
          </div>
          <h1>
            Mudassar Majeed
            <span>Software Engineer · Full-Stack & AI Applications</span>
          </h1>
          <p>{summary}</p>
          <div className="welcome-actions">
            <button className="primary" onClick={() => launch("projects")}>
              <Folder size={17} /> Explore my projects
            </button>
            <ResumeLink />
            <button onClick={() => launch("contact")}>
              Let’s talk <ChevronRight size={16} />
            </button>
          </div>
          <AboutEngineering />
          <div className="welcome-footer">
            <a href={`mailto:${email}`}>Email</a>
            <a href="https://github.com/mudasarmajeed5">GitHub ↗</a>
            <a href="https://linkedin.com/in/mudasarmajeed5">LinkedIn ↗</a>
          </div>
        </article>
      );
    if (id === "experience") return <ExperienceContent />;
    if (id === "skills") return <SkillsContent reduced={reduced} />;
    if (id === "terminal")
      return (
        <Terminal
          active={unlocked && front === "terminal" && !overview}
          projects={projects}
        />
      );
    if (id === "snake")
      return (
        <Snake
          active={
            unlocked && front === "snake" && !overview && !menu && !quickOpen
          }
        />
      );
    if (id === "settings")
      return (
        <article className="document-app">
          <h1>Appearance</h1>
          <p className="muted">
            Graphite is dark. Forest and Glacier are light.
          </p>
          <div className="wallpaper-grid">
            {themes.map((t) => (
              <button
                key={t.id}
                aria-pressed={theme === t.id}
                onClick={() => update({ theme: t.id })}
              >
                <span style={{ backgroundImage: `url(${t.image})` }} />
                <strong>
                  {t.name}
                  <i style={{ background: t.color }} />
                </strong>
                <small>{theme === t.id ? "Selected" : "Use theme"}</small>
              </button>
            ))}
          </div>
          <div className="preferences">
            <label>
              Accent{" "}
              <select
                value={accent}
                onChange={(e) => update({ accent: e.target.value })}
              >
                {accents.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Wallpaper{" "}
              <select
                value={wallpaper}
                onChange={(e) => update({ wallpaper: e.target.value })}
              >
                <option value="auto">Match theme</option>
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              role="switch"
              aria-checked={reduced}
              onClick={() => update({ reduced: !reduced })}
            >
              Reduce motion <span className="switch" />
            </button>
          </div>
          <button
            className="sound-preference"
            data-sound="toggle"
            aria-pressed={soundEnabled}
            onClick={toggleSound}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}{" "}
            Desktop sounds <strong>{soundEnabled ? "On" : "Off"}</strong>
          </button>
          <p className="settings-note">
            Your choice is saved on this device and applies to the entire
            desktop.
          </p>
        </article>
      );
    return <ContactContent />;
  };
  return (
    <main
      className={`desktop ${unlocked ? "is-unlocked" : "is-locked"}`}
      onContextMenu={(event) => {
        if (
          !unlocked ||
          overview ||
          compact ||
          (event.target as Element).closest(
            ".app-window, button, a, .quick-panel",
          )
        )
          return;
        event.preventDefault();
        setDriving(false);
        setMenu({
          x: Math.min(event.clientX, window.innerWidth - 230),
          y: Math.min(event.clientY, window.innerHeight - 210),
        });
      }}
      onFocusCapture={(event) => {
        if (
          event.target instanceof HTMLElement &&
          !event.target.closest(".overview")
        )
          lastSurfaceFocus.current = event.target;
      }}
      onClickCapture={(event) => {
        const target = (event.target as HTMLElement).closest("button,a");
        if (target && !target.hasAttribute("data-sound")) playSound("tap");
      }}
    >
      <header className="system-bar" inert={overview}>
        <button
          className="activities"
          data-sound={!unlocked ? "unlock" : undefined}
          onClick={() => {
            unlock();
            setDriving(false);
            setOverview(!overview);
          }}
          aria-expanded={overview}
        >
          <span className="workspace-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="activities-label">Activities</span>
          <span className="mobile-brand">Mudassar Majeed</span>
        </button>
        <button
          className="system-clock"
          onClick={() => {
            unlock();
            launch("about");
          }}
        >
          <Clock />
        </button>
        <button
          className="sound-toggle"
          data-sound="toggle"
          aria-label={
            soundEnabled ? "Mute desktop sounds" : "Enable desktop sounds"
          }
          aria-pressed={soundEnabled}
          onClick={toggleSound}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>
        <button
          className="system-status"
          aria-label="Quick settings"
          onClick={() => setDriving(false)}
          popoverTarget="quick-settings"
          aria-expanded={quickOpen}
        >
          <Wifi size={15} />
          <BatteryFull size={18} />
          <ChevronDown size={12} />
        </button>
      </header>
      <div
        ref={quick}
        popover="auto"
        id="quick-settings"
        className="quick-panel"
        onToggle={(e) => setQuickOpen(e.currentTarget.matches(":popover-open"))}
      >
        <button aria-pressed={dark} onClick={toggleMode}>
          <Moon size={18} /> Dark mode <span className="switch" />
        </button>
        <button
          aria-pressed={soundEnabled}
          data-sound="toggle"
          onClick={toggleSound}
        >
          <Volume2 size={18} /> Desktop sounds <span className="switch" />
        </button>
        <button
          onClick={() => {
            unlock();
            launch("settings");
          }}
        >
          <Settings size={18} /> Appearance <ChevronRight size={16} />
        </button>
        {unlocked && (
          <button
            onClick={() => {
              quick.current?.hidePopover();
              lock();
            }}
          >
            <LockKeyhole size={18} /> Lock desktop
          </button>
        )}
      </div>
      {menu && (
        <div className="desktop-menu" style={{ left: menu.x, top: menu.y }}>
          <button autoFocus onClick={() => launch("terminal")}>
            <SquareTerminal size={17} />
            Open Terminal
          </button>
          <button onClick={() => launch("settings")}>
            <Settings size={17} />
            Change appearance
          </button>
          <button
            onClick={() => {
              setMenu(null);
              setOverview(true);
            }}
          >
            <Grid3X3 size={17} />
            Activities
          </button>
          <button
            onClick={() => {
              setMenu(null);
              lock();
            }}
          >
            <LockKeyhole size={17} />
            Lock desktop
          </button>
        </div>
      )}
      <section
        className="lock-screen"
        aria-hidden={unlocked}
        inert={unlocked}
        {...unlockGesture}
      >
        <button className="lock-profile" data-sound="unlock" onClick={unlock}>
          <span className="lock-avatar" aria-hidden="true">
            m.
          </span>
          <strong>Mudassar Majeed</strong>
          <span>Software Engineer · Full-Stack & AI Applications</span>
          <span className="unlock-prompt">
            <ArrowUp size={17} /> Open desktop
          </span>
        </button>
        <nav className="intro-links" aria-label="Portfolio shortcuts">
          <button
            onClick={() => {
              unlock();
              launch("projects");
            }}
            data-sound="unlock"
          >
            <Folder size={17} /> Projects
          </button>
          <ResumeLink />
          <Link href="/preview">
            <ScanEye size={17} /> Read as a page
          </Link>
        </nav>
        <small className="intro-hint">Swipe up or press Enter to open</small>
      </section>
      <div
        className={driving ? "desktop-session driving" : "desktop-session"}
        inert={!unlocked}
        aria-hidden={!unlocked}
      >
        <div hidden={driving} inert={overview}>
          <MobileAppBar
            title={
              front === "projects"
                ? selected?.title ||
                  (fileSection === "home"
                    ? "Portfolio"
                    : apps.find((app) => app.id === fileSection)?.name ||
                      "Portfolio")
                : apps.find((app) => app.id === front)?.name || "Portfolio"
            }
            canBack={front === "projects" ? canBack : Boolean(front)}
            canForward={front === "projects" && canForward}
            onBack={() => {
              if (front === "projects") back();
              else restore("projects");
            }}
            onForward={forward}
            onMenu={() => setOverview(true)}
          />
        </div>
        <div className="desktop-label">
          <span>WORKSPACE</span>
        </div>
        <div ref={shortcuts} className="desktop-icons" inert={overview}>
          {destinations
            .map((id) =>
              id === "home"
                ? { id, name: "Home", icon: Home, color: "blue" }
                : (apps.find(
                    (app) => app.id === id,
                  )! as (typeof apps)[number] & { id: Destination }),
            )
            .map((app) => (
              <button
                className="desktop-shortcut"
                aria-label={app.name}
                data-stop={app.id}
                key={app.id}
                onClick={() => openStop(app.id)}
              >
                <span className={`app-icon ${app.color}`}>
                  <app.icon size={34} strokeWidth={1.6} />
                </span>
                <span>{app.name}</span>
              </button>
            ))}
        </div>
        {unlocked && (
          <DesktopDrive
            tour={tour}
            getAudio={getAudio}
            soundEnabled={soundEnabled}
            shortcuts={shortcuts}
            driving={driving}
            onDriving={setDriving}
            onOpen={openStop}
            reduced={reduced}
            paused={Boolean(front || overview || menu || quickOpen)}
          />
        )}
        <div className="windows-layer" inert={overview || driving}>
          {open.map((id) => (
            <AppWindow
              key={id}
              id={id}
              front={front === id}
              minimized={minimized.includes(id) || (compact && front !== id)}
              maximized={maximized.includes(id)}
              onFocus={() => focus(id)}
              onClose={() => {
                setOpen((current) => current.filter((a) => a !== id));
                setMaximized((current) => current.filter((a) => a !== id));
              }}
              onMinimize={() => setMinimized((current) => [...current, id])}
              onMaximize={() =>
                setMaximized((current) =>
                  current.includes(id)
                    ? current.filter((a) => a !== id)
                    : [...current, id],
                )
              }
            >
              {content(id)}
            </AppWindow>
          ))}
        </div>
        <nav
          className={`dock ${dockHidden ? "is-hidden" : ""}`}
          aria-label="Applications"
          aria-hidden={dockHidden}
          inert={dockHidden || overview || driving}
        >
          {apps.map((app) => (
            <button
              key={app.id}
              title={app.name}
              aria-label={`Open ${app.name}`}
              aria-current={
                (
                  front === "projects"
                    ? fileSection === app.id
                    : front === app.id
                )
                  ? "page"
                  : undefined
              }
              data-app={app.id}
              className={
                (
                  app.id === "projects"
                    ? open.includes("projects") &&
                      ["home", "projects"].includes(fileSection)
                    : open.includes(app.id) ||
                      (open.includes("projects") && fileSection === app.id)
                )
                  ? "running"
                  : ""
              }
              onClick={() => launch(app.id)}
            >
              <span className={`app-icon ${app.color}`}>
                <app.icon size={27} strokeWidth={1.7} />
              </span>
              <span className="dock-tooltip">{app.name}</span>
              <span className="dock-mobile-label">
                {app.id === "experience"
                  ? "Work"
                  : app.id === "about"
                    ? "About"
                    : app.name}
              </span>
            </button>
          ))}
          <span className="dock-separator" />
          <button
            title="Show applications"
            aria-label="Show applications"
            onClick={() => setOverview(!overview)}
          >
            <Grid3X3 size={26} />
            <span className="dock-mobile-label">Apps</span>
          </button>
        </nav>
        <div hidden={driving} inert={overview}>
          <MobileNavigation
            current={front === "projects" ? fileSection : front}
            expanded={overview}
            onNavigate={launch}
            onMore={() => setOverview(true)}
          />
        </div>
        <NavigationHint
          active={
            unlocked &&
            !overview &&
            !driving &&
            front === "projects" &&
            canBack &&
            !compact &&
            !hasMaximizedWindow
          }
          context="navigation"
        />
        <button
          inert={overview}
          className="desktop-lock-handle"
          onClick={lock}
          {...lockGesture}
          aria-label="Lock desktop. Click or swipe upward."
        >
          <ArrowUp size={14} />
          <LockKeyhole size={13} /> Swipe up to lock
        </button>
        {overview && compact && (
          <button
            className="mobile-menu-backdrop"
            tabIndex={-1}
            aria-label="Close applications"
            onClick={() => setOverview(false)}
          />
        )}
        {overview && (
          <section
            id="portfolio-app-menu"
            className="overview"
            role="dialog"
            aria-modal="true"
            aria-label="Applications"
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const controls =
                event.currentTarget.querySelectorAll<HTMLElement>(
                  "button:not(:disabled),input,a[href]",
                );
              const first = controls[0];
              const last = controls[controls.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
              }
              if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
              }
            }}
          >
            <button
              className="overview-close"
              aria-label="Close applications"
              onClick={() => setOverview(false)}
              autoFocus={compact}
            >
              <X size={16} strokeWidth={2} />
            </button>
            {!compact && (
              <div className="launcher-search">
                <Search size={19} />
                <input
                  autoFocus
                  aria-label="Search applications"
                  placeholder="Search applications…"
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    const match = apps.find((a) =>
                      a.name.toLowerCase().includes(query.toLowerCase()),
                    );
                    if (match) launch(match.id);
                  }}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            )}
            {compact ? (
              <>
                <h1>Explore portfolio</h1>
                <p>Sections and applications</p>
                <button
                  className="mobile-read-link"
                  onClick={() => {
                    setMinimized(open);
                    setOverview(false);
                  }}
                >
                  Return to town
                </button>
              </>
            ) : (
              <>
                {!query && open.length > 0 && (
                  <div className="window-grid" aria-label="Open windows">
                    {open.map((id, index) => {
                      const app = apps.find((a) => a.id === id)!;
                      const title = id === "projects" ? "Files" : app.name;
                      const detail =
                        id === "projects"
                          ? selected?.title ||
                            apps.find((a) => a.id === fileSection)?.name ||
                            "Home"
                          : id === "terminal"
                            ? "mudassar@portfolio"
                            : id === "settings"
                              ? themes.find((t) => t.id === theme)?.name
                              : "Snake";
                      return (
                        <button
                          key={id}
                          style={{ animationDelay: index * 30 + "ms" }}
                          onClick={() => restore(id)}
                        >
                          <strong>
                            <app.icon size={16} />
                            {title}
                            {minimized.includes(id) ? " · Minimized" : ""}
                          </strong>
                          <span className={`app-icon ${app.color}`}>
                            <app.icon size={30} />
                          </span>
                          {detail}
                        </button>
                      );
                    })}
                  </div>
                )}
                <h1>Applications</h1>
                <p>Ctrl + K for Activities · Ctrl + ` to switch windows</p>
              </>
            )}
            <div className="launcher-apps">
              {apps
                .filter(
                  (app) =>
                    compact ||
                    app.name.toLowerCase().includes(query.toLowerCase()),
                )
                .map((app) => (
                  <button
                    key={app.id}
                    onClick={() => launch(app.id)}
                    aria-current={
                      (
                        front === "projects"
                          ? fileSection === app.id
                          : front === app.id
                      )
                        ? "page"
                        : undefined
                    }
                  >
                    <span className={`app-icon ${app.color}`}>
                      <app.icon size={29} />
                    </span>
                    <span className="launcher-app-label">{app.name}</span>
                    <ChevronRight className="mobile-menu-chevron" size={17} />
                  </button>
                ))}
            </div>
            {!compact &&
              !apps.some((app) =>
                app.name.toLowerCase().includes(query.toLowerCase()),
              ) && <p>No applications found. Try “Projects” or “Snake”.</p>}
            {compact && (
              <Link
                className="mobile-read-link"
                href={`/preview#${selected?.slug || fileSection}`}
                target="_blank"
                rel="noreferrer"
              >
                <ScanEye size={18} /> Read portfolio as a page{" "}
                <ChevronRight size={17} />
              </Link>
            )}
            <button
              className="lock-action"
              {...lockGesture}
              data-sound="lock"
              onClick={() => {
                setDriving(false);
                playSound("lock");
                setUnlocked(false);
                setOverview(false);
              }}
            >
              <LockKeyhole size={16} /> Lock desktop
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
