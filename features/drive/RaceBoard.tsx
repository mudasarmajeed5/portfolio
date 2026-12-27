import type { Verification } from "./raceSession";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Trophy, X } from "lucide-react";
import { lapCount, formatTime, type Score } from "./race";
import styles from "./RaceBoard.module.css";

export type RacePanel =
  "standings" | "timeout" | { ms: number; verification: Promise<Verification> };
type Props = {
  sign: RefObject<HTMLButtonElement | null>;
  panel: RacePanel | null;
  hidden: boolean;
  onShow: () => void;
  onClose: () => void;
  onStart: () => void;
};

function podium(scores: Score[]) {
  return scores.map(({ name, ms }, i) => (
    <span className={styles.row} key={name}>
      <b>{i + 1}</b>
      <span>{name}</span>
      <time>{formatTime(ms)}</time>
    </span>
  ));
}
export default function RaceBoard({
  sign,
  panel,
  hidden,
  onShow,
  onClose,
  onStart,
}: Props) {
  const [scores, setScores] = useState<Score[]>([]);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (panel && typeof panel === "object") return;
    const controller = new AbortController();
    fetch("/api/laps", {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const list = await response.json();
        if (!controller.signal.aborted) {
          setScores(list);
          setOffline(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setOffline(true);
      });
    return () => controller.abort();
  }, [panel]);
  return (
    <>
      <button
        ref={sign}
        className={styles.sign}
        hidden={hidden}
        onClick={onShow}
        aria-label="Town circuit leaderboard and race"
        aria-describedby="race-standings"
      >
        <strong>
          <Trophy size={14} /> Top 5 <span>· {lapCount} laps</span>
        </strong>
        <span id="race-standings" className={styles.smallBoard}>
          {scores.length
            ? podium(scores)
            : offline
              ? "Offline · Play race"
              : "No scores yet · Play race"}
        </span>
      </button>
      {panel && (
        <Results
          panel={panel}
          scores={scores}
          offline={offline}
          onSaved={(list) => {
            setScores(list);
            setOffline(false);
          }}
          onClose={onClose}
          onStart={onStart}
        />
      )}
    </>
  );
}

function Results({
  panel,
  scores,
  offline,
  onSaved,
  onStart,
  onClose,
}: {
  panel: RacePanel;
  scores: Score[];
  offline: boolean;
  onSaved: (list: Score[]) => void;
  onStart: () => void;
  onClose: () => void;
}) {
  const [verified, setVerified] = useState<Verification | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const result = typeof panel === "object" ? panel : null;
  useEffect(() => {
    void result?.verification.then(setVerified);
  }, [result]);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function submit(form: HTMLFormElement) {
    if (!verified || !("ticket" in verified) || saving) return;
    const name = new FormData(form).get("name");
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/laps", {
        method: "POST",
        signal: AbortSignal.timeout(12000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim",
          name,
          ticket: verified.ticket,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not save your time.");
        return;
      }
      onSaved(data);
      setSaved(true);
    } catch {
      setError("Could not reach the leaderboard. Try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="race-title"
      onCancel={onClose}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (
          !result &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          e.key.toLowerCase() === "p"
        ) {
          e.preventDefault();
          onStart();
        }
      }}
    >
      <button
        className={styles.close}
        aria-label="Close leaderboard"
        onClick={onClose}
      >
        <X size={18} />
      </button>
      <div className={styles.banner} />
      <h2 id="race-title">
        {result
          ? "Race complete!"
          : panel === "timeout"
            ? "Time’s up"
            : "Town circuit"}
      </h2>
      {result ? (
        <>
          <time className={styles.result}>{formatTime(result.ms)}</time>
          {!verified ? (
            <p role="status">Checking your race…</p>
          ) : "error" in verified ? (
            <p role="alert">{verified.error}</p>
          ) : saved ? (
            <p role="status">Race saved. Only your fastest time counts.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submit(e.currentTarget);
              }}
            >
              <label htmlFor="racer">Public racing name</label>
              <div>
                <input
                  id="racer"
                  name="name"
                  placeholder="Your name"
                  required
                  maxLength={20}
                  autoComplete="off"
                />
                <button className={styles.primary} disabled={saving}>
                  {saving ? "Saving…" : "Save time"}
                </button>
              </div>
              {error && <p role="alert">{error}</p>}
            </form>
          )}
        </>
      ) : (
        <p>
          Follow the gold arrows for {lapCount} full laps within five minutes.
          Your total time counts. Press P or tap Play race to start the timer.
        </p>
      )}
      <h3>
        <Trophy size={17} /> Top 5
      </h3>
      {offline ? (
        <p>Leaderboard unavailable. You can still race.</p>
      ) : scores.length ? (
        podium(scores)
      ) : (
        <p>No times yet. Set the first record!</p>
      )}
      <button
        className={result ? styles.secondary : styles.primary}
        disabled={saving}
        onClick={onStart}
      >
        {result || panel === "timeout" ? "Race again" : "Play race"}
      </button>
    </dialog>
  );
}
