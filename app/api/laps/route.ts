import { leaderboard } from "@/lib/laps";
import { verifyLap, maxTicks } from "@/features/drive/race";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function scores(entry?: { name: string; ms: number }) {
  try {
    const board = leaderboard();
    try {
      if (entry) board.save(entry.name, entry.ms);
      return Response.json(board.top(), {
        headers: { "Cache-Control": "no-store" },
      });
    } finally {
      board.close();
    }
  } catch (error) {
    console.error("Race leaderboard unavailable", error);
    return Response.json(
      { error: "Leaderboard unavailable. Try again shortly." },
      { status: 503 },
    );
  }
}

export function GET() {
  return scores();
}
export async function POST(request: Request) {
  const limit = maxTicks + 512;
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > limit
  )
    return new Response(null, { status: 400 });
  const body = await request.text();
  if (body.length > limit) return new Response(null, { status: 413 });
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return new Response(null, { status: 400 });
  }
  const name =
    typeof data?.name === "string"
      ? data.name.normalize("NFKC").trim().replace(/\s+/g, " ")
      : "";
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._’-]{0,19}$/u.test(name))
    return Response.json(
      { error: "Use a name of 1–20 letters or numbers." },
      { status: 400 },
    );
  const ms = verifyLap(data.inputs);
  if (!ms)
    return Response.json(
      { error: "This lap could not be verified." },
      { status: 400 },
    );
  return scores({ name, ms });
}
