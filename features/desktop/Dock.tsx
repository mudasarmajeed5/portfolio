import { LayoutGrid as Grid3X3 } from "lucide-react";
import { type FileSection } from "../hooks/usePortfolioNavigation";

import { apps, type AppId } from "./apps";

export default function Dock({
  dockHidden,
  overview,
  driving,
  open,
  front,
  fileSection,
  launch,
  setOverview,
}: {
  dockHidden: boolean;
  overview: boolean;
  driving: boolean;
  open: AppId[];
  front?: AppId;
  fileSection: FileSection;
  launch: (id: AppId) => void;
  setOverview: (show: boolean) => void;
}) {
  return (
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
            (front === "projects" ? fileSection === app.id : front === app.id)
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
  );
}
