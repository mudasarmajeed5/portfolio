"use client";
import { email, jobs } from "./profile";

import { useState } from "react";
import Image from "next/image";
import { FolderOpen, Mail } from "lucide-react";
import dynamic from "next/dynamic";
const SkillsMap = dynamic(() => import("./skills/SkillsMap"));
import ProjectFolder from "./ProjectFolder";
import type { Project } from "@/lib/projects";

export function Cover({ image, title }: { image?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="project-cover">
      {image && !failed ? (
        <Image
          src={image}
          alt={title}
          fill
          unoptimized
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <FolderOpen size={52} strokeWidth={1.5} />
          <span>{title}</span>
        </>
      )}
    </div>
  );
}
export function ProjectDocument({ project }: { project: Project }) {
  return (
    <article className="project-detail">
      {project.image && (
        <Cover
          key={project.image}
          image={project.image}
          title={project.title}
        />
      )}
      <header className="project-header">
        <ProjectFolder slug={project.slug} />
        <div className="project-title">
          <h1>{project.title}</h1>
          <span>
            {project.kind}
            {project.period && " · " + project.period}
          </span>
        </div>
        {(project.liveUrl || project.repository) && (
          <div className="project-actions">
            {project.liveUrl && (
              <a
                className="primary"
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${project.title} live app (opens in a new tab)`}
              >
                Visit live app ↗
              </a>
            )}
            {project.repository && (
              <a
                className="project-source"
                href={project.repository}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub ↗
              </a>
            )}
          </div>
        )}
      </header>
      <p className="project-summary">{project.text}</p>
      <div className="skill-chips">
        {project.tech.split("·").map((t) => (
          <span key={t}>{t.trim()}</span>
        ))}
      </div>
      {project.body.split(/\n\s*\n/).map((paragraph, index) => {
        const image = paragraph.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (image)
          return (
            <Cover
              key={index}
              image={image[2]}
              title={image[1] || project.title}
            />
          );
        if (paragraph.trim() === project.text) return null;
        if (/^[-*] /.test(paragraph))
          return (
            <ul key={index}>
              {paragraph
                .split("\n")
                .filter(Boolean)
                .map((line, i) => (
                  <li key={i}>{line.replace(/^[-*] /, "")}</li>
                ))}
            </ul>
          );
        if (paragraph.startsWith("#"))
          return <h2 key={index}>{paragraph.replace(/^#+\s*/, "")}</h2>;
        return <p key={index}>{paragraph}</p>;
      })}
    </article>
  );
}
export function ExperienceContent() {
  return (
    <article className="document-app">
      <h1>Experience</h1>
      <p className="muted">
        3+ years building production web applications with TypeScript and
        Node.js.
      </p>
      <div className="experience-layout">
        <div className="experience-list">
          {jobs.map((job) => (
            <section className="job" key={job.company}>
              <time className="job-date">{job.date}</time>
              <div>
                <h2>{job.role}</h2>
                <strong>{job.company}</strong>
                <ul>
                  {job.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
export function SkillsContent({ reduced = false }: { reduced?: boolean }) {
  return (
    <article className="document-app">
      <h1>Skills & education</h1>
      <p className="muted">
        Explore the tools and practices I use in production and at home.
      </p>
      <SkillsMap reducedMotion={reduced} />
      <div className="education">
        <h2>Self-hosted infrastructure</h2>
        <p>
          I run a Linux home lab around the clock for my household and friends.
          I manage the containers, networking, firewalls and access controls for
          services including open-source cloud storage and photo management.
        </p>
        <h2>Education</h2>
        <strong>Air University, Islamabad</strong>
        <p>B.S. Software Engineering</p>
      </div>
    </article>
  );
}
export function ContactContent() {
  return (
    <article className="document-app contact-app">
      <div className="contact-icon">
        <Mail size={36} />
      </div>
      <h1>Say hello.</h1>
      <p>
        Have a project in mind or an opportunity to share?
        <br />
        I’d love to hear about it.
      </p>
      <a className="primary" href={`mailto:${email}`}>
        <Mail size={17} /> {email}
      </a>
      <div className="contact-links">
        <a
          href="https://github.com/mudasarmajeed5"
          target="_blank"
          rel="noreferrer"
        >
          GitHub ↗
        </a>
        <a
          href="https://linkedin.com/in/mudasarmajeed5"
          target="_blank"
          rel="noreferrer"
        >
          LinkedIn ↗
        </a>
      </div>
      <small>Rawalpindi, Pakistan</small>
    </article>
  );
}
