# Edge Functions

Ce dossier accueillera les Edge Functions Deno (M1+). Voir
`docs/03-EDGE-FUNCTIONS-ET-SECURITE.md`.

Prévues :

- `materialize-recurrences` — génération des instances récurrentes (M1)
- `rollover` — calcul des déplacements puis `apply_rollover` (M1)
- `google-oauth`, `google-sync`, `renew-google-channels` (M2)
- `export-data`, `delete-account` (M1/M2)
- `email-inbound` (M2)

Chaque fonction vit dans `supabase/functions/<nom>/index.ts` et est déployée via
`supabase functions deploy <nom>`.

## Google Calendar

Fonctions : `google-oauth-start`, `google-oauth-callback`, `google-sync`,
`google-disconnect` (code partagé dans `_shared/`, importé avec `../_shared/`).

```bash
supabase functions deploy google-oauth-start
supabase functions deploy google-oauth-callback --no-verify-jwt
supabase functions deploy google-sync
supabase functions deploy google-disconnect
```

`google-oauth-callback` est appelée par Google (redirection du navigateur, sans
JWT Supabase) : elle doit être déployée avec `--no-verify-jwt`. Elle protège le
flux avec un `state` signé (HMAC, 10 min).

Secrets à définir (`supabase secrets set ...`) :

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `APP_URL` (ex. `https://ton-domaine.com`, sinon `http://localhost:3000`)
- `OAUTH_STATE_SECRET` (recommandé ; sinon `GOOGLE_CLIENT_SECRET` est utilisé)
- `GOOGLE_REDIRECT_URI` (optionnel, par défaut
  `<SUPABASE_URL>/functions/v1/google-oauth-callback`) — cette URL doit être
  déclarée comme « URI de redirection autorisée » dans la console Google Cloud.
