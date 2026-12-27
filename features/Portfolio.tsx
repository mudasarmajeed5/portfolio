"use client";
import type { Project } from "@/lib/projects";
import { useEffect, useRef, useState } from "react";
import { useDesktopSound } from "./hooks/useDesktopSound";
import { ArrowUp, Home, LockKeyhole } from "lucide-react";
import dynamic from "next/dynamic";
import { destinations, type Destination } from "./drive/drive";
import { useAppearance } from "./hooks/useAppearance";
import { usePortfolioNavigation } from "./hooks/usePortfolioNavigation";
import NavigationHint from "./navigation/NavigationHint";
import MobileNavigation from "./navigation/MobileNavigation";
import MobileAppBar from "./navigation/MobileAppBar";
import { useSwipeAction } from "./hooks/useSwipeAction";

import { apps, folders, isFolder, type AppId } from "./desktop/apps";
import AppWindow from "./desktop/AppWindow";
import Files from "./desktop/Files";
import Dock from "./desktop/Dock";
import Activities from "./desktop/Activities";
import Appearance from "./desktop/Appearance";
import DesktopControls from "./desktop/DesktopControls";
const DesktopDrive = dynamic(() => import("./drive/DesktopDrive"));
const Snake = dynamic(() => import("./Snake"));
const Terminal = dynamic(() => import("./Terminal"));
export default function Portfolio({ projects }: { projects: Project[] }) {
  const [list, setList] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState<AppId[]>([]);
  const navigation = usePortfolioNavigation();
  const { location, navigate, back, forward, canBack, canForward } = navigation;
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
    };
  }, [overview]);
  const appearance = useAppearance();
  const { theme, reduced, update } = appearance;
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
  const contentRef = useRef<HTMLDivElement>(null);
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
    if (isFolder(id)) {
      navigate(id);
      restore("projects");
    } else restore(id);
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
      }
      if (!unlocked || event.repeat) return;
      if (driving && event.ctrlKey) setDriving(false);
      if (event.ctrlKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        quick.current?.hidePopover();
        setMenu(null);
        setOverview((value) => !value);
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
  const content = (id: AppId) => {
    if (id === "projects")
      return (
        <Files
          projects={projects}
          navigation={navigation}
          projectIndex={projectIndex}
          contentRef={contentRef}
          launch={launch}
          reduced={reduced}
          list={list}
          setList={setList}
          active={unlocked && front === "projects" && !overview && !driving}
        />
      );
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
    return (
      <Appearance
        appearance={appearance}
        soundEnabled={soundEnabled}
        toggleSound={toggleSound}
      />
    );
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
      <DesktopControls
        overview={overview}
        unlocked={unlocked}
        unlock={unlock}
        lock={lock}
        launch={launch}
        soundEnabled={soundEnabled}
        toggleSound={toggleSound}
        dark={dark}
        toggleMode={toggleMode}
        quick={quick}
        quickOpen={quickOpen}
        setQuickOpen={setQuickOpen}
        menu={menu}
        closeMenu={() => setMenu(null)}
        showOverview={() => setOverview(true)}
        stopDriving={() => setDriving(false)}
      />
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
                : folders.find((app) => app.id === id)!,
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
        <Dock
          dockHidden={dockHidden}
          overview={overview}
          driving={driving}
          open={open}
          front={front}
          fileSection={fileSection}
          launch={launch}
          setOverview={setOverview}
        />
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
        {overview && (
          <Activities
            compact={compact}
            open={open}
            minimized={minimized}
            front={front}
            fileSection={fileSection}
            selected={selected}
            theme={theme}
            launch={launch}
            restore={restore}
            close={() => setOverview(false)}
            minimizeAll={() => setMinimized(open)}
            lock={lock}
          />
        )}
      </div>
    </main>
  );
}
