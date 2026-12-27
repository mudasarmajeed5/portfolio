import { leaderboard } from "@/lib/laps";
import { maxTicks } from "@/features/drive/race";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let shared: ReturnType<typeof leaderboard> | undefined;
async function withBoard(
  action: (board: ReturnType<typeof leaderboard>) => Promise<Response>,
) {
  try {
    shared ??= leaderboard();
    return await action(shared);
  } catch (error) {
    console.error(
      "Race leaderboard unavailable",
      error instanceof Error ? error.name : "Unknown",
    );
    return Response.json(
      { error: "Leaderboard unavailable. Try again shortly." },
      { status: 503 },
    );
  }
}

export function GET() {
  return withBoard(async (board) =>
    Response.json(await board.top(), {
      headers: { "Cache-Control": "no-store" },
    }),
  );
}
export async function POST(request: Request) {
  const received = Date.now();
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
  if (data?.action === "start")
    return withBoard(async (board) =>
      Response.json({ id: await board.start(received) }),
    );
  if (data?.action === "finish" && typeof data.id === "string") {
    return withBoard(async (board) => {
      const finish = await board.finish(data.id, data.inputs, received);
      return finish
        ? Response.json(finish)
        : Response.json(
            { error: "Race timing or replay could not be verified." },
            { status: 400 },
          );
    });
  }
  if (data?.action !== "claim" || typeof data.ticket !== "string")
    return Response.json(
      { error: "A verified finish is required." },
      { status: 400 },
    );
  const name =
    typeof data?.name === "string"
      ? data.name.normalize("NFKC").trim().replace(/\s+/g, " ")
      : "";
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._’-]{0,19}$/u.test(name))
    return Response.json(
      { error: "Use a name of 1–20 letters or numbers." },
      { status: 400 },
    );
  return withBoard(async (board) =>
    (await board.claim(data.ticket, name, received))
      ? Response.json(await board.top())
      : Response.json(
          { error: "This finish has expired or was already submitted." },
          { status: 400 },
        ),
  );
}
