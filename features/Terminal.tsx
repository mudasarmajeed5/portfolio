"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/projects";
import { skillGroups } from "./skills/skillGroups";

export default function Terminal({
  projects,
  active,
}: {
  projects: Project[];
  active: boolean;
}) {
  const [lines, setLines] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (active) input.current?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    input.current?.scrollIntoView({ block: "end", behavior: "instant" });
  }, [lines]);
  const commands = new Map([
    ["help", "about    skills    projects    contact    clear"],
    [
      "about",
      "Mudassar Majeed · Software Engineer\nI build full-stack web applications and AI tools with TypeScript, Next.js, Node.js and Bun.",
    ],
    [
      "skills",
      skillGroups
        .map(
          (g) =>
            g.title + " — " + g.branches.flatMap((b) => b.skills).join(", "),
        )
        .join("\n"),
    ],
    [
      "projects",
      projects
        .map(
          (p) =>
            p.title + " — " + p.text + "\n" + (p.liveUrl || p.repository || ""),
        )
        .join("\n\n"),
    ],
    [
      "contact",
      "mudasarmajeed5@proton.me\ngithub.com/mudasarmajeed5\nlinkedin.com/in/mudasarmajeed5",
    ],
  ]);
  return (
    <form
      className="terminal"
      onSubmit={(event) => {
        event.preventDefault();
        const field = input.current!;
        const command = field.value.trim().toLowerCase();
        field.value = "";
        if (!command) return;
        setLines((previous) =>
          command === "clear"
            ? []
            : [
                ...previous.slice(-49),
                "$ " +
                  command +
                  "\n" +
                  (commands.get(command) ??
                    "Unknown command. Type help for commands."),
              ],
        );
      }}
    >
      <strong>mudassar@portfolio ~</strong>
      <p>Type help to list commands.</p>
      <div role="log">
        {lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <label>
        ${" "}
        <input
          ref={input}
          aria-label="Terminal command"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </label>
    </form>
  );
}
