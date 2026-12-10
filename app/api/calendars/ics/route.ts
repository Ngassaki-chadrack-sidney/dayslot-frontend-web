import { parseIcs } from "@/lib/planner/ics";
import { createClient } from "@/lib/supabase/server";

const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (typeof claims?.claims?.sub !== "string") {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }

  const url = new URL(request.url);
  const target = url.searchParams.get("url");
  const start = url.searchParams.get("start");
  const end = url.searchParams.get("end");

  if (!target || !start || !end) {
    return Response.json({ error: "Paramètres manquants." }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(target.replace(/^webcal:\/\//i, "https://"));
  } catch {
    return Response.json({ error: "Lien invalide." }, { status: 400 });
  }

  if (parsed.protocol !== "https:") {
    return Response.json(
      { error: "Le lien doit être en https." },
      { status: 400 },
    );
  }

  if (
    PRIVATE_HOST.test(parsed.hostname) ||
    parsed.hostname.endsWith(".local")
  ) {
    return Response.json({ error: "Hôte non autorisé." }, { status: 400 });
  }

  const rangeStart = new Date(start);
  const rangeEnd = new Date(end);
  if (
    Number.isNaN(rangeStart.getTime()) ||
    Number.isNaN(rangeEnd.getTime()) ||
    rangeEnd <= rangeStart
  ) {
    return Response.json(
      { error: "Plage de dates invalide." },
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(parsed.toString(), {
      headers: {
        Accept: "text/calendar, text/plain, */*",
        "User-Agent": "dayslot/1.0 (+calendar sync)",
      },
      redirect: "follow",
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return Response.json(
        { error: `Le calendrier a répondu ${response.status}.` },
        { status: 502 },
      );
    }

    const text = await response.text();
    if (text.length > 5_000_000) {
      return Response.json(
        { error: "Calendrier trop volumineux." },
        { status: 413 },
      );
    }

    const events = parseIcs(text, rangeStart, rangeEnd);
    return Response.json(
      { events },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Impossible de récupérer ce calendrier." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
