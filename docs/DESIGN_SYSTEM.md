# DESIGN SYSTEM — Mobile (React Native)

> Lecture : « design system » = système de design (tokens + composants + règles). Ce fichier est la source de vérité côté mobile. Les tokens vivent dans un package partagé `packages/design-tokens` pour que le web (Tailwind) reste cohérent.
> Principe : **natif d'abord** (voir `EXPO_UI.md`), composants custom uniquement pour ce qui est spécifique au produit : carte de tâche, colonne-jour, timebox, drag & drop.

## 1. Principes

1. **Calme par défaut.** Peu de couleurs, beaucoup d'espace. Les fonctions avancées (Power Features) n'apparaissent que si activées.
2. **Une action principale par écran.** Ajouter une tâche doit toujours être à un tap.
3. **Le geste est la fonction.** Glisser une carte doit être aussi évident que la toucher. Retour haptique à chaque étape du drag.
4. **Lisible d'un coup d'œil.** Label (couleur), priorité (drapeau), estimation (puce), échéance (badge) : jamais plus de 4 méta-infos visibles sur une carte compacte.
5. **Identité propre.** Ne pas reprendre la palette, la mascotte ni les illustrations d'Ellie.

## 2. Tokens

### 2.1 Couleurs (sémantiques, jamais de hex dans les composants)

Palette de départ (à ajuster avec ta marque ; originale, pas copiée d'Ellie).

| Token              | Clair     | Sombre    | Usage                          |
| ------------------ | --------- | --------- | ------------------------------ |
| `bg.canvas`        | `#F6F7F9` | `#0E1013` | Fond d'écran                   |
| `bg.surface`       | `#FFFFFF` | `#171A1F` | Cartes, colonnes               |
| `bg.surfaceRaised` | `#FFFFFF` | `#1F242B` | Carte en cours de drag, sheets |
| `bg.sunken`        | `#ECEEF2` | `#0A0C0F` | Fond de colonne, champs        |
| `border.subtle`    | `#E2E5EA` | `#2A3038` | Séparateurs                    |
| `border.strong`    | `#C9CED6` | `#3A424D` | Focus, contours actifs         |
| `text.primary`     | `#14171C` | `#F2F4F7` | Texte principal                |
| `text.secondary`   | `#5B6472` | `#A3ACB9` | Méta-infos                     |
| `text.disabled`    | `#98A0AD` | `#5E6773` | Désactivé                      |
| `accent.default`   | `#0F9D8A` | `#2CC5B0` | Actions principales, sélection |
| `accent.pressed`   | `#0B7F70` | `#4AD3BF` | État pressé                    |
| `accent.subtle`    | `#DDF4F0` | `#10312D` | Fond sélection                 |
| `onAccent`         | `#FFFFFF` | `#06201C` | Texte sur accent               |
| `danger.default`   | `#D92D20` | `#F97066` | Suppression, retard            |
| `warning.default`  | `#B54708` | `#FDB022` | Échéance proche                |
| `success.default`  | `#067647` | `#47CD89` | Tâche terminée                 |

**Priorité** : `priority.high` = danger, `priority.medium` = warning, `priority.low` = `#2E90FA`/`#53B1FD`, `priority.none` = pas d'icône.

**Labels** (palette utilisateur, 10 couleurs, chaque couleur a un fond léger et un texte contrasté ≥ 4.5:1) :
`red, orange, amber, lime, green, teal, blue, indigo, purple, pink` + `gray`.

**Timebox** : un bloc = `label.color` en fond à 16 % d'opacité + barre gauche 3 px pleine. Événement externe = hachures légères `bg.sunken` (distinct des tâches).

### 2.2 Typographie

Police **système** (SF Pro iOS, Roboto Android) pour la lisibilité et le Dynamic Type. Pas de police custom en MVP.

| Token        | Taille / interligne | Poids | Usage                         |
| ------------ | ------------------- | ----- | ----------------------------- |
| `display`    | 28 / 34             | 700   | Titres d'écran                |
| `title`      | 20 / 26             | 600   | Titre de colonne, de sheet    |
| `body`       | 16 / 22             | 400   | Texte courant, titre de tâche |
| `bodyStrong` | 16 / 22             | 600   | Emphase                       |
| `caption`    | 13 / 18             | 500   | Méta-infos, puces             |
| `micro`      | 11 / 14             | 600   | Heures de la timebox          |

Règles : `allowFontScaling` activé partout ; plafonner à `maxFontSizeMultiplier={1.4}` sur la timebox et les puces pour ne pas casser la grille.

### 2.3 Espacement, rayons, élévation

- Échelle 4 pt : `space.1=4, 2=8, 3=12, 4=16, 5=20, 6=24, 8=32, 10=40`.
- Rayons : `radius.sm=8` (puces), `radius.md=12` (cartes), `radius.lg=16` (colonnes, sheets), `radius.full=999`.
- Élévation : `elevation.0` (aucune), `elevation.1` (carte repos : bordure `border.subtle`, pas d'ombre), `elevation.2` (carte en drag : ombre + `scale(1.03)`), `elevation.3` (sheet/menu).
- Cibles tactiles : **minimum 44×44 pt (iOS) / 48×48 dp (Android)**, même si le visuel est plus petit (`hitSlop`).

### 2.4 Motion

| Token           | Valeur                      | Usage                                  |
| --------------- | --------------------------- | -------------------------------------- |
| `motion.fast`   | 120 ms                      | Pressed, toggles                       |
| `motion.base`   | 220 ms                      | Apparition de carte, changement de vue |
| `motion.slow`   | 320 ms                      | Sheet, transitions de page             |
| `spring.snappy` | `damping 20, stiffness 240` | Drop d'une carte, retour à sa place    |
| `spring.soft`   | `damping 18, stiffness 140` | Layout (réordonnancement)              |

Règles : toute animation est coupée ou réduite si `Reduce Motion` est actif (`useReducedMotion` de Reanimated). Les animations de layout passent par Reanimated (thread UI), jamais par `Animated` JS.

### 2.5 Haptique

| Moment                                                           | Retour                |
| ---------------------------------------------------------------- | --------------------- |
| Début de drag (long press validé)                                | `impactMedium`        |
| Franchissement d'une zone de dépôt / d'une graduation de timebox | `selection`           |
| Drop réussi                                                      | `impactLight`         |
| Tâche terminée                                                   | `notificationSuccess` |
| Erreur / drop refusé                                             | `notificationError`   |

Toujours via un wrapper `haptics.ts` qui respecte un réglage utilisateur « Retours haptiques ».

### 2.6 Icônes

SF Symbols sur iOS (`expo-symbols`), Material Symbols sur Android, avec un composant `<Icon name="…">` unique qui mappe les noms. Épaisseur 1.5–2 px, taille 20/24.

## 3. Thème et implémentation (avec Expo UI)

- Tokens en TypeScript dans `packages/design-tokens` (`light`, `dark`, `space`, `radius`, `type`, `motion`) : **source de vérité unique**.
- **Deux familles de composants, un seul jeu de tokens** :

| Famille                                   | Utilisée pour                                                         | Comment les tokens s'appliquent                                                                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Expo UI** (`@expo/ui`, SwiftUI/Compose) | Sheets, formulaires, réglages, pickers, interrupteurs, listes natives | Hook `useExpoUiTheme()` : traduit nos tokens en **props/modificateurs** Expo UI (couleur d'accent, texte, fonds). Pas de `style` flexbox sur ces composants |
| **React Native pur** (Reanimated)         | `TaskCard`, `DayColumn`, `Timebox`, drag & drop, `TimerBar`           | Styles Unistyles (ou StyleSheet) alimentés par les mêmes tokens                                                                                             |

- Styles RN : **react-native-unistyles** (thèmes clair/sombre, variants, breakpoints téléphone/tablette) ; alternative NativeWind. À trancher une fois.
- Thème : suit le système par défaut, réglable Clair/Sombre/Système (F-51).
- Android : **accent = notre couleur** par défaut ; « couleurs dynamiques » (Material You) seulement si l'utilisateur l'active.
- Aucune valeur de couleur, d'espacement ou de rayon en dur dans un écran : uniquement des tokens. Les composants Expo UI héritent du rendu natif (polices système, contrôles) : on ne cherche **pas** à les rendre identiques entre iOS et Android, on cherche la **cohérence d'accent, d'espacement et de hiérarchie**.

## 4. Composants (spec)

Chaque composant a : variants, états, tokens utilisés, accessibilité. Tous dans `apps/mobile/src/ui/`.

### 4.1 Primitives

| Composant                      | Variants / états                                                          | Notes                                                                       |
| ------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `Text`                         | `display/title/body/bodyStrong/caption/micro`, couleur par token          | Gère Dynamic Type                                                           |
| `Button`                       | `primary / secondary / ghost / danger`, `sm/md/lg`, `loading`, `disabled` | Hauteur 48 en `md`, haptique `impactLight`                                  |
| `IconButton`                   | `ghost / filled`, cible 44+                                               | `accessibilityLabel` obligatoire                                            |
| `Chip`                         | `neutral / label / estimate / due / priority`, `selected`                 | Base de toutes les puces de carte                                           |
| `Input`                        | `default / multiline / search`, `error`                                   | Champ natif (`TextInput` Expo UI) ; voir `react-native-keyboard-controller` |
| `Checkbox`                     | `unchecked / checked / indeterminate`                                     | Animation 120 ms, haptique `notificationSuccess` à la complétion            |
| `Divider`, `Spacer`, `Surface` | —                                                                         | —                                                                           |
| `Badge`, `Avatar`              | —                                                                         | Compteurs, initiales                                                        |

### 4.2 Composants produit

| Composant                                         | Rôle                                      | Détails clés                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TaskCard`                                        | Carte de tâche                            | Variants `compact` / `full`. Contenu : checkbox, titre (2 lignes max), puces (label, estimé/réel, échéance, priorité, sous-tâches `x/y`, récurrence, pièce jointe, mail). États : `idle`, `pressed`, `dragging` (élévation 2, scale 1.03, opacité 0.95), `placeholder` (fantôme à l'ancienne place, opacité 0.35), `completed` (titre barré, opacité 0.6), `overdue` (bord `danger`). |
| `TaskCardSkeleton`                                | Chargement                                | Même gabarit que `TaskCard`, pas de spinner plein écran.                                                                                                                                                                                                                                                                                                                              |
| `DayColumn`                                       | Colonne-jour du Kanban                    | En-tête : jour, date, total estimé (jauge qui passe `warning` puis `danger` au-delà du workday threshold). Pied : « Ajouter une tâche ». Zone de dépôt avec indicateur d'insertion (ligne `accent`, 2 px).                                                                                                                                                                            |
| `DayPager`                                        | Kanban mobile                             | **Une colonne plein écran**, swipe horizontal entre jours (infini). Le Brain dump est un tiroir/onglet. Bouton « Focus ».                                                                                                                                                                                                                                                             |
| `ListSwitcher`                                    | Choix de liste                            | `BottomSheet` Expo UI (ou `formSheet`) avec liste, « Nouvelle liste ». Brain dump toujours en premier, sans menu d'édition.                                                                                                                                                                                                                                                           |
| `EventBlock`                                      | Événement de calendrier (Google/appareil) | Hachures légères `bg.sunken`, **non déplaçable**, nom du calendrier en `caption` ; événement refusé = masqué ou barré (réglage).                                                                                                                                                                                                                                                      |
| `Timebox`                                         | Grille horaire                            | Lignes toutes les heures, graduations au pas réglé (5 min → 1 h). Blocs `TimeboxBlock`, événements `EventBlock`, ligne « maintenant » `accent`. Scroll vertical, auto-scroll pendant le drag.                                                                                                                                                                                         |
| `TimeboxBlock`                                    | Tâche planifiée                           | Hauteur ∝ durée estimée, poignée de redimensionnement bas, déplacement par long press.                                                                                                                                                                                                                                                                                                |
| `QuickAddBar`                                     | Ajout rapide                              | Champ + aperçu de l'analyse (`tomorrow 2pm`, `#label`, `@liste`, `=45m`) en puces.                                                                                                                                                                                                                                                                                                    |
| `LabelPicker`, `PriorityPicker`, `EstimatePicker` | Sélecteurs                                | `Picker` Expo UI / sheets, un seul label.                                                                                                                                                                                                                                                                                                                                             |
| `RecurrenceSheet`                                 | Récurrence                                | Presets + « Personnalisé » + « À une heure précise ».                                                                                                                                                                                                                                                                                                                                 |
| `SubtaskList`                                     | Sous-tâches                               | Case + titre, réordonnables, swipe pour supprimer.                                                                                                                                                                                                                                                                                                                                    |
| `TimerBar`                                        | Timer / Pomodoro                          | Barre persistante au-dessus de la tab bar : tâche, compte à rebours, pause/stop. Extensible en plein écran.                                                                                                                                                                                                                                                                           |
| `RitualScreen`                                    | Daily Planning / Shutdown                 | Étapes numérotées, bouton « Suivant », progression en haut.                                                                                                                                                                                                                                                                                                                           |
| `EmptyState`                                      | États vides                               | Illustration **originale** simple + 1 phrase + 1 action.                                                                                                                                                                                                                                                                                                                              |
| `Toast`, `UndoSnackbar`                           | Retour                                    | « Tâche déplacée — Annuler » pendant 5 s après un drop ou une suppression.                                                                                                                                                                                                                                                                                                            |

### 4.3 Matrice d'états de `TaskCard`

| État                | Visuel                                          | Interaction               |
| ------------------- | ----------------------------------------------- | ------------------------- |
| Repos               | `bg.surface`, bordure subtile                   | Tap = ouvrir la tâche     |
| Pressé              | `bg.sunken`                                     | —                         |
| Long press (400 ms) | Haptique, passe en `dragging`                   | Drag                      |
| Dragging            | Ombre, scale 1.03                               | Zones de dépôt réagissent |
| Terminé             | Barré, 60 %                                     | Tap sur la case = rouvrir |
| En retard           | Bord gauche `danger`                            | —                         |
| Sélection multiple  | Case de sélection visible, fond `accent.subtle` | Barre d'actions groupées  |

## 5. Accessibilité (non négociable)

- Contraste texte ≥ 4.5:1, éléments d'UI ≥ 3:1 dans les deux thèmes.
- Tout le drag & drop a une **alternative sans geste** : menu « Déplacer vers… » (jour, liste, heure) accessible par VoiceOver/TalkBack. Utiliser `accessibilityActions` (`move_up`, `move_down`, `move_to_day`, `schedule`).
- `accessibilityLabel` + `accessibilityRole` + `accessibilityState` sur chaque contrôle ; la carte annonce « Titre, label, 30 minutes, échéance demain ».
- L'information n'est jamais portée par la couleur seule (label = couleur **+ nom**, priorité = couleur **+ icône**).
- Dynamic Type jusqu'à 140 % sans coupure du contenu essentiel.
- Support clavier externe sur tablette (Tab, Entrée, flèches).

## 6. Tablette

Breakpoint `>= 768 dp` : sidebar (Brain dump/listes) + Kanban multi-colonnes + timebox côte à côte. Vue semaine pleine. Même composants, layouts différents via Unistyles.

## 7. Checklist de revue d'un écran

- [ ] Uniquement des tokens (pas de valeurs en dur)
- [ ] Clair et sombre vérifiés
- [ ] Cibles tactiles ≥ 44/48
- [ ] Dynamic Type 140 % OK
- [ ] Alternative sans geste pour chaque drag
- [ ] États : chargement, vide, erreur, hors-ligne
- [ ] Haptique cohérente avec la table §2.5
- [ ] Reduce Motion respecté
