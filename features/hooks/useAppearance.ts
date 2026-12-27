"use client";
import { useEffect, useState } from "react";

export const themes = [
  { id: "mint", name: "Graphite", image: "/wallpaper2.jpg", color: "#50e3a4" },
  { id: "green", name: "Forest", image: "/wallpaper1.jpg", color: "#34c779" },
  { id: "blue", name: "Glacier", image: "/wallpaper3.jpg", color: "#287bd1" },
];
export const accents = ["Default", "Mint", "Blue", "Amber"];
const defaults = {
  theme: "mint",
  wallpaper: "auto",
  accent: "Default",
  reduced: false,
};

export function useAppearance() {
  const [prefs, setPrefs] = useState(defaults);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(
          localStorage.getItem("portfolio-appearance") || "{}",
        );
        const theme = localStorage.getItem("portfolio-theme");
        setPrefs({
          theme: themes.find((t) => t.id === theme)?.id || defaults.theme,
          wallpaper:
            themes.find((t) => t.id === saved.wallpaper)?.id ||
            defaults.wallpaper,
          accent: accents.find((a) => a === saved.accent) || defaults.accent,
          reduced: saved.reduced === true,
        });
      } catch {}
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.accent = prefs.accent;
    root.dataset.motion = prefs.reduced ? "reduced" : "system";
    const wallpaper = themes.find((t) => t.id === prefs.wallpaper);
    if (wallpaper)
      root.style.setProperty("--wall", `url("${wallpaper.image}")`);
    else root.style.removeProperty("--wall");
  }, [prefs]);
  function update(patch: Partial<typeof defaults>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem("portfolio-theme", next.theme);
      localStorage.setItem("portfolio-appearance", JSON.stringify(next));
    } catch {}
  }
  return { ...prefs, update };
}
