import type { AppId } from "./apps";
import type { RefObject } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  BatteryFull,
  ChevronDown,
  ChevronRight,
  FolderOpen as Folder,
  LayoutGrid as Grid3X3,
  LockKeyhole,
  SquareTerminal,
  Moon,
  SlidersHorizontal as Settings,
  Volume2,
  VolumeX,
  ScanEye,
  Wifi,
} from "lucide-react";
import ResumeLink from "../ResumeLink";
import { useSwipeAction } from "../hooks/useSwipeAction";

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

type Props = {
  overview: boolean;
  unlocked: boolean;
  unlock: () => void;
  lock: () => void;
  launch: (id: AppId) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  dark: boolean;
  toggleMode: () => void;
  quick: RefObject<HTMLDivElement | null>;
  quickOpen: boolean;
  setQuickOpen: (value: boolean) => void;
  menu: { x: number; y: number } | null;
  closeMenu: () => void;
  showOverview: () => void;
  stopDriving: () => void;
};
export default function DesktopControls({
  overview,
  unlocked,
  unlock,
  lock,
  launch,
  soundEnabled,
  toggleSound,
  dark,
  toggleMode,
  quick,
  quickOpen,
  setQuickOpen,
  menu,
  closeMenu,
  showOverview,
  stopDriving,
}: Props) {
  const unlockGesture = useSwipeAction(unlock);
  return (
    <>
      <header className="system-bar" inert={overview}>
        <button
          className="activities"
          data-sound={!unlocked ? "unlock" : undefined}
          onClick={() => {
            unlock();
            stopDriving();
            showOverview();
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
          onClick={() => stopDriving()}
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
              closeMenu();
              showOverview();
            }}
          >
            <Grid3X3 size={17} />
            Activities
          </button>
          <button
            onClick={() => {
              closeMenu();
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
    </>
  );
}
