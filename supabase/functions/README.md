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
