# CALENDRIERS — Google et Apple

> Objectif : la timebox affiche les événements Google et Apple à côté des tâches, et (option) écrit les tâches timeboxées dans un calendrier.
> ⚠️ Les points marqués « à vérifier » dépendent des règles actuelles de Google/Apple : relis leur documentation avant d'implémenter.

## 1. Réalité technique (à connaître avant de coder)

| Fournisseur                 | API publique ?                                                                                                                                                          | Conséquence                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Google Calendar**         | Oui : API REST + OAuth 2.0 + notifications push (webhooks)                                                                                                              | Synchronisation **côté serveur** possible, identique sur web et mobile                                    |
| **Apple Calendar (iCloud)** | **Pas d'API REST/OAuth officielle pour les calendriers.** Deux voies : (1) **EventKit sur l'appareil** (iOS), (2) **CalDAV** vers iCloud avec un **mot de passe d'app** | Sur iPhone/iPad, on lit/écrit **localement** ; pour le web, CalDAV (fragile) ou lien ICS en lecture seule |
| Android                     | Le « Calendar Provider » du téléphone expose les calendriers des comptes (dont **Google**)                                                                              | `expo-calendar` lit les calendriers Google **sans OAuth** sur Android                                     |
| « Se connecter avec Apple » | Ne donne **aucun** accès au calendrier                                                                                                                                  | Ne pas confondre login et calendrier                                                                      |

> Conclusion : on n'a pas « un connecteur Apple ». On a **quatre sources** derrière une même interface.

## 2. Les 4 sources

| Source                                                                                       | Où ça tourne                 | Lecture | Écriture | Temps réel                       | Phase                        |
| -------------------------------------------------------------------------------------------- | ---------------------------- | ------- | -------- | -------------------------------- | ---------------------------- |
| **Calendriers de l'appareil** (EventKit iOS / Calendar Provider Android) via `expo-calendar` | **Client mobile uniquement** | ✅      | ✅       | Relecture au premier plan        | **V1**                       |
| **Google Calendar** (OAuth, API)                                                             | **Serveur** (Edge Functions) | ✅      | ✅       | ✅ via notifications push Google | **V1 lecture / V2 écriture** |
| **iCloud via CalDAV** (Apple ID + mot de passe d'app)                                        | Serveur                      | ✅      | ✅       | Sondage (cron)                   | V2 (optionnel)               |
| **Lien ICS** (calendrier partagé en lecture seule)                                           | Serveur                      | ✅      | ❌       | Sondage (15–60 min)              | V2                           |

Ordre conseillé : **appareil d'abord** (peu coûteux, couvre Apple sur iPhone **et** Google sur Android), puis **Google serveur** (couvre le web et la cohérence entre appareils), puis le reste.

## 3. Modèle commun

Interface côté clients :

```ts
type CalendarEvent = {
  id: string; // id interne (serveur) ou `device:<id>`
  source: "google" | "device" | "caldav" | "ics";
  calendarId: string;
  calendarName: string;
  color?: string;
  title: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  status: "confirmed" | "tentative" | "cancelled";
  responseStatus?: "accepted" | "declined" | "tentative" | "needsAction";
  readOnly: boolean; // true pour ICS, calendriers abonnés, événements d'autrui
};
```

Les événements **serveur** vivent dans `calendar_events` (voir `02-DONNEES-SQL-RLS.md` §5). Les événements **de l'appareil** ne quittent **jamais** le téléphone (confidentialité) : ils sont lus à la volée et fusionnés dans la timebox côté client.

### Fusion dans la timebox

```
events = serveur(calendar_events dans la plage) ∪ appareil(getEventsAsync dans la plage)
         − doublons − refusés (si réglage) − calendriers masqués
```

**Dédoublonnage (piège classique)** : sur Android, un compte Google connecté au téléphone **et** relié au serveur apparaîtrait deux fois. Règle : si un compte Google est connecté côté serveur, **masquer** les calendriers de l'appareil dont le propriétaire est ce même compte (comparer `ownerAccount`/`accessLevel` du calendrier de l'appareil à `external_account`). Même logique pour iCloud lu via l'appareil **et** via CalDAV : n'activer qu'une source par calendrier.

## 4. Source A — Calendriers de l'appareil (`expo-calendar`)

| Sujet                  | Décision                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package                | `expo-calendar` (iOS EventKit, Android Calendar Provider)                                                                                                                                                                                                                                                                          |
| Permissions            | À demander **au moment où l'utilisateur active l'overlay**, avec un écran d'explication avant la boîte système. iOS 17+ distingue **accès complet** et **écriture seule** : l'overlay a besoin de l'accès **complet** (lecture). Ajouter les textes d'usage (`NSCalendarsFullAccessUsageDescription` etc.) via la config du plugin |
| Lecture                | `getCalendarsAsync` → liste (nom, couleur, compte source, modifiable ?) ; `getEventsAsync(calendarIds, start, end)` pour la plage visible                                                                                                                                                                                          |
| Écriture               | `createEventAsync` / `updateEventAsync` / `deleteEventAsync` dans **un calendrier dédié** « Planner » (créé par l'app si possible)                                                                                                                                                                                                 |
| Lien tâche ↔ événement | Table **locale** (MMKV) `taskId → deviceEventId` (les ids d'événements sont propres à l'appareil, ne pas les envoyer au serveur)                                                                                                                                                                                                   |
| Rafraîchissement       | À l'ouverture de la timebox, au retour au premier plan, et après chaque écriture. Ne pas compter sur des notifications de changement du système                                                                                                                                                                                    |
| Réglages utilisateur   | Liste des calendriers avec interrupteur « Afficher » ; choix du calendrier d'écriture ; « Écrire mes tâches timeboxées dans le calendrier » (off par défaut)                                                                                                                                                                       |
| Limites                | Mobile uniquement ; pas de synchronisation entre appareils **par notre app** (c'est iCloud/Google qui synchronisent leurs calendriers)                                                                                                                                                                                             |

Résultat : **un utilisateur iPhone voit ses calendriers iCloud et Google dans la timebox sans aucun serveur.**

## 5. Source B — Google Calendar (OAuth + serveur)

### 5.1 Connexion **séparée** du login

Le login Google de Supabase **ne suffit pas** : le `provider_token` n'est conservé que jusqu'au premier rafraîchissement de la session et n'est pas renouvelé. On fait donc un **OAuth dédié** « Connecter Google Calendar », avec nos propres tokens.

```
Client ─► Edge Function google-oauth-start
          (JWT vérifié → state = HMAC{user_id, nonce, exp 10 min})
       ─► redirige vers accounts.google.com
            scopes : voir ci-dessous
            access_type=offline  &  prompt=consent   (pour obtenir un refresh token)
            include_granted_scopes=true
Google ─► Edge Function google-oauth-callback
          (vérifie state ; échange code ↔ tokens avec le client_secret ; lit l'email du compte)
       ─► stocke tokens dans Vault ; crée calendar_accounts + calendar_secrets
       ─► liste les calendriers → calendars ; lance une 1re synchronisation + canaux de notification
       ─► redirige vers l'app (web : /settings/calendars ; mobile : deep link planner://calendars/connected)
```

- Mobile : ouvrir l'URL `google-oauth-start` dans un navigateur système (`expo-web-browser` / `expo-auth-session`), **jamais** dans une WebView (Google refuse l'OAuth en WebView embarquée).
- **Scopes minimaux** (principe de moindre privilège) : lecture de la liste des calendriers + lecture/écriture des événements. Éviter le scope « calendar » complet si on peut s'en passer ; pour créer un calendrier secondaire « Planner », vérifier si le scope limité aux calendriers créés par l'app suffit. _À vérifier dans la doc Google Calendar (liste des scopes)._
- Stockage : JSON `{ access_token, refresh_token, expires_at, scopes }` dans **Supabase Vault** ; `calendar_secrets` ne contient que l'id du secret. Table sans policy client.
- Déconnexion : arrêter les canaux (`channels.stop`), **révoquer** le token chez Google, supprimer `calendar_events`, secrets Vault et lignes liées.

### 5.2 Pièges de la configuration Google Cloud

| Point                 | Détail                                                                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Écran de consentement | Type **Externe** (public)                                                                                                                                                                                                   |
| Statut « Testing »    | **Les refresh tokens expirent au bout de 7 jours** et le nombre d'utilisateurs de test est plafonné → inutilisable en production. Passer en **« In production »**                                                           |
| Vérification          | Les scopes Calendar sont **sensibles** : Google demande la **vérification de l'application** (page de confidentialité, domaine vérifié, vidéo de démonstration) avant l'ouverture au public. Prévoir **plusieurs semaines** |
| Clés                  | Un client OAuth « Web » pour le flux serveur (le secret reste dans les secrets des Edge Functions)                                                                                                                          |
| Quotas                | Surveiller les quotas de l'API Calendar dans la console ; l'incrémental + les notifications push les économisent                                                                                                            |

### 5.3 Synchronisation incrémentale

Pour chaque calendrier visible :

1. **Première synchro** : `events.list` avec `timeMin = -30 j`, `timeMax = +180 j`, `singleEvents=true` (déplie les récurrences), `showDeleted=true`, pagination par `nextPageToken` ; mémoriser le `nextSyncToken` dans `calendar_sync_state`.
2. **Ensuite** : `events.list` avec `syncToken` → seulement les changements. Upsert dans `calendar_events` (clé `(calendar_id, external_id)`) ; `status = cancelled` → suppression.
3. Si Google répond **410 GONE** : le jeton est invalide → vider le calendrier côté cache et refaire la première synchro.
4. **Fenêtre glissante** : un job quotidien étend l'horizon et purge les événements trop anciens.
5. `responseStatus` : lu dans `attendees[]` pour l'entrée `self = true` (permet de masquer les refusés).

### 5.4 Notifications push Google (quasi temps réel)

- `events.watch` par calendrier avec une URL HTTPS de webhook = Edge Function `google-sync` ; un `channel_id` unique, stocké dans `calendar_sync_state`.
- Le webhook ne contient **pas** les changements : il signale « quelque chose a changé » → on lance la synchro incrémentale du calendrier concerné.
- **Les canaux expirent** : job quotidien `renew_google_channels` (recréer avant expiration, puis arrêter l'ancien).
- Vérifier l'en-tête `X-Goog-Channel-ID` / `X-Goog-Channel-Token` (jeton secret que l'on a fourni à la création) ; refuser sinon.
- Filet de sécurité : un cron de synchro toutes les 15–30 min si un canal est manquant ou en erreur.

### 5.5 Écriture (tâches timeboxées → Google)

- Option par calendrier (`calendars.write_back`), **off par défaut**.
- Cible : un calendrier dédié « Planner » (recommandé) pour ne pas polluer le calendrier principal.
- Création : quand une tâche reçoit `scheduled_start` → `events.insert` (titre, début, durée), `extendedProperties.private.plannerTaskId = <task_id>` ; enregistrer `task_calendar_links (task_id, calendar_id, external_event_id, etag)`.
- Mise à jour : déplacement/redimensionnement/renommage → `events.patch` (avec `If-Match: etag`).
- Retour au Kanban (`scheduled_start = null`) ou tâche supprimée → `events.delete`.
- Tâche **terminée** : option « garder / supprimer l'événement ».
- Déclenchement : trigger SQL → `pg_net` vers `google-push` **ou** file d'attente simple (table `calendar_outbox` lue par un cron court). Préférer l'outbox : retries et idempotence faciles.

### 5.6 Sens inverse (Google → tâche) et boucles

- Si l'utilisateur déplace dans Google un événement « Planner » : on lit `plannerTaskId`, et (option « synchronisation bidirectionnelle ») on met à jour `scheduled_start` de la tâche.
- Si l'utilisateur supprime l'événement : la tâche est **dé-timeboxée**, **pas supprimée**.
- **Anti-boucle** : ignorer les changements dont l'`etag` correspond à notre dernière écriture ; comparer les `updated` ; ne propager que s'il y a une vraie différence.
- **Convertir un événement en tâche** (feature d'Ellie) : action manuelle sur un événement ; créer une tâche (titre, date, durée) avec lien optionnel `task_calendar_links` si sync souhaitée. Ajouter `'calendar'` à la liste des valeurs de `tasks.source`.

## 6. Source C — iCloud (Apple) pour le web et le multi-appareil (V2, optionnel)

| Option                | Fonctionnement                                                                                                                                                                                                   | Avantages                              | Inconvénients                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **CalDAV iCloud**     | L'utilisateur crée un **mot de passe d'app** (Apple ID avec double authentification) et le saisit ; une Edge Function interroge `caldav.icloud.com` (lib `tsdav` ou équivalent ; vérifier la compatibilité Deno) | Lecture + écriture, fonctionne sur web | Parcours pénible, mot de passe d'app à stocker (Vault), pas de push → sondage, protocole capricieux     |
| **Lien ICS (webcal)** | L'utilisateur partage un calendrier iCloud en **public** et colle le lien ; l'Edge Function le télécharge périodiquement et le parse (ex. `ical.js`)                                                             | Très simple, aucun mot de passe        | **Lecture seule**, le calendrier doit être public (lien secret mais non protégé), rafraîchissement lent |

Recommandation : **ICS d'abord** pour le web (simple), CalDAV seulement si des utilisateurs le demandent. Expliquer clairement dans l'UI que **sur iPhone, la voie normale est l'accès local** (source A).

## 7. UX des réglages « Calendriers »

- Écran « Calendriers » : sections **Cet appareil**, **Google**, **Autres (iCloud/ICS)**.
- Chaque calendrier : nom + couleur, interrupteur « Afficher », « Écrire mes tâches ici » (un seul calendrier d'écriture).
- États de compte : `active`, `needs_reauth` (« Reconnecte-toi »), `error` ; dernière synchro visible ; bouton « Synchroniser maintenant ».
- Réglages timebox : **masquer les événements refusés**, masquer les calendriers d'anniversaires/jours fériés si souhaité.
- Événement affiché **différemment** d'une tâche (hachures, non déplaçable ; si le calendrier est modifiable, ouvrir dans l'app calendrier d'origine).

## 8. Plan de livraison

| Étape  | Livrable                                                                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C0     | Interface `CalendarEvent` + fusion dans la timebox + réglages d'affichage (avec des données factices)                                                   |
| **C1** | **Calendriers de l'appareil** (lecture) : iOS (Apple + comptes Google ajoutés au téléphone) et Android                                                  |
| C2     | Écriture vers l'appareil (calendrier « Planner »)                                                                                                       |
| **C3** | **Google serveur** : OAuth séparé, Vault, synchro incrémentale, overlay sur web et mobile                                                               |
| C4     | Notifications push Google + renouvellement des canaux                                                                                                   |
| C5     | Écriture Google (outbox, `extendedProperties`, anti-boucle)                                                                                             |
| C6     | Convertir événement → tâche                                                                                                                             |
| C7     | ICS puis CalDAV (si demandé)                                                                                                                            |
| —      | **En parallèle dès C3** : dossier de vérification OAuth Google (page de confidentialité, domaine, vidéo) — c'est le chemin critique du lancement public |

## 9. Tests

- Fuseaux : événement `all-day`, événement à cheval sur minuit, changement d'heure, utilisateur dans un fuseau ≠ appareil.
- Récurrences dépliées (`singleEvents`), exceptions d'une série.
- Sync : jeton 410, canal expiré, token révoqué (→ `needs_reauth`), quota dépassé (backoff exponentiel).
- Sécurité : un utilisateur ne peut pas lire `calendar_secrets`/`calendar_sync_state` ; `state` OAuth rejoué ou expiré refusé ; webhook sans bon jeton refusé.
- Dédoublonnage Android (Google côté appareil + côté serveur).
- Anti-boucle : déplacer une tâche timeboxée ne doit pas déclencher d'aller-retour infini.
- Suppression de compte : tokens révoqués, canaux arrêtés, Vault nettoyé.
