# Supabase — schéma versionné

Schéma du projet Supabase distant **`sxtussrxhhrcerdcpxxm`** (org `xyokkejlxechcqvdimtn`, région
`eu-west-1`, Postgres 17.12), reconstruit à l'identique depuis l'historique de migrations du remote.

## Contenu

- `migrations/` — 11 migrations (001→011), contenu **octet pour octet** identique au remote
  (vérifié par MD5 contre `supabase_migrations.schema_migrations.statements`).
- `seed.sql` — seed local (désactivé par défaut ; voir commentaires).
- `tests/rls.test.sql` — garde-fou pgTAP : aucune table `public` sans RLS.
- `functions/` — Edge Functions (M1+).
- `config.jsonc` — config CLI (format 2026). `project_id` = ref du remote.

## Déjà appliqué sur le remote

Les 11 migrations sont déjà appliquées sur `sxtussrxhhrcerdcpxxm`. Ne pas lancer
`supabase db push` sans vérifier : l'historique distant est aligné sur ces versions
(`20261208234027` → `20261208234225`).

## Commandes utiles

```bash
# Lier le projet (nécessite un access token CLI)
npx supabase login
npx supabase link --project-ref sxtussrxhhrcerdcpxxm

# Vérifier la dérive éventuelle entre le repo et le remote
npx supabase db diff --linked

# Développement local complet (Docker requis)
npx supabase start
npx supabase db reset          # rejoue migrations + seed
npx supabase test db           # pgTAP
```

## Régénérer les types

Après toute migration, régénérer `lib/supabase/database.types.ts` :

```bash
npx supabase gen types typescript --linked > lib/supabase/database.types.ts
```

## Note de reconstruction

Sans accès CLI au moment de la mise en place, les fichiers de migration ont été extraits
des statements stockés dans `supabase_migrations.schema_migrations` et validés par MD5.
Quand l'accès CLI sera disponible, `supabase db diff --linked` confirmera l'absence de dérive.
