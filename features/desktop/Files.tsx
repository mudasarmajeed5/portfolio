import { email, summary } from "../profile";
import type { Project } from "@/lib/projects";
import { useEffect, useLayoutEffect } from "react";
import Link from "next/link";
import {
  ProjectDocument,
  ExperienceContent,
  SkillsContent,
  ContactContent,
} from "../ResumeContent";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  FolderOpen as Folder,
  LayoutGrid as Grid3X3,
  List,
  Home,
  ScanEye,
} from "lucide-react";
import ResumeLink from "../ResumeLink";
import ProjectFolder from "../ProjectFolder";
import {
  usePortfolioNavigation,
  type FileSection,
} from "../hooks/usePortfolioNavigation";
import { AboutEngineering } from "../AboutEngineering";

import { apps, folders, type AppId } from "./apps";
import type { RefObject } from "react";
type Props = {
  projects: Project[];
  navigation: ReturnType<typeof usePortfolioNavigation>;
  projectIndex: number;
  contentRef: RefObject<HTMLDivElement | null>;
  launch: (id: AppId) => void;
  reduced: boolean;
  list: boolean;
  setList: (list: boolean) => void;
  active: boolean;
};
export default function Files({
  projects,
  navigation,
  projectIndex,
  contentRef,
  launch,
  reduced,
  list,
  setList,
  active,
}: Props) {
  const {
    location: { section: fileSection },
    navigate,
    back,
    forward,
    canBack,
    canForward,
  } = navigation;
  const selected = projects[projectIndex];
  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [contentRef, fileSection, selected]);
  useEffect(() => {
    const handleNavigation = (event: KeyboardEvent) => {
      if (
        !active ||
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
  }, [active, canBack, canForward, back, forward]);

  function content(id: Exclude<FileSection, "projects" | "home">) {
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
    return <ContactContent />;
  }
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
        {folders.map((app) => (
          <button
            key={app.id}
            className={fileSection === app.id ? "selected" : ""}
            aria-current={fileSection === app.id ? "page" : undefined}
            onClick={() => {
              navigate(app.id);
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
              <button className="crumb" onClick={() => navigate("projects")}>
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
          {["home", "projects", "experience", "skills", "about", "contact"].map(
            (section) => (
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
            ),
          )}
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
              {folders.map((app) => (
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
}
