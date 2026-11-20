# ADR-011 — Base UI pour les composants interactifs de l'admin

**Statut** : accepté — 2026-11-20 (choix de Robin).

## Contexte

Robin veut une admin (édition du Profil et des Critères de filtrage) agréable à utiliser, sur le modèle des réglages de Linear. Elle demande des composants difficiles à bien faire à la main, surtout pour le clavier et l'accessibilité : une **combobox** (domaine d'une compétence, choisi parmi les existants ou nouveau), des **toasts** avec action (« 5 offres écartées · Annuler »), des **onglets**, des **fenêtres modales** et des **tooltips**. Jusqu'ici l'UI est entièrement faite main avec Tailwind (règle 3 : pas de dépendance sans besoin constaté).

## Options

1. **Tout faire main** : aucun paquet, mais une combobox et des toasts accessibles représentent plusieurs centaines de lignes à maintenir, pour un résultat moins bon.
2. **Radix** (`radix-ui` 1.8.1) : primitives headless éprouvées, mais **pas de combobox** ; il faudrait l'écrire ou ajouter un second paquet.
3. **Base UI** (`@base-ui/react` 1.9.0, des auteurs de Radix et de MUI) : primitives headless, sans style, avec combobox, toast, tabs, dialog et tooltip.
4. **Bibliothèque stylée** (shadcn/ui, Mantine) : imposerait son style à côté de nos jetons, ou une génération de code à maintenir.

## Décision

**Option 3** : `@base-ui/react`, dans `apps/web` seulement, stylée avec les jetons Tailwind existants. On ne l'utilise que pour les composants qui en ont besoin (combobox, toast, tabs, dialog, tooltip) ; les champs simples restent des éléments HTML natifs. Ses dépendances de pair `date-fns` sont optionnelles et ne sont pas installées.

## Conséquences

- Les composants Base UI sont des Client Components : ils restent dans des fichiers `"use client"` de `apps/web/src/components`.
- Pas de glisser-déposer : réordonner se fait par boutons et raccourcis (Alt+↑/↓), ce qui évite une seconde dépendance.

## Signal de révision

Base UI abandonné ou incompatible avec une version majeure de React → revenir à Radix pour ce qu'il couvre et écrire la combobox à la main.
