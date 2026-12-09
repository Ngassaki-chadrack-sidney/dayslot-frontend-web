# EXPO UI — Mobile (React Native)

> Remplace `NATIVE_COMPONENTS.md` (archivé). Règle inchangée : **natif d'abord**, custom seulement pour ce qui est propre au produit (carte de tâche, colonne-jour, timebox, drag & drop).
> ⚠️ Expo UI évolue vite. Les noms d'API ci-dessous viennent de la doc officielle consultée en 2026 ; **vérifie le catalogue de composants de ta version de SDK** avant d'écrire un écran.

## 1. Ce qu'est Expo UI

- Package **`@expo/ui`** : expose les **vraies primitives SwiftUI (iOS) et Jetpack Compose (Android)** à React, pas une réimplémentation JavaScript.
- **Stable depuis Expo SDK 56** (mai 2026) ; inclus dans le template par défaut et dans **Expo Go**. Prends la SDK la plus récente que ton projet supporte (une SDK 57 existe dans la doc).
- Ce n'est **pas** un kit de design avec thème : c'est une bibliothèque de **primitives**. Notre identité visuelle vient de nos **tokens** (`packages/design-tokens`).
- Trois niveaux d'import :

| Import                     | Usage                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `@expo/ui` (**universel**) | Un seul arbre de composants pour Android, iOS et web. **Point de départ par défaut.** |
| `@expo/ui/swift-ui`        | Besoins spécifiques iOS (ex. `glassEffect()`, modificateurs SwiftUI)                  |
| `@expo/ui/jetpack-compose` | Besoins spécifiques Android (ex. `DockedSearchBar`, Material 3, `useMaterialColors`)  |

Les trois se **mélangent** dans le même `Host`.

## 2. Règles de fonctionnement

1. **`Host`** : tout composant Expo UI vit dans un `Host` (pont vers SwiftUI/Compose). Garder les arbres Expo UI **autonomes** et les frontières nettes.
2. **Pas de flexbox / `style` RN** sur les composants natifs : la mise en page et le style passent par les **composants de layout** (`Row`, `Column`…) et les **modificateurs** de chaque plateforme.
3. **Mélanger avec React Native** : on peut placer des composants RN en enfants (via `RNHostView`) ; dès qu'on les rend, on **sort** du contexte SwiftUI/Compose — pour y revenir, ré-envelopper dans un `Host`.
4. **Drop-in replacements** : Expo UI fournit des remplaçants compatibles de libs communautaires courantes (voir §3) → **moins de dépendances**.
5. **Étendre** : si un composant SwiftUI/Compose manque, on peut écrire nos propres vues/modificateurs natifs et Expo UI gère props et événements.
6. Un seul composant **par besoin** : pas de bottom sheet Expo UI _et_ `@gorhom/bottom-sheet` en même temps.

## 3. Table « besoin → composant »

| Besoin                                                  | Choix                                                                                                  | Notes                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Interrupteurs (Power Features, réglages)                | `Switch` (universel)                                                                                   | Natif UISwitch / Material                                                                |
| Champs texte                                            | `TextInput` (universel, API compatible RN)                                                             | Champ natif SwiftUI/Compose                                                              |
| Sélection simple (priorité, label, vue)                 | `Picker` (menu ou roue)                                                                                | Remplace les pickers JS                                                                  |
| **Date / heure** (échéance, heure de timebox)           | `DateTimePicker` (drop-in de `@react-native-community/datetimepicker`)                                 | Pas besoin d'installer la lib communautaire                                              |
| **Sheet modal** (détail de tâche, sélecteurs)           | `BottomSheet` (drop-in compatible `@gorhom/bottom-sheet`)                                              | À tester avec notre scroll + clavier ; repli : `presentation: 'formSheet'` d'Expo Router |
| Écrans de réglages                                      | `FieldGroup`, `Collapsible`, `Row`, `Column`, `Text` (universels)                                      | Rendu « Réglages iOS » / Material                                                        |
| Formulaires et listes natives iOS                       | `Form`, `List` (`@expo/ui/swift-ui`)                                                                   | Écrans Réglages, Templates, Calendriers                                                  |
| Listes natives Android                                  | `LazyColumn` (`@expo/ui/jetpack-compose`)                                                              | Idem côté Material                                                                       |
| Interrupteur/Toggle SwiftUI                             | `Toggle` (`@expo/ui/swift-ui`)                                                                         | Si on veut le look 100 % SwiftUI                                                         |
| Recherche (Android)                                     | `DockedSearchBar` (Compose)                                                                            | iOS : barre de recherche du header (Expo Router / react-native-screens)                  |
| Effets iOS récents                                      | `glassEffect()` (SwiftUI)                                                                              | Pour les barres/boutons flottants ; **dégradation propre** sur anciennes versions d'iOS  |
| Couleurs dynamiques Android                             | `useMaterialColors` (Material 3)                                                                       | Option « couleurs du système »                                                           |
| Icônes Android                                          | `Icon` Compose + `@expo/material-symbols`                                                              | iOS : SF Symbols (`expo-symbols`)                                                        |
| État natif piloté par worklets                          | `useNativeState`                                                                                       | Pour les valeurs qui changent pendant un geste                                           |
| Menus contextuels, boutons de menu, action sheets, etc. | **Chercher dans le catalogue SwiftUI/Compose de ta version** ; sinon `zeego`/`@react-native-menu/menu` | Ne pas supposer qu'un composant existe : vérifier                                        |

> Si un composant n'apparaît pas dans le catalogue de ta SDK, **ne pas bricoler un faux natif en JS** : soit un module natif d'Expo (`expo-*`), soit une lib RN éprouvée, soit une vue native custom via l'extension d'Expo UI.

## 4. Autour d'Expo UI (inchangé)

| Besoin                               | Choix                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Navigation, tabs, headers            | **Expo Router** (React Navigation + `react-native-screens`) ; tabs natifs si disponibles dans ta version |
| Gestes + animation                   | `react-native-gesture-handler` + `react-native-reanimated`                                               |
| Swipe sur une carte                  | `ReanimatedSwipeable` (Gesture Handler)                                                                  |
| Clavier                              | `react-native-keyboard-controller`                                                                       |
| Haptique                             | `expo-haptics`                                                                                           |
| Notifications                        | `expo-notifications` ; timer Android en arrière-plan : `@notifee/react-native` (service de premier plan) |
| **Calendrier de l'appareil**         | `expo-calendar` (voir `../calendar/CALENDARS.md`)                                                        |
| Stockage sécurisé / cache            | `expo-secure-store` (session), MMKV (cache, préférences)                                                 |
| Sélecteurs de fichiers/photos        | `expo-document-picker`, `expo-image-picker`                                                              |
| Notes riches                         | À prototyper (`react-native-enriched`, `10tap-editor`) — zone la plus risquée                            |
| Widgets, Live Activities, raccourcis | V2, modules natifs / config plugins                                                                      |

Compatibilité : **New Architecture**, Expo dev build ; `npx expo install --check` après chaque ajout.

## 5. Où Expo UI ne suffit pas (zones 100 % custom, en React Native + Reanimated)

| Zone                     | Pourquoi                                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `TaskCard`               | Contenu propre au produit, mais il **s'appuie sur** des primitives natives (`Text`, cases à cocher natives) |
| `DayColumn` / `DayPager` | Colonnes-jours, zones de dépôt                                                                              |
| **Timebox**              | Grille horaire, déposer/redimensionner/aimanter                                                             |
| **Drag & drop**          | Cross-conteneurs (voir `../frontend/FRONTEND.md` §4)                                                        |
| `TimerBar`               | Barre persistante                                                                                           |

**Point d'attention majeur** : le drag & drop manipule des vues **React Native** (Reanimated). Une carte déplacée **ne doit pas contenir** de composants Expo UI à l'intérieur d'un `Host` pendant le drag si ça pose des problèmes de gestes ou de capture d'événements. Procédure : **prototyper** une `TaskCard` dont le contenu est en RN pur (Text/Pressable stylés par tokens), et réserver Expo UI aux **sheets, formulaires, réglages, pickers**. Tester sur appareil réel iOS **et** Android.

## 6. Thème et tokens avec Expo UI

- Les tokens restent la source de vérité (`packages/design-tokens`).
- Pour Expo UI : appliquer les couleurs/typos via les **props et modificateurs** de la plateforme (ex. couleur d'accentuation, tint, police) depuis un hook `useExpoUiTheme()` qui traduit nos tokens → modificateurs. **Un seul endroit** fait cette traduction.
- Pour React Native pur (cartes, timebox) : styles via Unistyles/StyleSheet + mêmes tokens.
- Respecter le mode clair/sombre système (réglage F-51) et Dynamic Type.
- Sur Android, option « couleurs dynamiques » (Material You) désactivable : par défaut, **notre accent** ; ne l'activer que si l'utilisateur le choisit.

## 7. Différences iOS / Android à respecter

| Sujet                 | iOS (SwiftUI)                                                 | Android (Compose)                                      |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------ |
| Look                  | Réglages « groupés », large titles, liquid glass (iOS récent) | Material 3, surfaces tonales                           |
| Sheets                | Detents moyen/grand                                           | Bottom sheet Material                                  |
| Dates                 | Compact/roue                                                  | Dialog calendrier                                      |
| Notifications         | Permission au 1er usage                                       | Permission runtime Android 13+, canaux                 |
| Timer en arrière-plan | Notification locale (+ Live Activity V2)                      | **Service de premier plan + notification persistante** |
| Calendrier            | EventKit (accès complet vs écriture seule)                    | Calendar Provider                                      |

## 8. Règles d'usage

1. Écrans de réglages/formulaires : **Expo UI d'abord** (gain énorme, rendu natif gratuit).
2. Avant d'ajouter une lib UI : vérifier que `@expo/ui` ne la remplace pas déjà (date picker, bottom sheet).
3. Toute permission est demandée **au moment de l'usage**, avec un écran d'explication avant la boîte système.
4. Tout composant natif ajouté passe par : compatible New Architecture ✔ · compatible SDK ✔ · maintenu ✔ · alternative documentée ✔.
5. Tester sur **appareil réel** iOS et Android (gestes, clavier, notifications, arrière-plan).
6. Garder les arbres Expo UI **petits et autonomes** ; ne pas imbriquer indéfiniment `Host` → RN → `Host`.
