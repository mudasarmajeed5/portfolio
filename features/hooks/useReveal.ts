"use client";
import { useEffect } from "react";

export function useReveal(section: string) {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      document.documentElement.dataset.motion === "reduced" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        entry.target.classList.add("revealed");
      }
    });
    const elements = document.querySelectorAll(
      ".job, .engineering-card, .project-detail, .project-grid .file-folder",
    );
    elements.forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove("revealed"));
    };
  }, [section]);
}
