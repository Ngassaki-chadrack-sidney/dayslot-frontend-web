import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events",
].join(" ");

export type GoogleAccountTokens = {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  scope?: string;
  token_type?: string;
};

export type GoogleCalendar = {
  id: string;
  summary?: string;
  summaryOverride?: string;
  backgroundColor?: string;
  timeZone?: string;
  accessRole?: string;
  deleted?: boolean;
  primary?: boolean;
};

export type GoogleEvent = {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string; timeZone?: string };
  etag?: string;
  htmlLink?: string;
  updated?: string;
  attendees?: { self?: boolean; responseStatus?: string }[];
  extendedProperties?: { private?: Record<string, string> };
};

export type GoogleTokenResponse = {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
};

function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`missing_env_${name}`);
  }
  return value;
}

export function adminClient(): SupabaseClient {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function googleConfig() {
  const clientId = env("GOOGLE_CLIENT_ID");
  const clientSecret = env("GOOGLE_CLIENT_SECRET");
  const redirectUri =
    Deno.env.get("GOOGLE_REDIRECT_URI") ??
    `${env("SUPABASE_URL")}/functions/v1/google-oauth-callback`;
  return { clientId, clientSecret, redirectUri };
}

export function appUrl() {
  return (Deno.env.get("APP_URL") ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

function stateSecret() {
  const value =
    Deno.env.get("OAUTH_STATE_SECRET") ?? Deno.env.get("GOOGLE_CLIENT_SECRET");
  if (!value) {
    throw new Error("missing_state_secret");
  }
  return value;
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(value: string) {
  const padded = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)),
  );
}

async function hmacVerify(secret: string, data: string, signature: Uint8Array) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    new TextEncoder().encode(data),
  );
}

export async function signState(userId: string) {
  const payload = {
    sub: userId,
    nonce: crypto.randomUUID(),
    exp: Date.now() + 10 * 60 * 1000,
  };
  const body = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  const signature = bytesToBase64Url(await hmac(stateSecret(), body));
  return `${body}.${signature}`;
}

export async function verifyState(state: string) {
  const [body, signature] = state.split(".");
  if (!body || !signature) {
    return null;
  }
  const valid = await hmacVerify(
    stateSecret(),
    body,
    base64UrlToBytes(signature),
  );
  if (!valid) {
    return null;
  }
  try {
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(body)),
    ) as { sub?: string; exp?: number };
    if (!payload.sub || typeof payload.exp !== "number") {
      return null;
    }
    if (payload.exp < Date.now()) {
      return null;
    }
    return payload.sub;
  } catch {
    return null;
  }
}

export async function requireUser(request: Request, admin: SupabaseClient) {
  const header = request.headers.get("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    return null;
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    return null;
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error) {
    return null;
  }
  return data.user ?? null;
}

export async function exchangeCode(code: string) {
  const { clientId, clientSecret, redirectUri } = googleConfig();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`google_token_exchange_failed:${text.slice(0, 200)}`);
  }
  return JSON.parse(text) as GoogleTokenResponse;
}

export async function refreshAccessToken(refreshToken: string) {
  const { clientId, clientSecret } = googleConfig();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`google_token_refresh_failed:${text.slice(0, 200)}`);
  }
  return JSON.parse(text) as GoogleTokenResponse;
}

export async function fetchGoogleEmail(accessToken: string) {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) {
    throw new Error("google_userinfo_failed");
  }
  const data = (await response.json()) as { email?: string };
  if (!data.email) {
    throw new Error("google_email_missing");
  }
  return data.email;
}

export async function googleJson<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {},
) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let data: T | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = null;
    }
  }
  return { response, data, text };
}

export async function getTokens(
  admin: SupabaseClient,
  accountId: string,
): Promise<GoogleAccountTokens | null> {
  const { data, error } = await admin.rpc("calendar_read_secret", {
    p_account_id: accountId,
  });
  if (error) {
    throw error;
  }
  return (data as GoogleAccountTokens | null) ?? null;
}

export async function saveTokens(
  admin: SupabaseClient,
  accountId: string,
  tokens: GoogleAccountTokens,
) {
  const { error } = await admin.rpc("calendar_store_secret", {
    p_account_id: accountId,
    p_payload: tokens,
  });
  if (error) {
    throw error;
  }
}

export async function deleteTokens(admin: SupabaseClient, accountId: string) {
  const { error } = await admin.rpc("calendar_delete_secret", {
    p_account_id: accountId,
  });
  if (error) {
    throw error;
  }
}

export async function ensureAccessToken(
  admin: SupabaseClient,
  accountId: string,
) {
  const tokens = await getTokens(admin, accountId);
  if (!tokens) {
    throw new Error("missing_tokens");
  }
  if (tokens.expires_at && tokens.expires_at > Date.now() + 60_000) {
    return tokens;
  }
  if (!tokens.refresh_token) {
    throw new Error("missing_refresh_token");
  }
  const refreshed = await refreshAccessToken(tokens.refresh_token);
  const next: GoogleAccountTokens = {
    ...tokens,
    ...refreshed,
    refresh_token: refreshed.refresh_token ?? tokens.refresh_token,
    expires_at: Date.now() + (refreshed.expires_in ?? 3600) * 1000,
  };
  await saveTokens(admin, accountId, next);
  return next;
}
