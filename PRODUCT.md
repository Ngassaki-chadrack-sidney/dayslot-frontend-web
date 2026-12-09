# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

> Le web (Next.js) est la surface actuelle et la priorité. iOS et Android via Expo/React Native sont prévus après le web ; ils ne sont pas encore scaffoldés.

## Users

Grand public, tout planificateur : toute personne qui veut reprendre le contrôle de sa journée sans adopter un outil lourd — indépendants, salariés, étudiants. Le moment d'usage est le début de journée (vider la tête, choisir quoi faire) et la fin de journée (bilan et préparation du lendemain).

## Product Purpose

dayslot réunit une todo list et un calendrier en un seul flux : déverser ce qu'on a en tête (Brain dump), choisir ce qui rentre aujourd'hui, donner un créneau à chaque tâche (timebox), puis laisser ce qui reste rouler vers le lendemain. Le succès se mesure à la capacité de vivre dans l'outil au quotidien sans friction. Tout est gratuit : aucun paywall, aucune limite de fonctionnalité, aucune carte bancaire.

## Positioning

La mécanique brain dump → sélection du jour → timebox → rollover, proposée gratuitement et sans abonnement, sous une identité propre. Le produit reproduit le fonctionnement d'Ellie, pas son identité : ni nom, ni mascotte, ni logo, ni illustrations, ni textes, ni palette d'Ellie. Positionnement retenu : produit à identité originale inspiré du fonctionnement d'Ellie, pas un clone identitaire.

## Operating Context

- Web planner en trois volets : sidebar (Brain dump + listes), Calendar Kanban (une colonne par jour), Timebox horaire.
- Rituels guidés : Daily Planning (revoir hier, choisir le jour, vérifier la capacité, timeboxer) et Daily Shutdown.
- Overlay d'événements de calendrier (appareil sur mobile, Google) distinct du style des tâches.
- Usage mobile prévu : colonne du jour plein écran, bandeau de jours, timebox, tiroir Brain dump, drag & drop au long press.
- Documentation produit et technique de référence dans `docs/` (FEATURES, FRONTEND, DESIGN_SYSTEM, CALENDARS, backend Supabase) ; FEATURES.md est la source des fonctionnalités et de leur phasage.

## Capabilities and Constraints

- Confirmé : auth email + mot de passe aujourd'hui ; Google et Sign in with Apple prévus dès le MVP. Backend Supabase (Postgres + RLS + Realtime + Storage + Edge Functions + pg_cron).
- Confirmé : web Next.js App Router + Tailwind + shadcn/ui ; mobile Expo/React Native prévu après le web.
- Confirmé : toutes les fonctionnalités sont gratuites et sans billing ; « simple par défaut », les Power Features s'activent dans les réglages et masquent leur UI quand elles sont désactivées sans supprimer les données.
- Confirmé : déplacements drag & drop optimistes avec retour arrière ; les dates « jour » sont des dates calendaires locales (`YYYY-MM-DD`), les heures de timebox des instants UTC.
- Roadmap documentée : MVP (auth, brain dump, listes, tâches, sous-tâches, labels, estimé/réel, Kanban, timebox, rollover, récurrence, Power Features, réglages, export) → V1 (templates, priorité, échéances, pièces jointes, timer/Pomodoro, notifications, analytics, recherche, quick capture, rituels, vue semaine) → V2 (calendriers Google serveur, ICS/CalDAV, email→task, intégrations, widgets, IA optionnelle).
- Points explicitement non tranchés : lib DnD du mobile, Unistyles vs NativeWind, éditeur de notes riches, calendrier exact de livraison V1/V2, assistant IA (optionnel, désactivé par défaut).

## Brand Commitments

- Nom : dayslot.
- Voix et copy en français, ton calme, simple, sans friction.
- Identité originale obligatoire : ne pas reprendre le nom, la mascotte (hamster), le logo, les illustrations, les couleurs exactes, les textes ni les vidéos d'Ellie.
- La palette et les tokens de `docs/DESIGN_SYSTEM.md` sont une proposition de départ « à ajuster avec ta marque », pas un engagement de marque figé.

## Evidence on Hand

- Spécifications produit et techniques réelles dans `docs/` ; FEATURES.md décrit le comportement cible d'Ellie.
- Code existant : landing page, auth Supabase (email/mot de passe, OAuth callback), page protégée en placeholder, thème clair/sombre, shadcn/ui.
- Absences à ne pas inventer : aucun utilisateur réel, témoignage, logo client, benchmark, métrique de succès, tarif ni preuve de marché.

## Product Principles

1. Simple par défaut, puissance sur demande : les fonctions avancées n'apparaissent que si on les active.
2. Le geste est l'action centrale : glisser une carte doit être évident, avec une alternative sans geste partout.
3. Rien ne se perd : rollover, file de mutations hors-ligne, mises à jour optimistes avec retour arrière.
4. Gratuit et sans friction : pas de paywall, pas de carte bancaire, pas d'upsell.
5. Calme et lisible : une action principale par écran, peu de couleurs, beaucoup d'espace ; jamais plus de 4 méta-infos sur une carte compacte.

## Accessibility & Inclusion

Exigences non négociables issues de `docs/DESIGN_SYSTEM.md` : contraste texte ≥ 4.5:1 et UI ≥ 3:1 dans les deux thèmes ; toute interaction drag & drop a une alternative accessible (menu « Déplacer vers… », actions VoiceOver/TalkBack) ; Dynamic Type jusqu'à 140 % sans perte de contenu ; l'information n'est jamais portée par la couleur seule (label = couleur + nom, priorité = couleur + icône) ; Reduce Motion respecté ; cibles tactiles ≥ 44 pt iOS / 48 dp Android ; support clavier externe sur tablette.
