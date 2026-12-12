import { json, preflight } from "../_shared/http.ts";
import {
  adminClient,
  deleteTokens,
  getTokens,
  requireUser,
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

  const body = (await request.json().catch(() => ({}))) as {
    account_id?: string;
  };
  if (!body.account_id) {
    return json({ error: "missing_account_id" }, 400);
  }

  const { data: account, error: accountError } = await admin
    .from("calendar_accounts")
    .select("id")
    .eq("id", body.account_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (accountError) {
    return json({ error: accountError.message }, 500);
  }
  if (!account) {
    return json({ error: "account_not_found" }, 404);
  }

  try {
    const tokens = await getTokens(admin, account.id);
    const token = tokens?.refresh_token ?? tokens?.access_token;
    if (token) {
      await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        },
      ).catch(() => undefined);
    }

    await deleteTokens(admin, account.id);

    const { error: deleteError } = await admin
      .from("calendar_accounts")
      .delete()
      .eq("id", account.id)
      .eq("user_id", user.id);
    if (deleteError) {
      throw deleteError;
    }

    return json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "disconnect_failed";
    return json({ error: message }, 500);
  }
});
