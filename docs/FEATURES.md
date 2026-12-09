# FEATURES — Clone d'Ellie (Free plan uniquement)

> Source : ellieplanner.com + guide.ellieplanner.com (novembre 2026).
> **Stack retenue** : Supabase (backend), Next.js + shadcn/ui (web), React Native + Expo UI (mobile). Détails : `backend/`, `frontend/`, `mobile/`, `calendar/`.
> Objectif : reproduire le **fonctionnement**, pas l'identité. On ne reprend ni le nom, ni la mascotte (hamster), ni le logo, ni les illustrations, ni les textes marketing.

## 0. Ce qu'on a trouvé sur Ellie

- Plateformes : **Web, Mac, Windows, iPhone, iPad**. **Pas d'app Android** (confirmé sur leur page pricing).
- Modèle : abonnement 9,99 $/mois, pas de free plan, essai 7 jours, Lifetime 299,99 $. Chez nous : **tout est gratuit, aucun paywall, aucun billing**.
- Philosophie : simple par défaut, les fonctions avancées sont des **Power Features** activables dans les réglages.
- Méthode : **Brain dump → choisir ce qui rentre aujourd'hui → timeboxer à côté du calendrier → rouler avec la journée** (rollover).
- Avantage pour nous : React Native nous donne **iOS + Android** avec une seule base de code.

> Transparence : les pages Search, Fresh Start, AI Assistant, Convert events, Quick Capture (page dédiée), Notion/Todoist/Slack/Zapier/MCP n'ont pas pu être lues en détail (limite d'outils). Pour ces points, on s'appuie sur la description de la page d'accueil et de l'index de la doc. Elles sont marquées « à confirmer ».

## 1. Modèle mental

```
Brain Dump (liste par défaut)  ─┐
Lists (mini brain dumps)       ─┼─► Calendar Kanban (1 colonne = 1 jour) ─► Timebox (créneau horaire)
Templates (power feature)      ─┘                │
                                                 └─► Rollover à minuit ─► Daily Shutdown
```

## 2. Features par domaine

Légende phase : **MVP** = indispensable pour tester l'idée · **V1** = parité fonctionnelle · **V2** = intégrations et confort.
Légende plateforme : W = web, M = mobile.

### 2.1 Capture et organisation

| ID   | Feature               | Détail (comportement d'Ellie)                                                                                                                                                                                                              | W/M | Phase |
| ---- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ----- |
| F-01 | Brain Dump            | Liste par défaut, **non renommable, non supprimable**. Panneau latéral redimensionnable/réductible sur web. Les tâches du Brain Dump ne roulent pas.                                                                                       | W+M | MVP   |
| F-02 | Lists                 | « Mini brain dumps » : créer, renommer, supprimer, emoji dans le nom. Mode **une liste à la fois** ou **toutes les listes** dans la sidebar, cartes compactes ou complètes.                                                                | W+M | MVP   |
| F-03 | Tâche                 | Titre, notes riches, label, estimation, temps réel, sous-tâches, récurrence, pièces jointes, priorité, échéance. Menu contextuel : dupliquer, supprimer.                                                                                   | W+M | MVP   |
| F-04 | Notes riches          | Gras, italique, souligné, barré, liens, listes à puces/numérotées. Barre de formatage au-dessus du clavier sur mobile.                                                                                                                     | W+M | V1    |
| F-05 | Sous-tâches           | Juste une case + un titre. Indicateur `x/y` sur la carte. Dupliquer/supprimer. Réglages : déplacer les terminées en bas, **compléter le parent quand tout est fait**.                                                                      | W+M | MVP   |
| F-06 | Labels                | **Un seul label par tâche**, couleur. Filtres par label partout. **Syntaxe `[label]` dans le titre** (insensible à la casse, seul le premier est pris, retire les crochets). Réglage pour désactiver.                                      | W+M | MVP   |
| F-07 | Priorité              | High / Medium / Low / None, drapeau coloré sur la carte. Ne déplace/planifie rien automatiquement. (Power Feature)                                                                                                                         | W+M | V1    |
| F-08 | Échéances (due dates) | Distinct de la date planifiée. Indicateur sur la carte dans une fenêtre de N jours (réglable). Vue « Due dates » dans la sidebar. Rappels : à l'échéance, quelques minutes avant, plus tôt dans la journée, X jours avant. (Power Feature) | W+M | V1    |
| F-09 | Pièces jointes        | Plusieurs fichiers par tâche, **25 Mo max**, aperçu + téléchargement. (Power Feature)                                                                                                                                                      | W+M | V1    |
| F-10 | Templates de tâches   | Description, notes, estimation, priorité, label, sous-tâches. **Pas** de récurrence ni de pièces jointes dans un template. Se **glissent** sur un jour ou sur la timebox pour créer la tâche. (Power Feature)                              | W+M | V1    |
| F-11 | Récurrence            | Presets + « Custom… ». Option **« À une heure précise »** = auto-timebox. Modifier = **cette instance seulement** ; « mettre à jour toutes les incomplètes » ; « Stop repeating » (futures) ; « Delete all instances ».                    | W+M | MVP   |
| F-12 | Actions groupées      | Shift-clic = barre d'actions : compléter, supprimer, glisser vers autre date/liste. Pas dans la timebox.                                                                                                                                   | W   | V1    |
| F-13 | Recherche             | Titres + notes (+ sous-tâches sur mobile). **À confirmer** : détail.                                                                                                                                                                       | W+M | V1    |

### 2.2 Planification

| ID   | Feature           | Détail                                                                                                                                                                                                                                         | W/M | Phase |
| ---- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ----- |
| F-20 | Calendar Kanban   | Tableau **horizontal infini**, une colonne par jour. Total des estimations en haut de colonne (jauge de capacité). Ajout de tâche en haut ou en bas (réglage).                                                                                 | W+M | MVP   |
| F-21 | **Drag & drop**   | Brain dump/listes ↔ jours ↔ timebox ; réordonner dans une colonne ; **retour de la timebox vers le Kanban** (retire l'heure, garde le jour) ; templates → jour/timebox.                                                                        | W+M | MVP   |
| F-22 | Timebox           | Calendrier du jour/de la semaine où l'on dépose les tâches. Fonctionne **sans** calendrier externe. Réglages : début de semaine, masquer week-ends, 1re heure visible, pas d'aimantation **5 min → 1 h**, 12/24 h, masquer événements refusés. | W+M | MVP   |
| F-23 | Vue semaine       | Mode « Calendar » : timebox au centre, Kanban d'un seul jour à droite. Aussi sur tablette. Pas de vue mois (non faite chez Ellie).                                                                                                             | W+M | V1    |
| F-24 | Rollover          | À minuit (fuseau local) les tâches incomplètes passent au jour suivant, en haut ou en bas. **Pas** pour le Brain dump. **Pas** si plus de **14 jours** de retard. Rollover des récurrentes = réglage séparé, **off par défaut**.               | W+M | MVP   |
| F-25 | Focus mode        | Une seule colonne (aujourd'hui) + la timebox du jour, rien d'autre.                                                                                                                                                                            | W+M | V1    |
| F-26 | Workday threshold | Limite de capacité journalière (estimation totale) avec exclusion de labels.                                                                                                                                                                   | W   | V1    |
| F-27 | Daily Planning    | Rituel guidé : revoir hier → choisir le travail du jour → vérifier la capacité → timeboxer. Raccourci `Ctrl/Cmd+Shift+P`. (Web/desktop chez Ellie, **on le fait aussi sur mobile**.)                                                           | W+M | V1    |
| F-28 | Daily Shutdown    | Rituel de fin de journée : « Ce que tu as fait » / « Ce que tu as manqué » (on peut déplacer d'une liste à l'autre), puis préparer demain.                                                                                                     | W+M | V1    |

### 2.3 Temps

| ID   | Feature      | Détail                                                                                                                                                                                            | W/M | Phase |
| ---- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ----- |
| F-30 | Temps estimé | Puce sur la carte, menu avec temps réel + bouton démarrer. Estimation par défaut réglable.                                                                                                        | W+M | MVP   |
| F-31 | Temps réel   | Saisie manuelle ou via timer. **À la complétion, si vide, on copie l'estimé.**                                                                                                                    | W+M | MVP   |
| F-32 | Timer        | Chrono qui s'ajoute au temps réel à l'arrêt. Démarrage auto de la tâche suivante (option).                                                                                                        | W+M | V1    |
| F-33 | Pomodoro     | Durée focus/pause, son, notifications de phase. **Restauré après rechargement/déconnexion.** Pause/reprise/skip pause/stop. Barre de timer flottante. (Power Feature)                             | W+M | V1    |
| F-34 | Analytics    | Temps par label (graph + %), estimé vs réel, **âge moyen du Brain dump**, bouton « Needs attention » (tri par âge + suppression/complétion en masse), liste des tâches terminées, **export CSV**. | W   | V1    |

### 2.4 Notifications, saisie rapide, raccourcis

| ID   | Feature                    | Détail                                                                                                                                             | W/M                     | Phase |
| ---- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ----- |
| F-40 | Notifications timebox      | Pour tâches timeboxées **et** événements. Pile à l'heure ou un peu avant.                                                                          | W+M                     | V1    |
| F-41 | Rappels échéance / rituels | Voir F-08, F-27, F-28 (heure réglable pour planning et shutdown).                                                                                  | W+M                     | V1    |
| F-42 | Quick Capture              | Saisie rapide avec langage naturel : `tomorrow at 2pm`, `#label`, `@list`, `=45m`. Aperçu de ce qui a été compris. `Ctrl/Cmd+Entrée` pour valider. | W (+M via share/widget) | V1    |
| F-43 | Raccourcis clavier         | Personnalisables, détection de conflits, `?` pour la liste.                                                                                        | W                       | V1    |

### 2.5 Réglages et données

| ID   | Feature              | Détail                                                                                                                                        | W/M | Phase |
| ---- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --- | ----- |
| F-50 | Power Features       | Interrupteurs : Pomodoro, templates, due dates, priorité, pièces jointes, analytics, email forwarding, daily planning… **Simple par défaut.** | W+M | MVP   |
| F-51 | Apparence            | Thème système/clair/sombre, page de démarrage (aucune, Today, Timebox, Brain dump), format d'heure, début de semaine.                         | W+M | MVP   |
| F-52 | Comportement         | Nouvelle tâche en haut/bas, déplacer les terminées en bas, rollover, etc.                                                                     | W+M | MVP   |
| F-53 | Export / suppression | Export des données, suppression du compte.                                                                                                    | W+M | MVP   |
| F-54 | Fresh Start          | Vider une partie des données de planning **sans supprimer le compte**. **À confirmer.**                                                       | W   | V2    |

### 2.6 Calendriers (cœur du produit : todo list + calendrier)

Détail technique : `calendar/CALENDARS.md`. **Apple n'a pas d'API calendrier publique** : sur iPhone on lit/écrit **localement** (EventKit) ; Google passe par OAuth + serveur.

| ID   | Feature                       | Détail                                                                                                                                                                                                                   | Phase     |
| ---- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| F-60 | **Calendriers de l'appareil** | iOS : calendriers iCloud **et** comptes Google ajoutés au téléphone ; Android : calendriers du téléphone (dont Google). Overlay dans la timebox, toggle par calendrier. Données **locales**, jamais envoyées au serveur. | **V1**    |
| F-61 | Écriture vers l'appareil      | Option « écrire mes tâches timeboxées » dans un calendrier « Planner ».                                                                                                                                                  | V1        |
| F-62 | **Google Calendar (serveur)** | OAuth dédié (séparé du login), synchro incrémentale, plusieurs calendriers, overlay identique sur web et mobile, déconnexion propre.                                                                                     | **V1/V2** |
| F-63 | Écriture vers Google          | Tâche timeboxée → événement (calendrier « Planner » recommandé), mise à jour/suppression, anti-boucle, sync bidirectionnelle en option.                                                                                  | V2        |
| F-64 | Événement → tâche             | Convertir un événement en tâche (sync optionnelle).                                                                                                                                                                      | V2        |
| F-65 | iCloud pour le web            | Lien **ICS** (lecture seule) puis **CalDAV** (mot de passe d'app) si demandé.                                                                                                                                            | V2        |
| F-66 | Réglages calendriers          | Masquer les refusés, calendrier d'écriture, état de compte (`needs_reauth`), dédoublonnage appareil/serveur.                                                                                                             | V1        |

### 2.7 Autres intégrations (V2)

| ID   | Feature                     | Détail                                                                                                                                      |
| ---- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| F-70 | Email → Task                | 2 adresses secrètes (Brain dump / Today), `[label]` dans le sujet, mail attaché, PJ 10 Mo. Edge Function + webhook du fournisseur d'emails. |
| F-71 | Notion                      | Import + sync bidirectionnelle.                                                                                                             |
| F-72 | Todoist                     | Import puis sync.                                                                                                                           |
| F-73 | Slack                       | Message → tâche dans le Brain dump.                                                                                                         |
| F-74 | API / MCP                   | API publique et serveur MCP pour assistants IA.                                                                                             |
| F-75 | AI Assistant                | Optionnel ; clé API de l'utilisateur ou désactivé par défaut (coût LLM).                                                                    |
| F-76 | Widgets / raccourcis vocaux | App Intents (iOS), App Shortcuts (Android).                                                                                                 |

## 3. Ce qu'on ne copie pas

- Paywall, essai, tarifs, Stripe, codes étudiants.
- Apps Mac/Windows (menu bar, timer flottant desktop). Le web en PWA suffit.
- Nom, mascotte, illustrations, couleurs exactes, textes, vidéos.
- Page « comparaisons / guides SEO » du site marketing.

## 4. Ordre de livraison conseillé

1. **MVP** : auth, Brain dump, lists, tâches, sous-tâches, labels, estimé/réel, Kanban par jour, drag & drop, timebox locale, rollover, récurrence, Power Features (squelette), réglages de base, export.
2. **V1** : templates, priorité, échéances, pièces jointes, timer + Pomodoro, notifications, analytics, recherche, quick capture, actions groupées, raccourcis, plannings/shutdown, vue semaine, focus.
3. **V2** : écriture Google, ICS/CalDAV, email → task, import Notion/Todoist, Slack, API/MCP, widgets, assistant IA.

> Les **calendriers de l'appareil** (F-60) arrivent dès la V1 : c'est la voie la plus rapide pour avoir Apple **et** Google sur mobile. Google serveur (F-62) demande la **vérification OAuth de Google** : à lancer tôt.

## 5. Critères d'acceptation transversaux

- Chaque déplacement par drag & drop est **optimiste** (UI immédiate) puis confirmé par Supabase, avec **retour arrière** en cas d'échec.
- Toute table a sa **RLS** et un test d'isolation entre utilisateurs.
- Les tâches créées hors-ligne ne se perdent jamais (file d'attente locale rejouée).
- Les dates « jour » sont des **dates calendaires locales** (pas des instants UTC) ; les heures de timebox sont des instants + le fuseau de l'utilisateur.
- Chaque Power Feature désactivée **masque** son UI sans supprimer les données.
