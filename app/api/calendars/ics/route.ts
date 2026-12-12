import { parseIcs } from "@/lib/planner/ics";
import { createClient } from "@/lib/supabase/server";

const MAX_REDIRECTS = 5;

function isBlockedHost(rawHostname: string) {
  const hostname = rawHostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (!hostname) return true;
  // Littéraux IPv6 : jamais utilisés par les fournisseurs de calendriers.
  if (hostname.includes(":")) return true;
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return true;
  }

  const ipv4 = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }

  return false;
}

function parseCalendarUrl(value: string) {
  let parsed: URL;
  try {
    parsed = new URL(value.replace(/^webcal:\/\//i, "https://"));
  } catch {
    return { error: "Lien invalide." } as const;
  }
  if (parsed.protocol !== "https:") {
    return { error: "Le lien doit être en https." } as const;
  }
  if (isBlockedHost(parsed.hostname)) {
    return { error: "Hôte non autorisé." } as const;
  }
  return { url: parsed } as const;
}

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

  const checked = parseCalendarUrl(target);
  if ("error" in checked) {
    return Response.json({ error: checked.error }, { status: 400 });
  }
  let parsed = checked.url;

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
    let response: Response | null = null;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      response = await fetch(parsed.toString(), {
        headers: {
          Accept: "text/calendar, text/plain, */*",
          "User-Agent": "dayslot/1.0 (+calendar sync)",
        },
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status < 300 || response.status >= 400) {
        break;
      }

      const location = response.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) {
        return Response.json(
          { error: "Trop de redirections." },
          { status: 502 },
        );
      }

      const next = parseCalendarUrl(new URL(location, parsed).toString());
      if ("error" in next) {
        return Response.json({ error: next.error }, { status: 400 });
      }
      parsed = next.url;
    }

    if (!response || !response.ok) {
      return Response.json(
        { error: `Le calendrier a répondu ${response?.status ?? 502}.` },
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
