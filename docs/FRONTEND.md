# FRONTEND — Next.js (web) + React Native (mobile)

> Ce fichier dit **quoi construire et dans quel ordre** côté clients, avec le drag & drop en détail. Backend = **Supabase** (`backend/`), calendriers = `calendar/CALENDARS.md`, web = **shadcn/ui**, mobile = **Expo UI** (`mobile/EXPO_UI.md`), tokens mobiles = `mobile/DESIGN_SYSTEM.md`.
> ⚠️ Les packages cités sont ceux que je recommande après recherche ; **vérifie versions et compatibilité** (Expo SDK, New Architecture, React 19) avant d'installer.

## 1. Monorepo

```
planner/
├─ apps/
│  ├─ web/        # Next.js (App Router) + shadcn/ui
│  └─ mobile/     # Expo + Expo UI
├─ packages/
│  ├─ shared/        # Zod, parsing de saisie rapide, dates, fractional indexing
│  ├─ supabase/      # types générés, client, hooks TanStack Query (useTasksByDay, useMoveTask…)
│  └─ design-tokens/ # couleurs, espacements, rayons, motion
├─ supabase/         # migrations SQL, Edge Functions, seed, tests pgTAP
└─ docs/
```

- Gestionnaire : **pnpm workspaces** (+ Turborepo pour le cache de build).
- `packages/shared` ne dépend **ni** de React DOM **ni** de React Native.
- Une seule source pour : formats de dates, `QuickCaptureParser`, calcul de capacité (somme des estimations), fractional indexing.
- Les écrans **n'appellent jamais `supabase.from()` directement** : ils passent par les hooks de `packages/supabase`.

## 2. Stack par plateforme

| Sujet              | Web (Next.js)                                                    | Mobile (React Native / Expo)                                                                                      |
| ------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Routing            | App Router                                                       | Expo Router                                                                                                       |
| Backend            | **Supabase** (`@supabase/ssr`, session en cookies)               | **Supabase** (`supabase-js`, session en SecureStore)                                                              |
| Données serveur    | **TanStack Query** par-dessus `supabase-js`                      | **TanStack Query** (cache persisté MMKV)                                                                          |
| État UI local      | Zustand                                                          | Zustand                                                                                                           |
| Formulaires        | React Hook Form + schémas partagés                               | idem                                                                                                              |
| UI                 | **shadcn/ui** + Tailwind + tokens (variables CSS)                | **Expo UI** (`@expo/ui`) pour sheets/formulaires/réglages/pickers ; RN pur + Reanimated pour cartes, timebox, DnD |
| Styles             | Tailwind (tokens en CSS variables)                               | Unistyles (ou NativeWind) + tokens ; `useExpoUiTheme()` traduit les tokens vers Expo UI                           |
| Drag & drop        | **@dnd-kit**                                                     | **react-native-drax** (cross-conteneurs) / `react-native-sortables` (tri simple) ; Reanimated + Gesture Handler   |
| Notes riches       | Tiptap                                                           | éditeur natif (`react-native-enriched`) ou `10tap-editor` — à prototyper                                          |
| Dates              | `date-fns` + `date-fns-tz`                                       | idem (mêmes helpers dans `shared`)                                                                                |
| Raccourcis clavier | `react-hotkeys-hook` / `tinykeys`                                | clavier externe tablette (minimal)                                                                                |
| Notifications      | Web Push (PWA)                                                   | `expo-notifications` + `notifee` (timer Android)                                                                  |
| Temps réel         | **Supabase Realtime** (`postgres_changes`, filtré par `user_id`) | idem ; connexion coupée en arrière-plan (`AppState`)                                                              |
| Calendriers        | Google (serveur) + ICS/CalDAV (V2)                               | `expo-calendar` (appareil) + Google (serveur) — voir `calendar/CALENDARS.md`                                      |
| Tests              | Vitest + Testing Library + Playwright                            | Jest + RNTL + Maestro (E2E)                                                                                       |

Règle : **aucune logique métier dupliquée**. Si une règle existe côté serveur (rollover, complétion, quick capture), le client n'en fait que l'**aperçu optimiste**.

## 3. Modèle de données côté client

```ts
type Task = {
  id: string;
  title: string;
  notes?: string;
  listId?: string;
  labelId?: string;
  priority: 0 | 1 | 2 | 3;
  estimatedMinutes?: number;
  actualSeconds: number;
  scheduledDate?: string; // 'YYYY-MM-DD' (jour local)
  scheduledStart?: string; // ISO UTC
  scheduledDurationMinutes?: number;
  dueAt?: string;
  completedAt?: string;
  position: string; // fractional index
  subtaskCount: number;
  subtaskDoneCount: number;
  recurrenceRuleId?: string;
  version: number;
};
```

Clés de cache TanStack Query :

```
['lists']                       ['labels']
['tasks','list',listId]         ['tasks','day',date]
['tasks','range',from,to]       ['task',id]
['timer','active']              ['settings']
```

Principe : **une tâche vit à un seul endroit à l'écran** (liste, jour ou timebox). Les mutations de déplacement mettent à jour **toutes** les clés concernées en une seule opération (`setQueriesData`).

## 4. Drag & drop — le cœur du produit

### 4.1 Zones et identifiants

| Zone                            | Identifiant                                 | Dépôt =                              |
| ------------------------------- | ------------------------------------------- | ------------------------------------ |
| Liste / Brain dump              | `list:{listId}`                             | `target: list`                       |
| Colonne-jour                    | `day:{YYYY-MM-DD}`                          | `target: day`                        |
| Timebox                         | `timebox:{YYYY-MM-DD}` + position verticale | `target: timebox` (heure calculée)   |
| Retour Kanban depuis la timebox | `day:{date}`                                | `target: unschedule` (garde le jour) |
| Templates (source)              | `template:{id}`                             | `rpc('instantiate_template', …)`     |

Sources déplaçables : `task:{id}`, `template:{id}`.

### 4.2 Algorithme commun (web et mobile)

1. **Début du drag** : mémoriser l'origine (zone + voisins), capturer un snapshot des caches concernés.
2. **Pendant** : déterminer la zone survolée ; calculer l'**index d'insertion** à partir des rectangles des cartes ; afficher l'indicateur (ligne d'insertion) ; **pas d'appel réseau**.
3. **Timebox** : `minutes = snap(round((y - gridTop + scrollY) / pxPerMinute))`, borné à la journée ; l'heure = jour + minutes dans le fuseau utilisateur ; bloc fantôme de hauteur = durée estimée (défaut 30 min).
4. **Drop** : calculer la nouvelle `position` (**côté client**, lib `fractional-indexing`, entre les voisins), appliquer la **mise à jour optimiste** dans le cache, puis `update` Supabase de `list_id / scheduled_date / scheduled_start / position` avec `.eq('version', v)` (un 0-ligne = conflit → refetch).
5. **Succès** : remplacer par la ligne renvoyée ; **échec** : restaurer le snapshot + toast d'erreur.
6. **Annuler** : snackbar « Tâche déplacée — Annuler » 5 s (réapplique le snapshot et renvoie la mise à jour inverse).
7. **Annulation du geste** (Échap / lâcher hors zone) : retour animé à l'origine, aucun envoi.

Les mutations de déplacement sont **sérialisées par tâche** (file d'attente) pour éviter qu'un second drop n'écrase le premier avant la réponse.

### 4.3 Web — @dnd-kit

```tsx
// Squelette (à adapter à la version de @dnd-kit installée)
<DndContext
  sensors={useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    useSensor(KeyboardSensor),
  )}
  collisionDetection={customCollision} // pointerWithin d'abord, puis closestCorners
  onDragStart={onDragStart}
  onDragOver={onDragOver}
  onDragEnd={onDragEnd}
  onDragCancel={onDragCancel}
  autoScroll={{ threshold: { x: 0.15, y: 0.2 } }}
>
  <BrainDumpPanel /> {/* SortableContext par liste */}
  <CalendarKanban />{" "}
  {/* une SortableContext par jour, scroll horizontal infini */}
  <Timebox /> {/* zone droppable continue + calcul de l'heure */}
  <DragOverlay>
    {activeTask && <TaskCard overlay task={activeTask} />}
  </DragOverlay>
</DndContext>
```

Points d'attention :

- **`DragOverlay`** pour la carte déplacée (évite les sauts de layout et les problèmes d'overflow entre colonnes).
- Collision personnalisée : la timebox utilise `pointerWithin` + calcul de Y ; les colonnes utilisent `closestCorners`.
- **Accessibilité clavier** : `KeyboardSensor` + annonces `aria-live` (« Tâche X déplacée vers le 23 novembre, position 2 »).
- **Auto-scroll horizontal** du Kanban (changement de jour) et vertical des colonnes/timebox.
- Colonnes virtualisées (`@tanstack/react-virtual`) au-delà de ~100 cartes ; garder les cartes déplaçables hors virtualisation pendant le drag.
- **Multi-sélection** (Shift-clic) : le drag emporte toutes les cartes sélectionnées (`rpc('bulk_update_tasks', …)`).
- Templates : le panneau Templates est une source `template:{id}` qui crée une tâche au drop.

### 4.4 Mobile — Gesture Handler + Reanimated + lib de DnD

Décision à prendre **par prototype** (1 à 2 jours) sur le scénario _Brain dump → jour → heure_ :

| Option                                | Pour                                                                 | Contre                                              |
| ------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------- |
| `react-native-drax`                   | Conteneurs multiples, listes triables, auto-scroll, couche « hover » | API plus large à apprendre                          |
| `react-native-sortables`              | Tri fluide, portail pour l'item actif, supporte Expo                 | Orienté réordonnancement, pas cross-conteneur riche |
| `react-native-reanimated-dnd`         | Draggable/Droppable, Sortable                                        | Jeune, exige la New Architecture                    |
| Maison (Gesture Handler + Reanimated) | Contrôle total pour la timebox                                       | Plus de code et de bugs à gérer                     |

Recommandation de départ : **lib de DnD pour Brain dump ↔ colonnes**, et **geste maison pour la timebox** (déplacement/redimensionnement avec aimantation), les deux partageant le même contexte (`dragContext` Zustand/Reanimated shared value).

Mise en page mobile (important : un écran de téléphone ne tient pas un Kanban multi-colonnes) :

- **Écran « Aujourd'hui »** : colonne du jour en plein écran ; **bandeau de jours** en haut (7 puces) = **zones de dépôt** (on glisse une carte sur « Jeudi » pour la déplacer).
- **Brain dump** : tiroir bas (`BottomSheet` Expo UI à tester avec le drag, sinon sheet RN) ou onglet ; on **glisse depuis le tiroir** vers le bandeau de jours ou vers la timebox.
- **Timebox** : onglet dédié ; on peut glisser depuis la liste du jour ; **mode partagé** (moitié liste / moitié timebox) sur tablette et en paysage.
- **Swipe** horizontal = changer de jour ; **long press** = démarrer un drag ; **swipe sur une carte** = terminer/reporter.

Règles mobiles :

1. Activation par **long press ~400 ms** + haptique `impactMedium`.
2. Pendant le drag : carte levée (échelle 1.03, ombre), fantôme à l'ancienne place (opacité 0.35).
3. **Auto-scroll** quand le doigt approche des bords ; **changement de jour automatique** au survol prolongé (≈ 600 ms) d'une puce de jour.
4. Haptique `selection` à chaque zone survolée ou graduation de timebox.
5. Au drop : spring `snappy` ; envoi réseau **après** l'animation.
6. **Alternative sans geste** : menu « Déplacer vers… » (jour, liste, heure) sur chaque carte — requis pour VoiceOver/TalkBack.
7. Tester **sur appareil réel** : le simulateur ne reflète ni la fluidité ni le conflit scroll/geste.

### 4.5 Cas limites à traiter (liste de tests)

- Déposer en dehors de toute zone → retour à l'origine.
- Déposer une tâche **récurrente** : seule l'instance bouge.
- Déposer sur un jour passé (autorisé, avec avertissement visuel).
- Dépasser le **workday threshold** : la colonne passe en `warning/danger` mais le drop reste permis.
- Deux appareils déplacent la même carte : le second reçoit un conflit de `version` (0 ligne mise à jour) ou l'événement Realtime, puis **refetch** — pas de perte silencieuse.
- Perte réseau pendant le drop : la mutation reste en file, la carte reste à sa nouvelle place avec une pastille « en attente ».
- Liste très longue (500+ cartes) : virtualisation + 60 fps vérifiés.
- Grosse police (Dynamic Type 140 %) : le drop reste précis.

## 4 bis. Web — composants shadcn/ui

shadcn/ui = composants **copiés dans le dépôt** (Radix + Tailwind), donc modifiables. Mapping :

| Besoin                                                | Composant shadcn/ui                      |
| ----------------------------------------------------- | ---------------------------------------- |
| Sidebar Brain dump/listes redimensionnable            | `Sidebar` + `Resizable`                  |
| Modale de tâche                                       | `Dialog` (ou `Sheet` en panneau latéral) |
| Palette Quick Capture (`Ctrl/Cmd+K`)                  | `Command` (cmdk)                         |
| Choix de date/échéance                                | `Calendar` + `Popover`                   |
| Menus contextuels (clic droit : dupliquer, supprimer) | `ContextMenu`, `DropdownMenu`            |
| Puces label/priorité/estimé                           | `Badge`, `Select`, `Popover`             |
| Interrupteurs Power Features                          | `Switch`                                 |
| Onglets Réglages                                      | `Tabs`                                   |
| Toasts + « Annuler »                                  | `Sonner`                                 |
| Graphiques Analytics                                  | `Chart` (Recharts)                       |
| Formulaires                                           | `Form` (React Hook Form + Zod)           |
| Chargement                                            | `Skeleton`                               |
| Infobulles / raccourcis                               | `Tooltip`                                |

Custom (non fourni par shadcn) : `TaskCard`, `DayColumn`, Kanban horizontal infini, **Timebox**, barre de timer, rituels pas-à-pas. Ces composants consomment les tokens en variables CSS (`--background`, `--accent`…) ; thèmes clair/sombre via la classe `dark`.

## 4 ter. Calendriers côté clients

Détail complet : `calendar/CALENDARS.md`. Côté UI :

- La timebox fusionne **événements serveur** (`calendar_events`, Google) et **événements de l'appareil** (`expo-calendar`, mobile seulement), sans doublons.
- Événements = style distinct (hachures), non déplaçables ; tâches = blocs pleins.
- Réglages « Calendriers » : Cet appareil / Google / Autres ; interrupteur d'affichage par calendrier ; un calendrier d'écriture ; état de compte (`needs_reauth`).
- Web : bouton « Connecter Google Calendar » (OAuth dédié). Mobile : même flux via navigateur système, retour par deep link.

## 5. Écrans et parcours

### Web

| Écran                          | Contenu                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `/login`, `/signup`, `/forgot` | Auth                                                                                                                                 |
| `/app` (planner)               | **Sidebar** Brain dump/listes (redimensionnable) · **Calendar Kanban** · **Timebox** (3 volets) ; bascule « Calendar » = vue semaine |
| Focus                          | 1 colonne + timebox du jour                                                                                                          |
| Modale de tâche                | Édition complète (titre, notes, label, estimé/réel/timer, priorité, échéance, sous-tâches, récurrence, pièces jointes, mail)         |
| Analytics                      | Graphiques, âge du Brain dump, export CSV                                                                                            |
| Daily Planning / Shutdown      | Assistants pas-à-pas plein écran                                                                                                     |
| Templates                      | Vue dédiée avec cartes à glisser                                                                                                     |
| Settings                       | Général, Power Features, Calendriers, Labels, Raccourcis, Notifications, Données du compte                                           |
| Quick Capture                  | `Ctrl/Cmd+K` (palette) avec aperçu de l'analyse                                                                                      |

### Mobile

| Onglet / écran          | Contenu                                           |
| ----------------------- | ------------------------------------------------- |
| **Aujourd'hui**         | Colonne du jour + bandeau de jours + bouton « + » |
| **Timebox**             | Grille horaire jour (semaine sur tablette)        |
| **Brain dump / Listes** | Liste + sélecteur de listes                       |
| **Plus**                | Analytics, Templates, Réglages                    |
| Détail de tâche         | Sheet natif à detents                             |
| Timer                   | Barre persistante + écran plein écran             |
| Rituels                 | Daily Planning / Shutdown                         |
| Partage/Widget (V2)     | Ajout au Brain dump depuis l'extérieur            |

## 6. Hors-ligne et performances

- **MVP** : cache TanStack Query persisté (MMKV), **file de mutations** rejouée à la reconnexion (UUID générés côté client → pas de doublon à la relecture).
- **V1** : base locale (SQLite) et sync par delta (`GET /sync?since=`) pour un démarrage instantané.
- Mises à jour optimistes sur : création, complétion, déplacement, réordonnancement, changement de label.
- Skeletons plutôt que spinners ; pas d'écran blanc au retour au premier plan.
- Web : Server Components pour les shells, **client components** pour le planner (DnD) ; session Supabase en **cookies** via `@supabase/ssr` + middleware de rafraîchissement ; jamais de clé `service_role` côté Next.js client.
- Mobile : `memo` sur `TaskCard`, `getItemLayout`/`estimatedItemSize`, images/pièces jointes en miniatures, animations sur le thread UI.
- Budget : interaction < 100 ms, ouverture de la tâche < 200 ms, 60 fps pendant le drag.

## 7. Temps, timer et fuseaux (pièges fréquents)

- **Jour** = `date` locale (`'YYYY-MM-DD'`) ; **heure de timebox** = instant UTC. Ne jamais construire un jour avec `new Date(string)`.
- Le serveur décide de « aujourd'hui » via `users.timezone` ; le client affiche avec le même fuseau (pas celui de l'appareil si l'utilisateur a changé de pays sans le déclarer : proposer de mettre à jour).
- **Timer** : afficher `now - startedAt` (jamais incrémenter un compteur) ; il survit au retour d'arrière-plan.
- Android : timer en arrière-plan = **service de premier plan + notification persistante** ; iOS : notification locale programmée à la fin du bloc Pomodoro.

## 8. Qualité

| Niveau        | Web                                                             | Mobile                                              |
| ------------- | --------------------------------------------------------------- | --------------------------------------------------- |
| Unitaire      | Vitest (hooks, parsers, calcul d'heure de drop)                 | Jest (idem)                                         |
| Composants    | Testing Library                                                 | RNTL                                                |
| E2E           | **Playwright** : créer → glisser liste→jour→timebox → compléter | **Maestro** : même scénario                         |
| Accessibilité | `axe` en CI, test clavier du DnD                                | VoiceOver/TalkBack manuels, actions d'accessibilité |
| Visuel        | Storybook + snapshots des composants clés                       | Storybook RN (optionnel)                            |

Définition de « terminé » pour une feature : implémentée sur **web et mobile** (ou décision documentée), états chargement/vide/erreur/hors-ligne, clair + sombre, accessible, testée, et journalisée dans `FEATURES.md`.

## 9. Plan d'implémentation

| Étape | Livrable          | Contenu                                                                                                                                                                                   |
| ----- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Fondations        | Monorepo, projet Supabase local (`supabase start`), migrations de base + RLS + tests pgTAP, `design-tokens`, `packages/supabase`, auth (email, Google, Apple) web + mobile, layouts vides |
| 1     | Capture           | Brain dump, listes, CRUD tâches, sous-tâches, labels, modale/sheet de tâche                                                                                                               |
| 2     | **Planification** | Calendar Kanban, **DnD liste↔jour↔liste**, estimé/réel, total de colonne                                                                                                                  |
| 3     | **Timebox**       | Grille, drop avec aimantation, retour au Kanban, réglages de calendrier                                                                                                                   |
| 4     | Automatismes      | Rollover (pg_cron + Edge Function), RPC `complete_task`, récurrence                                                                                                                       |
| 5     | Power Features 1  | Priorité, échéances + rappels, templates (DnD), pièces jointes                                                                                                                            |
| 6     | Temps             | Timer, Pomodoro, notifications, analytics, export CSV                                                                                                                                     |
| 7     | Confort           | Recherche, quick capture, actions groupées, raccourcis, focus, vue semaine, rituels                                                                                                       |
| 7 bis | **Calendriers 1** | Calendriers de l'appareil (iOS/Android) en lecture, fusion dans la timebox                                                                                                                |
| 8     | Hors-ligne        | File de mutations, puis base locale                                                                                                                                                       |
| 9     | **Calendriers 2** | Google serveur (OAuth, Vault, synchro, push, écriture) ; lancer en parallèle la vérification OAuth Google                                                                                 |
| 10    | V2                | ICS/CalDAV, Email → Task, Notion/Todoist/Slack, widgets, assistant IA (optionnel)                                                                                                         |

Jalon **MVP testable** : fin de l'étape 4 (on peut vivre dedans au quotidien).

## 10. Checklist de revue d'une feature front

- [ ] Types depuis `packages/supabase` (générés) et schémas depuis `packages/shared`
- [ ] Nouveau besoin de données ⇒ migration + RLS + test pgTAP (voir `backend/`)
- [ ] Mise à jour optimiste + retour arrière + toast d'erreur
- [ ] Équivalent web et mobile (ou écart documenté)
- [ ] Drag & drop : alternative sans geste, haptique, auto-scroll
- [ ] Fuseaux horaires : aucune manipulation de dates « à la main »
- [ ] Power Feature désactivée = UI masquée, données conservées
- [ ] Tests unitaires + 1 scénario E2E
