# BACKEND 1/3 — Architecture Supabase

> Remplace la série AdonisJS (archivée dans `_archive-adonisjs/`). Série : `01-SUPABASE-ARCHITECTURE.md` · `02-DONNEES-SQL-RLS.md` · `03-EDGE-FUNCTIONS-ET-SECURITE.md`. Les calendriers Google/Apple sont dans `../calendar/CALENDARS.md`.

## 1. Principe

Plus de serveur d'API maison. Les clients (Next.js et React Native) parlent **directement** à Supabase avec `supabase-js` :

```
Web (Next.js) ─┐                          ┌─ PostgreSQL (tables + RLS + fonctions SQL)
               ├─► supabase-js ─► Supabase├─ Auth (email, Google, Apple)
Mobile (RN)  ──┘                          ├─ Realtime (changements de lignes)
                                          ├─ Storage (pièces jointes)
                                          ├─ Edge Functions (Deno : OAuth calendriers, webhooks, jobs)
                                          └─ pg_cron / pg_net (rollover, récurrences, renouvellements)
```

La sécurité ne vient plus du « contrôleur » mais de **Row Level Security (RLS)** : chaque table a des policies, sinon rien n'est lisible.

## 2. Ce qui remplace quoi

| Avant (AdonisJS)          | Maintenant (Supabase)                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| Routes REST + contrôleurs | `supabase-js` (`from('tasks').select()…`) + **fonctions SQL (RPC)** pour les opérations atomiques |
| Policies Bouncer          | **Policies RLS**                                                                                  |
| Validation VineJS         | `CHECK`/types SQL + **Zod** côté client (schémas partagés) + validation dans les Edge Functions   |
| Tokens d'accès maison     | **Supabase Auth** (JWT + refresh)                                                                 |
| `@adonisjs/drive`         | **Supabase Storage** (bucket privé, policies, URLs signées)                                       |
| Transmit (SSE)            | **Supabase Realtime**                                                                             |
| Queue / scheduler         | **pg_cron** + `pg_net` → Edge Functions                                                           |
| Lucid migrations          | **Supabase CLI** (`supabase/migrations/*.sql`)                                                    |
| Client typé Tuyau         | **`supabase gen types typescript`**                                                               |
| OpenAPI                   | Types générés + doc des RPC dans le repo                                                          |

## 3. Quand utiliser quoi

| Besoin                                                                                                  | Outil                                                   | Pourquoi                                                               |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------- |
| CRUD simple (tâches, listes, labels, sous-tâches)                                                       | `supabase-js` + RLS                                     | Pas de code serveur                                                    |
| Opération multi-lignes atomique (compléter une tâche, arrêter un timer, rouler, instancier un template) | **Fonction SQL (RPC)** `security invoker`               | Transaction unique, règles métier au même endroit                      |
| Appel d'une API externe avec un secret (Google, CalDAV, email entrant)                                  | **Edge Function**                                       | Les secrets ne vont jamais dans le client                              |
| Tâche planifiée                                                                                         | **pg_cron** (SQL) ou pg_cron → `pg_net` → Edge Function | Rollover, génération des récurrences, renouvellement des canaux Google |
| Fichiers                                                                                                | Storage                                                 | Policies par dossier utilisateur                                       |
| Temps réel                                                                                              | Realtime                                                | Synchronisation web ↔ mobile                                           |

Règle : **le plus possible en SQL/RLS, une Edge Function seulement quand un secret ou un service externe est nécessaire.**

## 4. Structure du dépôt

```
planner/
├─ apps/
│  ├─ web/                 # Next.js + shadcn/ui
│  └─ mobile/              # Expo + Expo UI
├─ packages/
│  ├─ shared/              # Zod, fractional indexing, quick-capture parser, dates
│  ├─ supabase/            # types générés, requêtes/hooks TanStack Query partagés
│  └─ design-tokens/
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/          # SQL versionné
│  ├─ functions/           # Edge Functions (google-oauth, google-sync, email-inbound, …)
│  ├─ seed.sql
│  └─ tests/               # pgTAP (RLS)
└─ docs/
```

## 5. Authentification

| Cas                                            | Décision                                                                                                                                                                                                                                                                               |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Méthodes                                       | Email + mot de passe, **Google**, **Sign in with Apple**                                                                                                                                                                                                                               |
| Web                                            | `@supabase/ssr` : session en **cookies** (jamais `localStorage`), client serveur pour les Server Components / route handlers, middleware de rafraîchissement                                                                                                                           |
| Mobile                                         | `supabase-js` avec stockage de session sécurisé (`expo-secure-store`, avec chiffrement pour les grosses valeurs) ; démarrer/arrêter l'auto-refresh selon `AppState`                                                                                                                    |
| Apple                                          | **Sign in with Apple est obligatoire sur iOS dès qu'on propose un autre login social** (Google). Prévoir dès le MVP.                                                                                                                                                                   |
| Connexion « login » ≠ connexion « calendrier » | **Ne pas** utiliser le login Google pour accéder à Google Calendar. Supabase ne conserve pas durablement le `provider_token` Google (il disparaît au premier refresh de la session). On fait une **connexion calendrier séparée** (voir CALENDARS) et on stocke nous-mêmes les tokens. |

À la création d'un utilisateur : un **trigger** sur `auth.users` crée `profiles`, `user_settings` et la liste Brain dump.

## 6. Temps réel

- Abonnement `postgres_changes` sur `tasks`, `lists`, `labels`, `subtasks`, `time_entries`, filtré par `user_id=eq.<id>` ; les policies RLS s'appliquent.
- **Suppressions** : on utilise le **soft delete** (`deleted_at`) → c'est un `UPDATE`, donc filtrable et sécurisé ; évite les limites des événements `DELETE`.
- Le client ignore les événements portant son `client_mutation_id`.
- À la reconnexion / retour au premier plan : **refetch** des plages visibles (le realtime accélère, il n'est pas la source de vérité).
- Mobile : couper la connexion en arrière-plan, la rouvrir au premier plan.

## 7. Jobs planifiés (pg_cron)

| Job                         | Fréquence         | Fait                                                                                                               |
| --------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `rollover_due_users()`      | toutes les 15 min | Roule les tâches des utilisateurs dont minuit local vient de passer ; idempotent via `profiles.last_rollover_date` |
| `materialize_recurrences()` | quotidien         | Génère les instances à venir (horizon 30 j) via Edge Function (lib RRULE)                                          |
| `purge_soft_deleted()`      | quotidien         | Supprime définitivement les lignes `deleted_at` > 30 j                                                             |
| `renew_google_channels()`   | quotidien         | Renouvelle les canaux de notification Google qui expirent                                                          |
| `cleanup_idempotency()`     | quotidien         | Purge des clés d'idempotence                                                                                       |

`pg_cron` appelle soit une fonction SQL (cas simples), soit `pg_net.http_post` vers une Edge Function avec un secret partagé.

## 8. Environnements et déploiement

- **Local** : `supabase start` (Docker) ; migrations et seed rejouables.
- **Staging** et **production** : deux projets Supabase distincts ; `supabase link` + `supabase db push`.
- **CI** : lint, typecheck, `supabase db reset` + tests pgTAP, tests unitaires, build web.
- **Secrets** : variables d'environnement des Edge Functions (`supabase secrets set`) ; la clé `service_role` n'existe **que** côté Edge Functions/CI, jamais dans une app.
- Web sur Vercel ; mobile via EAS Build.
- Sauvegardes : activer les sauvegardes du projet et faire un export `pg_dump` régulier hors Supabase.

> ⚠️ **À vérifier dans ton offre Supabase** (les limites changent) : mise en pause des projets gratuits après inactivité, quotas Realtime, durée d'exécution/quotas des Edge Functions, disponibilité de pg_cron/pg_net/Vault sur ton plan. Un projet de production utilisé en continu mérite généralement un plan payant.

## 9. Décisions

| Question                                     | Recommandation                                                                                                                    |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Logique métier en SQL ou en TypeScript ?     | **SQL (RPC)** pour tout ce qui touche plusieurs lignes ; TypeScript pour la présentation                                          |
| Un seul projet Supabase pour web et mobile ? | Oui, même projet, mêmes policies                                                                                                  |
| Offline mobile                               | MVP : cache TanStack Query persisté + file de mutations ; V1 : base locale + sync par delta (`updated_at`)                        |
| Assistant IA                                 | V2, via Edge Function avec la clé de l'utilisateur ou désactivé                                                                   |
| Migration depuis AdonisJS                    | Rien à migrer (pas de données) ; le modèle de `_archive-adonisjs/02-DONNEES.md` est repris et adapté dans `02-DONNEES-SQL-RLS.md` |
