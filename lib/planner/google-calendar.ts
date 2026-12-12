import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

export type GoogleSyncResult = {
  results: { account_id: string; calendars?: number; events?: number }[];
  errors: { account_id: string; message: string }[];
};

const ERROR_LABELS: Record<string, string> = {
  unauthorized: "Session expirée, reconnecte-toi.",
  access_denied: "Tu as refusé l'accès à Google Calendar.",
  invalid_state: "La demande de connexion a expiré, réessaie.",
  missing_code: "Google n'a pas renvoyé de code d'autorisation.",
  missing_tokens: "Compte Google à reconnecter.",
  missing_refresh_token: "Compte Google à reconnecter.",
  account_not_found: "Compte introuvable.",
};

/** Transforme un code d'erreur des Edge Functions en message lisible. */
export function describeCalendarError(code: string | null | undefined) {
  if (!code) {
    return "Une erreur est survenue avec Google Calendar.";
  }
  if (ERROR_LABELS[code]) {
    return ERROR_LABELS[code];
  }
  if (code.startsWith("missing_env_")) {
    return "Google Calendar n'est pas configuré sur le serveur.";
  }
  if (code.includes("invalid_grant")) {
    return "Compte Google à reconnecter.";
  }
  return "Une erreur est survenue avec Google Calendar.";
}

async function readFunctionError(error: unknown) {
  const context = (error as { context?: unknown } | null)?.context;
  if (context instanceof Response) {
    try {
      const body = (await context.clone().json()) as { error?: string };
      if (body?.error) {
        return body.error;
      }
    } catch {
      // corps non JSON : on retombe sur le message de l'erreur
    }
  }
  return error instanceof Error ? error.message : "unknown_error";
}

export async function getGoogleConnectUrl(client: Client) {
  const { data, error } = await client.functions.invoke<{ url?: string }>(
    "google-oauth-start",
    { method: "POST" },
  );
  if (error) {
    throw new Error(await readFunctionError(error));
  }
  if (!data?.url) {
    throw new Error("missing_url");
  }
  return data.url;
}

export async function syncGoogleCalendars(client: Client) {
  const { data, error } = await client.functions.invoke<GoogleSyncResult>(
    "google-sync",
    { method: "POST" },
  );
  if (error) {
    throw new Error(await readFunctionError(error));
  }
  return data ?? { results: [], errors: [] };
}

export async function disconnectGoogleAccount(
  client: Client,
  accountId: string,
) {
  const { error } = await client.functions.invoke("google-disconnect", {
    method: "POST",
    body: { account_id: accountId },
  });
  if (error) {
    throw new Error(await readFunctionError(error));
  }
}
