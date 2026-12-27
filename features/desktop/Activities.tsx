import { useState } from "react";
import type { Project } from "@/lib/projects";
import Link from "next/link";
import { ChevronRight, LockKeyhole, Search, ScanEye, X } from "lucide-react";
import { themes } from "../hooks/useAppearance";
import { type FileSection } from "../hooks/usePortfolioNavigation";
import { useSwipeAction } from "../hooks/useSwipeAction";

import { apps, type AppId } from "./apps";

export default function Activities({
  compact,
  open,
  minimized,
  front,
  fileSection,
  selected,
  theme,
  launch,
  restore,
  close,
  minimizeAll,
  lock,
}: {
  compact: boolean;
  open: AppId[];
  minimized: AppId[];
  front?: AppId;
  fileSection: FileSection;
  selected: Project | null;
  theme: string;
  launch: (id: AppId) => void;
  restore: (id: AppId) => void;
  close: () => void;
  minimizeAll: () => void;
  lock: () => void;
}) {
  const [query, setQuery] = useState("");
  const lockGesture = useSwipeAction(lock);
  return (
    <>
      {compact && (
        <button
          className="mobile-menu-backdrop"
          tabIndex={-1}
          aria-label="Close applications"
          onClick={() => close()}
        />
      )}
      <section
        id="portfolio-app-menu"
        className="overview"
        role="dialog"
        aria-modal="true"
        aria-label="Applications"
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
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
          onClick={() => close()}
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
                minimizeAll();
                close();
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
                compact || app.name.toLowerCase().includes(query.toLowerCase()),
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
          onClick={lock}
        >
          <LockKeyhole size={16} /> Lock desktop
        </button>
      </section>
    </>
  );
}
