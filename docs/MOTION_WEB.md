# MOTION — Web (Next.js + shadcn/ui)

> Animations de l'app web. Mêmes principes, mêmes durées et mêmes ressorts que le mobile (`../mobile/MOTION.md`) : les **tokens sont partagés** (`packages/design-tokens/src/motion.ts`). Complète `FRONTEND.md` (§4 drag & drop, §4 bis shadcn/ui).
> ⚠️ Vérifie les imports et options sur les versions installées (`motion`, `tailwindcss`, `tw-animate-css`, `@dnd-kit/*`).

## 1. Principes

1. **L'animation explique** (qu'est-ce qui vient de changer ?), elle ne décore pas.
2. **Rapide** : 120–320 ms ; le web est utilisé à la souris/clavier, donc plus nerveux que le mobile.
3. **Interruptible** : ressorts pour tout ce qui peut être repris en cours.
4. **Le CSS d'abord, JavaScript ensuite.** Une transition CSS suffit pour 80 % des cas ; Motion seulement pour layout, présence (sortie d'un élément) et ressorts.
5. **Compositeur uniquement** : animer `transform` et `opacity`, pas `width/height/top/left` (sauf cas contrôlés).
6. **Respect de `prefers-reduced-motion`**, de façon globale.
7. **Pas d'animation qui retarde une action** : un clavier rapide ne doit jamais attendre une animation.

## 2. Stack

| Besoin                                                                                    | Outil                                                                                                             | Quand                                                                       |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Hover, focus, états simples                                                               | **Tailwind** (`transition`, `duration-*`, `ease-*`)                                                               | Boutons, cartes, liens, puces                                               |
| Ouverture/fermeture des composants shadcn/ui (Dialog, Sheet, Popover, Dropdown, Tooltip…) | **`tw-animate-css`** (déjà utilisé par le template shadcn/ui + Tailwind v4) via les attributs `data-[state=open]` | Déjà fourni — ne pas le réinventer                                          |
| Présence (élément qui entre/sort du DOM), layout, ressorts, gestes simples                | **Motion** (paquet `motion`, import `motion/react`)                                                               | Cartes de tâche, rituels, onglets, focus mode                               |
| Drag & drop                                                                               | **@dnd-kit** (ses propres transforms)                                                                             | Voir §6 : ne pas mélanger avec le `layout` de Motion                        |
| Graphiques                                                                                | **Recharts** (animation d'entrée intégrée)                                                                        | Analytics                                                                   |
| Toasts                                                                                    | **Sonner** (animations intégrées)                                                                                 | Retour utilisateur                                                          |
| Transitions de page                                                                       | Optionnel : **View Transitions API**                                                                              | Seulement si le besoin apparaît ; vérifier le support Next.js de ta version |
| Illustrations animées                                                                     | Optionnel : Lottie                                                                                                | Non au MVP                                                                  |

Installation :

```bash
pnpm add motion
```

Toujours dans des **composants client** (`"use client"`) ; garder les Server Components sans Motion.

**Réduire le poids** : utiliser `LazyMotion` + `m` au lieu de `motion` :

```tsx
// app/providers.tsx
"use client";
import { LazyMotion, domAnimation, MotionConfig } from "motion/react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
// puis dans les composants : import * as m from "motion/react-m";  <m.div … />
```

> `domAnimation` couvre animations, variants, exit et gestes simples ; `domMax` ajoute le **layout** et le drag Motion. Si tu utilises `layout`/`layoutId`, charge `domMax` (ou une fonctionnalité dédiée) — vérifie dans la doc de Motion.

## 3. Tokens (CSS + TypeScript)

Mêmes valeurs que le mobile. En CSS (`globals.css`) :

```css
:root {
  --motion-instant: 80ms;
  --motion-fast: 120ms;
  --motion-base: 220ms;
  --motion-slow: 320ms;
  --motion-ritual: 450ms;

  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Dans Tailwind v4 (thème) : exposer `--ease-*` et durées comme tokens (`@theme`) pour écrire `duration-base ease-enter`.

En TypeScript (importé depuis `packages/design-tokens`) : `duration`, `easing`, `spring` (`snappy`, `soft`, `gentle`), `distance`, `scale`, `dim`. Conversions pour Motion :

```ts
import { duration, easing, spring } from "@planner/design-tokens";

export const t = {
  fast: { duration: duration.fast / 1000, ease: easing.standard },
  base: { duration: duration.base / 1000, ease: easing.enter },
  exit: { duration: duration.fast / 1000, ease: easing.exit },
  snappy: { type: "spring", ...spring.snappy },
  soft: { type: "spring", ...spring.soft },
} as const;
```

(Motion attend des secondes pour `duration` ; les ressorts ont les mêmes paramètres `stiffness/damping/mass`. La sensation peut différer légèrement du mobile : ajuste à l'œil.)

## 4. Catalogue des animations

### 4.1 Tâches

| Interaction               | Animation                                                                                                                                          | Outil                               | Durée / ressort                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------- |
| **Cocher**                | Case : remplissage + trait du ✓ qui se dessine → titre barré (ligne qui s'étend) → carte à `dim.completed` → (si « terminées en bas ») déplacement | CSS + Motion `layout`               | `fast` + `base` ; `spring.soft` |
| Décocher                  | Inverse                                                                                                                                            | CSS                                 | `fast`                          |
| **Ajouter**               | Entrée : fondu + glissement vertical `distance.shift` ; voisines se décalent                                                                       | Motion `AnimatePresence` + `layout` | `base` ; `spring.soft`          |
| **Supprimer**             | Sortie : fondu + repli de hauteur ; toast « Annuler »                                                                                              | `AnimatePresence`                   | `base`, `ease-exit`             |
| Hover carte               | Fond `bg.sunken`, légère élévation (**uniquement** `@media (hover: hover)`)                                                                        | Tailwind                            | `fast`                          |
| Appui                     | `scale(0.98)`                                                                                                                                      | Tailwind `active:`                  | `instant`                       |
| Ouvrir la modale de tâche | Fondu + léger zoom du `Dialog` ; fond assombri                                                                                                     | `tw-animate-css` (shadcn)           | `base`                          |
| Menu contextuel / popover | Fondu + `scale(0.96→1)` depuis le point d'ancrage                                                                                                  | shadcn                              | `fast`                          |
| Sous-tâche cochée         | Même séquence, plus discrète                                                                                                                       | CSS                                 | `fast`                          |
| Compteur `x/y`            | Fondu croisé du chiffre                                                                                                                            | `AnimatePresence mode="popLayout"`  | `fast`                          |

### 4.2 Drag & drop (voir §6)

| Moment                                      | Animation                                                                                                                                                        |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Début du drag                               | La carte dans le **`DragOverlay`** : `scale.lift`, ombre, `dim.dragging` ; curseur `grabbing`                                                                    |
| Ancienne place                              | Fantôme à `dim.placeholder`                                                                                                                                      |
| Pendant                                     | L'overlay colle au curseur **sans ressort** ; les autres cartes se décalent via les transitions de dnd-kit (`transition: { duration: 200, easing: 'ease-out' }`) |
| Survol zone                                 | Fond `accent/10` + **ligne d'insertion** `accent` 2 px                                                                                                           |
| **Drop**                                    | Animation de dépôt de `DragOverlay` (`dropAnimation`) vers la position finale ; durée `base`                                                                     |
| Refus / erreur                              | Retour à l'origine + petite secousse horizontale (±4 px, 2 oscillations) + toast d'erreur                                                                        |
| Annuler                                     | La carte revient (`spring.soft`)                                                                                                                                 |
| Auto-scroll horizontal (changement de jour) | Défilement progressif près du bord ; pas d'effet décoratif                                                                                                       |

### 4.3 Timebox

| Interaction                   | Animation                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------- |
| Dépôt sur la grille           | Le bloc **s'aimante** au pas (`snap_minutes`) avec `spring.snappy`                          |
| Bloc fantôme                  | Hauteur ∝ durée, bord pointillé `accent` pendant le survol                                  |
| Redimensionnement             | Suit le pointeur ; aimantation au pas ; pas d'animation sur la hauteur **pendant** le geste |
| Ligne « maintenant »          | Avance par translation toutes les minutes (`transition: transform 1s linear`)               |
| Retour Kanban                 | Le bloc se replie en carte                                                                  |
| Survol d'un événement externe | Légère atténuation (`dim.completed`)                                                        |

### 4.4 Navigation et vues

| Interaction                             | Animation                                                                                                                               | Outil                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Onglets (Réglages, Analytics)           | Indicateur souligné qui **glisse** d'un onglet à l'autre                                                                                | Motion `layoutId`              |
| Sidebar (réduire/étendre)               | Largeur animée par transition CSS **sauf pendant** le redimensionnement manuel (désactiver la transition pendant le drag du séparateur) | CSS                            |
| Bascule Focus mode                      | Les autres colonnes se replient (`layout`), la colonne du jour s'élargit                                                                | Motion `layout`                |
| Bascule vue Kanban ↔ Calendar (semaine) | Fondu croisé court                                                                                                                      | `AnimatePresence mode="wait"`  |
| Étapes Planning / Shutdown              | Glissement horizontal + fondu entre étapes ; progression qui se remplit                                                                 | `AnimatePresence mode="wait"`  |
| Fin de Shutdown                         | Coche qui se dessine (SVG `pathLength`) — sobre, **sans confettis**                                                                     | Motion                         |
| Palette `Ctrl/Cmd+K`                    | Fondu + `scale(0.98→1)`                                                                                                                 | shadcn `Command` dans `Dialog` |
| Rollover à l'ouverture                  | Cartes déplacées glissent depuis la colonne précédente, **une seule fois**                                                              | `layout`                       |

### 4.5 Données et chargement

| Élément                         | Animation                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Jauge de capacité d'une colonne | `transform: scaleX()` + transition de couleur `accent → warning → danger` (`base`)                                            |
| Graphiques (Recharts)           | Animation d'entrée au premier affichage uniquement ; **désactivée** en `prefers-reduced-motion` (`isAnimationActive={false}`) |
| Squelettes                      | `animate-pulse` de Tailwind ; coupé en `reduced-motion`                                                                       |
| Toasts                          | Sonner (entrée/sortie intégrées)                                                                                              |
| Timer actif                     | Compte à rebours sans animation par chiffre ; fin de Pomodoro = pulsation douce ×2                                            |
| Écran vide                      | Fondu `slow`                                                                                                                  |

### 4.6 Ce qu'on n'anime **pas**

- Le texte pendant la saisie ou la lecture.
- Les changements de thème (bascule immédiate ; si fondu, global et ≤ 150 ms).
- Les éléments des listes **virtualisées** (pas d'`AnimatePresence`/`layout` dessus).
- Le redimensionnement manuel de la sidebar ou de la timebox pendant le geste.
- Plus de ~10 éléments en parallèle hors drag.

## 5. Recettes de code

### 5.1 Hover / focus / press (CSS pur)

```tsx
<button
  className="rounded-lg px-3 py-2 transition-[background-color,transform] duration-[var(--motion-fast)]
             ease-[var(--ease-standard)] hover:bg-muted active:scale-[0.98]
             focus-visible:outline-2 focus-visible:outline-offset-2"
/>
```

(les `hover:` ne s'appliquent que si le périphérique le supporte : garder la variante `@media (hover: hover)` activée dans Tailwind.)

### 5.2 Ajout / suppression d'une carte (présence + layout)

```tsx
"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { t, distance } from "@/lib/motion";

<AnimatePresence initial={false}>
  {tasks.map((task) => (
    <m.li
      key={task.id}
      layout="position" // décale les voisines
      initial={{ opacity: 0, y: distance.shift }}
      animate={{ opacity: 1, y: 0, transition: t.base }}
      exit={{ opacity: 0, height: 0, transition: t.exit }}
      transition={t.soft}
    >
      <TaskCard task={task} />
    </m.li>
  ))}
</AnimatePresence>;
```

`initial={false}` : pas d'animation d'entrée au premier rendu de la liste (évite le « feu d'artifice » au chargement).

### 5.3 Cocher une tâche

```tsx
<m.span
  className="absolute inset-x-0 top-1/2 h-px origin-left bg-current"
  initial={false}
  animate={{ scaleX: completed ? 1 : 0 }} // trait du « barré »
  transition={t.base}
/>
// + carte : animate={{ opacity: completed ? dim.completed : 1 }} transition={t.fast}
// Le ✓ de la case : SVG path, pathLength 0 → 1 (t.fast)
```

### 5.4 Indicateur d'onglet qui glisse

```tsx
{
  tabs.map((tab) => (
    <button
      key={tab.id}
      onClick={() => setActive(tab.id)}
      className="relative px-3 py-2"
    >
      {tab.label}
      {active === tab.id && (
        <m.span
          layoutId="tab-underline"
          className="absolute inset-x-0 -bottom-px h-0.5 bg-primary"
          transition={t.snappy}
        />
      )}
    </button>
  ));
}
```

### 5.5 Étapes d'un rituel

```tsx
<AnimatePresence mode="wait" initial={false}>
  <m.section
    key={step}
    initial={{ opacity: 0, x: distance.slide }}
    animate={{ opacity: 1, x: 0, transition: t.base }}
    exit={{ opacity: 0, x: -distance.slide, transition: t.exit }}
  />
</AnimatePresence>
```

### 5.6 Jauge de capacité

```tsx
<div className="h-1 w-full overflow-hidden rounded bg-muted">
  <div
    className="h-full origin-left transition-[transform,background-color] duration-[var(--motion-base)] ease-[var(--ease-standard)]"
    style={{
      transform: `scaleX(${Math.min(ratio, 1)})`,
      backgroundColor: over ? "var(--danger)" : "var(--accent)",
    }}
  />
</div>
```

### 5.7 Réduire les animations

- **Global** : `MotionConfig reducedMotion="user"` (Motion désactive les animations de mouvement/transform, garde opacité) + le bloc CSS `@media (prefers-reduced-motion: reduce)` du §3.
- **Cas par cas** : `const reduce = useReducedMotion()` pour supprimer secousses, translations et boucles.
- Version réduite = **fondu seul, très court** ; pas de rebond, pas de zoom, squelettes fixes, graphiques sans animation.

## 6. Drag & drop : règles d'or avec @dnd-kit

1. **Une seule librairie pilote les transforms d'un élément.** Les cartes triables sont animées par **dnd-kit** : ne **pas** leur mettre `layout`/`layoutId` de Motion (conflits de `transform`, sauts visuels).
2. Animer le **contenu** de la carte (barré, opacité, puces) avec Motion/CSS, jamais le conteneur déplacé par dnd-kit.
3. Utiliser **`DragOverlay`** pour la carte en cours de drag ; le style « levé » (échelle, ombre) s'applique à l'overlay.
4. `dropAnimation` de `DragOverlay` : durée `base`, easing `ease-enter` ; la désactiver en `reduced-motion`.
5. Pendant un drag : **couper** les `layout` Motion alentour (état global `isDragging`) et les `hover:` des autres cartes.
6. Colonnes **virtualisées** : pas d'animation d'entrée/sortie ; seulement la ligne d'insertion.
7. Au succès/échec de la mutation (optimiste → retour arrière), la carte se place/revient avec `spring.soft` **après** la fin de l'animation de dépôt, pas pendant.
8. Accessibilité : le `KeyboardSensor` déclenche les mêmes animations ; annonces `aria-live` (« Tâche déplacée vers jeudi 26, position 2 »).

## 7. Performance

1. **`transform` et `opacity` uniquement** pour les animations répétées ; `height: auto` (Motion sait l'animer) seulement pour des repli ponctuels (suppression d'une carte, accordéon), jamais pendant un scroll ou un drag.
2. `will-change` **ponctuel** (au début d'une animation, retiré après), jamais en permanence sur des centaines de cartes.
3. `LazyMotion` + `m` ; chargement différé des fonctionnalités lourdes (`domMax`) seulement là où le layout est nécessaire.
4. Pas de `layout` sur de longues listes ; limiter l'animation d'entrée aux éléments **visibles**.
5. Éviter les animations qui déclenchent du re-render React à chaque image : préférer `useMotionValue`/CSS aux `setState` dans une boucle.
6. Mesurer : Chrome DevTools (onglet _Performance_), « Rendering → Frame rendering stats », **INP** (< 200 ms) ; tester CPU ralenti ×4.
7. Les ombres animées coûtent cher : animer l'**opacité** d'une couche d'ombre déjà dessinée plutôt que `box-shadow`.

## 8. Accessibilité

- `prefers-reduced-motion` respecté (global + cas par cas).
- Aucune information portée uniquement par le mouvement : la complétion = case cochée + barré + `aria-label`/annonce.
- Pas de clignotement > 3 fois/s.
- Focus visible **pas** animé en mouvement (un contour net, pas un glissement qui retarde la lisibilité).
- Les animations ne bloquent jamais le clavier : les actions s'exécutent immédiatement, l'animation suit.

## 9. Organisation du code

```
apps/web/src/lib/motion.ts          # conversions tokens → Motion (t.fast, t.snappy…)
apps/web/src/components/motion/     # MotionProvider, FadeIn, Presence, AnimatedNumber (si besoin)
packages/design-tokens/src/motion.ts# durées, easings, ressorts (partagé avec le mobile)
```

Règles : un composant n'écrit **jamais** de durée/ressort en dur ; il importe `t`/tokens.

## 10. Checklist de revue d'une animation

- [ ] Elle répond à une question utilisateur
- [ ] Durées/ressorts depuis les **tokens**
- [ ] CSS si possible ; Motion seulement pour présence/layout/ressort
- [ ] Anime `transform`/`opacity`
- [ ] Pas de `layout` Motion sur un élément piloté par dnd-kit
- [ ] Version `prefers-reduced-motion` testée
- [ ] N'attend jamais pour exécuter l'action (clavier)
- [ ] Testée CPU ralenti ×4 et sur un grand nombre de cartes
