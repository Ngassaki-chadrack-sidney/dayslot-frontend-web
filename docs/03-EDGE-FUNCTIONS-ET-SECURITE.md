# BACKEND 3/3 — Edge Functions, sécurité et bonnes pratiques

## 1. Edge Functions à prévoir

| Fonction                                       | Phase | Déclencheur                                                | Rôle                                                                                   |
| ---------------------------------------------- | ----- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `rollover`                                     | MVP   | pg_cron (15 min)                                           | Calcule les nouvelles positions et appelle `apply_rollover` par utilisateur            |
| `materialize-recurrences`                      | MVP   | pg_cron (quotidien) + appel après modification d'une règle | Génère les instances sur 30 jours avec une lib RRULE                                   |
| `delete-account`                               | MVP   | Client authentifié                                         | Supprime fichiers Storage, secrets Vault, puis l'utilisateur (`auth.admin.deleteUser`) |
| `export-data`                                  | MVP   | Client authentifié                                         | Génère un export JSON/CSV et renvoie une URL signée                                    |
| `send-reminders`                               | V1    | pg_cron (minute)                                           | Rappels timebox/échéance/rituels → notifications push                                  |
| `google-oauth-start` / `google-oauth-callback` | V2    | Client                                                     | Connexion calendrier Google (voir CALENDARS)                                           |
| `google-sync`                                  | V2    | Webhook Google + cron                                      | Synchronisation incrémentale des événements                                            |
| `google-push`                                  | V2    | Après changement de tâche timeboxée                        | Écriture/maj/suppression de l'événement Google                                         |
| `caldav-sync`                                  | V2    | cron                                                       | Synchronisation iCloud (CalDAV)                                                        |
| `email-inbound`                                | V2    | Webhook du fournisseur d'email                             | Email → tâche                                                                          |
| `integrations-*`                               | V2    | —                                                          | Notion, Todoist, Slack                                                                 |

### Règles communes à toutes les Edge Functions

1. **Vérifier le JWT** (`verify_jwt = true` dans `config.toml`) pour tout ce qu'appelle un client ; les webhooks et cron utilisent `verify_jwt = false` **mais** vérifient une **signature ou un secret partagé**.
2. Deux clients Supabase distincts : un **client utilisateur** (avec le JWT de l'appelant → la RLS s'applique) et un **client service_role** (à utiliser le moins possible).
3. Valider le corps avec **Zod** ; réponse d'erreur uniforme `{ error: { code, message } }`.
4. CORS : liste blanche des origines (web), pas `*`.
5. Aucun secret dans le code : `supabase secrets set`.
6. Logs sans données personnelles ni tokens.
7. Idempotence : un appel rejoué ne doit pas dupliquer (clé d'idempotence ou contrainte unique).
8. Durée d'exécution courte : si le travail est long, le découper par utilisateur/lot.

## 2. Contrat des appels côté client

Plus de REST maison : le « contrat » = tables + RPC typées.

| Action                            | Appel                                                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Lister les tâches d'un jour       | `from('tasks').select('*, subtasks(count)').eq('scheduled_date', d).is('deleted_at', null).order('position')`                 |
| Créer (id client)                 | `from('tasks').insert({ id, title, position, … })`                                                                            |
| Modifier avec contrôle de version | `from('tasks').update(patch).eq('id', id).eq('version', v)` → 0 ligne = conflit → refetch                                     |
| **Déplacer (drag & drop)**        | `from('tasks').update({ list_id, scheduled_date, scheduled_start, position }).eq('id', id)` — positions calculées côté client |
| Compléter                         | `rpc('complete_task', { p_task_id })`                                                                                         |
| Timer                             | `rpc('start_timer'                                                                                                            | 'stop_timer')` |
| Template → tâche                  | `rpc('instantiate_template', …)`                                                                                              |
| Actions groupées                  | `rpc('bulk_update_tasks', { p_ids, p_patch })`                                                                                |
| Pièce jointe                      | `storage.from('attachments').upload('<uid>/<taskId>/…')` puis `insert` dans `attachments`                                     |
| Supprimer                         | `update({ deleted_at: now })` (soft delete)                                                                                   |

Règles :

- Toujours **sélectionner les colonnes nécessaires** (pas de `select('*')` sur les gros champs comme `notes` dans les listes).
- Pagination : `range()` ou curseur sur `(updated_at, id)` ; fenêtre Kanban par défaut −3 / +14 jours.
- Un wrapper unique `packages/supabase` expose des hooks (`useTasksByDay`, `useMoveTask`…) ; les écrans n'appellent jamais `supabase.from()` directement.
- Les erreurs Postgres sont **mappées** vers des erreurs applicatives (`23505` doublon, `42501` refus RLS, `P0002` introuvable, conflit de version).

## 3. Sécurité

### Clés et accès

- La clé **anon/publishable** est publique par conception : **toute** la sécurité repose sur la RLS.
- La clé **service_role** ne sort jamais des Edge Functions et de la CI. Jamais dans Next.js côté client, ni dans l'app mobile, ni dans une variable `NEXT_PUBLIC_*`.
- Une table sans RLS = table lisible par n'importe qui ayant la clé publique → test CI qui bloque le merge.
- Fonctions `security definer` : `set search_path = ''`, noms qualifiés (`public.`), et **`revoke execute … from public, anon, authenticated`** puis `grant` seulement au rôle voulu.

### Auth

- Confirmation d'email activée ; mot de passe ≥ 10 caractères ; protection contre les mots de passe fuités si disponible sur ton plan.
- Limiter les tentatives (réglages de rate limit Auth) ; CAPTCHA sur inscription/connexion si abus.
- Redirect URLs Auth en liste blanche (web + deep link mobile).
- Sign in with Apple + Google configurés **avant** la soumission aux stores.
- Déconnexion = suppression de la session locale **et** du token push de l'appareil.

### Données et fichiers

- Notes riches : **assainies** (liste blanche de balises) avant rendu ; ne jamais `dangerouslySetInnerHTML` du contenu brut.
- Bucket privé, URLs signées courtes ; vérifier type MIME et taille côté client **et** via la limite du bucket.
- Secrets de calendriers : **Vault** + table sans policy client (voir `02-DONNEES-SQL-RLS.md` §5).
- Email entrant : signature du fournisseur vérifiée, taille limitée, HTML jamais rendu tel quel, adresses secrètes à jeton long **rotatables**.

### Conformité

- Export et suppression de compte dès le MVP.
- Politique de confidentialité à jour (Google exige une page de confidentialité pour la vérification OAuth ; Apple exige la suppression de compte dans l'app et les « privacy labels »).
- Pas de revente de données, pas de pub, analytics optionnelles et désactivables.

## 4. Performance

- Tous les index de `02-DONNEES-SQL-RLS.md` sont créés **avec** les tables ; vérifier chaque requête lente avec `EXPLAIN`.
- Policies simples : `user_id = (select auth.uid())` + index sur `user_id` (déjà couvert par les index composites).
- Éviter les jointures lourdes dans les policies.
- Realtime : s'abonner seulement aux plages/tables nécessaires, se désabonner en quittant l'écran.
- Agrégats analytics : fonctions SQL, éventuellement matérialisées par jour.
- Surveiller dans le dashboard : requêtes lentes, taux d'erreur des Edge Functions, taille de la base.

## 5. Tests

| Niveau           | Outil                                 | Cible                                                                                           |
| ---------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **RLS / SQL**    | pgTAP (`supabase test db`)            | Isolation entre utilisateurs, FK composites, Brain dump protégé, fonctions RPC, tables sans RLS |
| Edge Functions   | Deno test                             | Rollover (fuseaux, 14 jours, idempotence), récurrences, parseurs, vérification de signature     |
| Logique partagée | Vitest                                | Quick capture, fractional indexing, calcul de capacité, helpers de dates                        |
| Intégration      | Supabase local + Playwright / Maestro | Parcours : créer → glisser → compléter, sur web et mobile                                       |

Cas à ne pas oublier :

- Rollover : `Africa/Brazzaville`, un fuseau UTC+12/13 (`Pacific/Auckland`), tâche en retard de 14 vs 15 jours, exécution **deux fois**.
- Récurrence : instance modifiée seule, série arrêtée, règle modifiée.
- Timer : un seul actif, cumul correct, survie à une déconnexion.
- Deux appareils déplacent la même carte : un conflit de version se résout par refetch sans perte.

## 6. Checklist avant chaque migration / merge

- [ ] Nouvelle table → RLS activée + policies + test pgTAP
- [ ] FK composite `(id, user_id)` si la table référence une autre table possédée
- [ ] Index adapté aux requêtes prévues
- [ ] Migration non destructive ; colonnes `not null` ajoutées en 3 temps (nullable → backfill → contrainte)
- [ ] Types régénérés (`supabase gen types`)
- [ ] Fonction `security definer` : `search_path` fixé + droits restreints
- [ ] Aucun secret ni donnée personnelle dans les logs
- [ ] Table ajoutée à la publication Realtime **seulement** si utile
