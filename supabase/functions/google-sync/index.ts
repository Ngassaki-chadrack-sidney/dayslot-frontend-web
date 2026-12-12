import { json, preflight } from "../_shared/http.ts";
import { adminClient, requireUser } from "../_shared/google.ts";
import { syncAccount } from "../_shared/sync.ts";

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

  const { data: accounts, error } = await admin
    .from("calendar_accounts")
    .select("id,status")
    .eq("user_id", user.id)
    .eq("provider", "google");

  if (error) {
    return json({ error: error.message }, 500);
  }

  const results: Record<string, unknown>[] = [];
  const errors: { account_id: string; message: string }[] = [];

  for (const account of accounts ?? []) {
    try {
      const summary = await syncAccount(admin, account.id, user.id);
      results.push({ account_id: account.id, ...summary });
    } catch (syncError) {
      const message =
        syncError instanceof Error ? syncError.message : "sync_failed";
      errors.push({ account_id: account.id, message });

      const needsReauth =
        message.includes("invalid_grant") ||
        message.includes("missing_refresh_token") ||
        message.includes("missing_tokens");
      await admin
        .from("calendar_accounts")
        .update({ status: needsReauth ? "needs_reauth" : "error" })
        .eq("id", account.id)
        .eq("user_id", user.id);
    }
  }

  return json({ results, errors });
});
