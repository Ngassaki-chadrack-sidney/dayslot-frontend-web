import { json, preflight } from "../_shared/http.ts";
import {
  GOOGLE_SCOPES,
  adminClient,
  googleConfig,
  requireUser,
  signState,
} from "../_shared/google.ts";

Deno.serve(async (request) => {
  const options = preflight(request);
  if (options) {
    return options;
  }
  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405);
  }

  const admin = adminClient();
  const user = await requireUser(request, admin);
  if (!user) {
    return json({ error: "unauthorized" }, 401);
  }

  try {
    const { clientId, redirectUri } = googleConfig();
    const state = await signState(user.id);
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", GOOGLE_SCOPES);
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("include_granted_scopes", "true");
    url.searchParams.set("state", state);
    return json({ url: url.toString() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return json({ error: message }, 500);
  }
});
