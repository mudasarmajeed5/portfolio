import { Volume2, VolumeX } from "lucide-react";
import { useAppearance, themes, accents } from "../hooks/useAppearance";

export default function Appearance({
  appearance,
  soundEnabled,
  toggleSound,
}: {
  appearance: ReturnType<typeof useAppearance>;
  soundEnabled: boolean;
  toggleSound: () => void;
}) {
  const { theme, accent, wallpaper, reduced, update } = appearance;
  return (
    <article className="document-app">
      <h1>Appearance</h1>
      <p className="muted">Graphite is dark. Forest and Glacier are light.</p>
      <div className="wallpaper-grid">
        {themes.map((t) => (
          <button
            key={t.id}
            aria-pressed={theme === t.id}
            onClick={() => update({ theme: t.id })}
          >
            <span style={{ backgroundImage: `url(${t.image})` }} />
            <strong>
              {t.name}
              <i style={{ background: t.color }} />
            </strong>
            <small>{theme === t.id ? "Selected" : "Use theme"}</small>
          </button>
        ))}
      </div>
      <div className="preferences">
        <label>
          Accent{" "}
          <select
            value={accent}
            onChange={(e) => update({ accent: e.target.value })}
          >
            {accents.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Wallpaper{" "}
          <select
            value={wallpaper}
            onChange={(e) => update({ wallpaper: e.target.value })}
          >
            <option value="auto">Match theme</option>
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button
          role="switch"
          aria-checked={reduced}
          onClick={() => update({ reduced: !reduced })}
        >
          Reduce motion <span className="switch" />
        </button>
      </div>
      <button
        className="sound-preference"
        data-sound="toggle"
        aria-pressed={soundEnabled}
        onClick={toggleSound}
      >
        {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />} Desktop
        sounds <strong>{soundEnabled ? "On" : "Off"}</strong>
      </button>
      <p className="settings-note">
        Your choice is saved on this device and applies to the entire desktop.
      </p>
    </article>
  );
}
