import {
  adminClient,
  appUrl,
  exchangeCode,
  fetchGoogleEmail,
  getTokens,
  saveTokens,
  verifyState,
} from "../_shared/google.ts";
import { syncAccount } from "../_shared/sync.ts";

function redirectTo(params: string) {
  return Response.redirect(`${appUrl()}/planner?${params}`, 302);
}

Deno.serve(async (request) => {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (error) {
    return redirectTo(`calendar=error&reason=${encodeURIComponent(error)}`);
  }
  if (!code || !state) {
    return redirectTo("calendar=error&reason=missing_code");
  }

  let userId: string | null = null;
  try {
    userId = await verifyState(state);
  } catch {
    userId = null;
  }
  if (!userId) {
    return redirectTo("calendar=error&reason=invalid_state");
  }

  const admin = adminClient();

  try {
    const tokens = await exchangeCode(code);
    const email = await fetchGoogleEmail(tokens.access_token);

    const { data: account, error: accountError } = await admin
      .from("calendar_accounts")
      .upsert(
        {
          user_id: userId,
          provider: "google",
          external_account: email,
          status: "active",
        },
        { onConflict: "user_id,provider,external_account" },
      )
      .select("id")
      .single();

    if (accountError || !account) {
      throw accountError ?? new Error("account_upsert_failed");
    }

    const previous = await getTokens(admin, account.id).catch(() => null);

    await saveTokens(admin, account.id, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? previous?.refresh_token,
      expires_at: Date.now() + (tokens.expires_in ?? 3600) * 1000,
      scope: tokens.scope,
      token_type: tokens.token_type,
    });

    let warning: string | null = null;
    try {
      await syncAccount(admin, account.id, userId);
    } catch (syncError) {
      warning =
        syncError instanceof Error ? syncError.message : "initial_sync_failed";
      console.error("initial calendar sync failed", syncError);
    }

    return redirectTo(
      warning
        ? `calendar=connected&sync=${encodeURIComponent(warning)}`
        : "calendar=connected",
    );
  } catch (callbackError) {
    console.error("google oauth callback failed", callbackError);
    const message =
      callbackError instanceof Error
        ? callbackError.message
        : "callback_failed";
    return redirectTo(`calendar=error&reason=${encodeURIComponent(message)}`);
  }
});
