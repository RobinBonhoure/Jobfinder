# ADR-009 — Profil, Identité et Critères de filtrage : des fichiers que l'app modifie

**Statut** : accepté — 2026-11-20 (choix de Robin). `profile/cv.md` remplacé par `profile/profile.json` : voir ADR-012.

## Contexte

Robin veut modifier ses données depuis l'application (pages « Profil » et « Critères ») au lieu d'éditer `profile/` à la main, puis régénérer ses CV généraux. Jusqu'ici, le Profil (`profile/cv.md`) et les Critères de filtrage (`profile/criteria.json`) étaient des fichiers versionnés, relus à chaud. L'Identité existait en double : la section `## Identité` de `cv.md`, lue par les LLM, et la constante `CANDIDATE` codée en dur, reprise par les en-têtes de CV et les signatures.

## Options

1. **Tout passer en base** (tables Profil, Identité, Critères) : l'app y écrit naturellement, mais il faut construire l'historique à la main, on perd le versionnement git, les diffs et l'édition dans VS Code, et il faut réécrire tout ce qui lit `profile/`.
2. **Garder des fichiers dans `profile/` et les faire écrire par l'app** : git reste l'historique (diff, retour arrière), VS Code reste utilisable, la relecture à chaud et l'empreinte du Profil (clé de cache du scoring) marchent telles quelles.

## Décision

**Option 2.**

- Les fichiers sont `profile/cv.md` (texte libre en Markdown, édité dans une zone de texte), `profile/identity.json` (nouveau, formulaire) et `profile/criteria.json` (un champ par liste, une regex par ligne). La lecture et l'écriture passent par `core` (`profile.ts`).
- **L'Identité n'existe plus qu'une fois**, dans `identity.json` : `CANDIDATE` la lit, et le texte du Profil transmis aux LLM commence par une section Identité générée à partir d'elle (elle est retirée de `cv.md`). Les prompts n'en sont pas modifiés.
- **Protection contre l'écrasement** : le formulaire envoie l'empreinte du fichier tel qu'il a été chargé. L'enregistrement est refusé si le fichier a changé entre-temps (par exemple dans VS Code).
- Les Critères sont validés avant l'écriture (zod, et chaque motif compilé en regex) : un motif invalide bloquerait toute l'ingestion.
- **L'app ne lance jamais git.** Robin commite `profile/` lui-même.
- Les documents produits (CV généraux) vont en base (`general_cvs`), pas dans `profile/` : ce dossier ne contient que des sources.

## Conséquences

- Enregistrer le Profil ou l'Identité change l'empreinte du Profil, ce qui renvoie toutes les offres ouvertes au scoring. Le bouton d'enregistrement l'annonce, avec le nombre d'offres concernées.
- Enregistrer les Critères relance le filtre (`refilterOpenJobs`) sur les offres ouvertes.
- L'app doit pouvoir écrire dans le dépôt : c'est acceptable parce que tout est local et mono-utilisateur (ADR-005).

## Signal de révision

Un hébergement distant ou un second poste (le système de fichiers du dépôt ne serait plus celui de l'app) → passage en base.
