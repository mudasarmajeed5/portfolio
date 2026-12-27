"use client";
import { useEffect } from "react";

export function useReveal() {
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
      ".full-preview :is(.job, .engineering-card, .project-detail)",
    );
    elements.forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(element);
      }
    });
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove("revealed"));
    };
  }, []);
}
