# dayslot

**La todo list et le calendrier dans un seul flux.** Vide ta tête, choisis ce qui rentre aujourd’hui, donne un créneau à chaque tâche, et laisse le reste rouler vers le lendemain.

## Démo

[![Voir la vidéo de démo de dayslot](https://res.cloudinary.com/dji6k1cvh/video/upload/so_2/v1796972944/dayslop_video_demo_vbcp4b.jpg)](https://res.cloudinary.com/dji6k1cvh/video/upload/v1796972944/dayslop_video_demo_vbcp4b.mp4)

▶️ [Regarder la vidéo de démo](https://res.cloudinary.com/dji6k1cvh/video/upload/v1796972944/dayslop_video_demo_vbcp4b.mp4)

## Le principe

```
Brain dump / Listes  →  Jour (Kanban)  →  Créneau (Timebox)  →  Rollover
```

## Fonctionnalités

- **Brain dump et listes** pour noter sans trier.
- **Kanban par jour** et **timebox horaire**, avec glisser-déposer.
- **Tâches** avec notes, priorité et durée estimée.
- **Rollover automatique** des tâches non terminées, réglable.
- **Timer** avec alarme dans la timebox.
- **Recherche** dans les titres et les notes.
- **Calendriers** : Google Calendar (OAuth, synchronisation, écriture des tâches planifiées) et abonnements ICS en lecture seule (Google, Apple ou autre).
- **Comptes** : e-mail et mot de passe, ou connexion avec Google.
- **Temps réel** via Supabase Realtime, thème clair et sombre.

Les abonnements ICS sont enregistrés dans le navigateur : ils ne suivent pas le compte d’un appareil à l’autre. Apple ne propose pas d’API web OAuth pour ses calendriers, d’où le lien ICS.

## Stack

| Domaine | Outils |
| --- | --- |
| Web | Next.js (App Router), React 19, TypeScript |
| Interface | Tailwind CSS, shadcn/ui, Radix, Motion, Lucide |
| Données | TanStack Query |
| Backend | Supabase : Auth, Postgres avec RLS, Realtime, Edge Functions |

## Installation

Prérequis : Node.js 20.9 ou plus, npm et un projet Supabase.

```bash
git clone https://github.com/Ngassaki-chadrack-sidney/dayslot-frontend-web.git
cd dayslot-frontend-web
npm install
cp .env.example .env.local
npm run dev
```

L’application tourne sur [http://localhost:3000](http://localhost:3000).

## Variables d’environnement

### Application Next.js (`.env.local` et Vercel)

| Variable | Obligatoire | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Oui | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Oui | Clé « publishable » (ou anon) |

### Edge Functions (secrets Supabase)

| Secret | Obligatoire | Description |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Oui | Client OAuth Google |
| `GOOGLE_CLIENT_SECRET` | Oui | Secret du client OAuth |
| `APP_URL` | En production | URL publique de l’application (défaut : `http://localhost:3000`) |
| `OAUTH_STATE_SECRET` | Recommandé | Longue chaîne aléatoire qui signe le `state` OAuth |
| `GOOGLE_REDIRECT_URI` | Non | Remplace l’URL de retour par défaut. Ne pas définir avec une valeur vide |

`SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis automatiquement aux Edge Functions. Ne mets jamais la clé `service_role` dans une variable `NEXT_PUBLIC_`.

## Base de données

Les migrations sont dans `supabase/migrations/`. Pour un projet Supabase neuf :

```bash
npx supabase login
npx supabase link --project-ref <ref-du-projet>
npx supabase migration list   # vérifier ce qui manque
npx supabase db push
```

Voir [`supabase/README.md`](supabase/README.md) avant de toucher au projet distant existant.

## Google Calendar

1. Dans Google Cloud, active **Google Calendar API** et crée un client OAuth de type « Application Web ».
2. Ajoute l’URI de redirection `https://<ref-du-projet>.supabase.co/functions/v1/google-oauth-callback`.
3. Définis les secrets ci-dessus avec `supabase secrets set NOM=valeur`.
4. Déploie les fonctions :

```bash
npx supabase functions deploy google-oauth-start
npx supabase functions deploy google-oauth-callback --no-verify-jwt
npx supabase functions deploy google-sync
npx supabase functions deploy google-disconnect
```

La connexion « Continuer avec Google » se configure à part, dans Supabase (Authentication → Providers).

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm start` | Lancer le build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Structure

```
app/          Routes Next.js (landing, auth, planner, API ICS)
components/   Interface (landing, planner, ui)
lib/          Accès aux données, calendriers, client Supabase
supabase/     Migrations, Edge Functions, tests RLS
docs/         Spécifications produit et techniques
```

## Feuille de route

Prévu dans les spécifications, pas encore disponible dans l’application : gestion des labels et des sous-tâches, récurrence, templates, pièces jointes, Pomodoro, rituels de planification, statistiques, export des données et applications mobiles.

## Documentation

- [Fonctionnalités](docs/FEATURES.md)
- [Frontend](docs/FRONTEND.md)
- [Calendriers](docs/CALENDARS.md)
- [Architecture Supabase](docs/01-SUPABASE-ARCHITECTURE.md)
- [Données, SQL et RLS](docs/02-DONNEES-SQL-RLS.md)
- [Edge Functions et sécurité](docs/03-EDGE-FUNCTIONS-ET-SECURITE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Motion](docs/MOTION_WEB.md)
