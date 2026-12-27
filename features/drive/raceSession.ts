async function post(body: object) {
  const response = await fetch("/api/laps", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 400) return null;
  if (!response.ok) throw Error("Leaderboard unavailable");
  return response.json();
}
export async function registerStart(): Promise<string | null> {
  try {
    return (await post({ action: "start" }))?.id ?? null;
  } catch {
    return null;
  }
}
export type Verification = { ticket: string } | { error: string };
export async function registerFinish(
  start: Promise<string | null>,
  inputs: string,
  ms: number,
): Promise<Verification> {
  const offline = { error: "Leaderboard unavailable. This race is unranked." };
  try {
    const id = await start;
    if (!id) return offline;
    const result = await post({ action: "finish", id, inputs });
    if (result?.ticket && result.ms === ms) return { ticket: result.ticket };
    return {
      error:
        "Race timing or replay could not be verified. This race is unranked.",
    };
  } catch {
    return offline;
  }
}
