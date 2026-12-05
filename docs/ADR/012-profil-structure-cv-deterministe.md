# ADR-012 — Profil structuré, CV construit sans LLM, traduction anglaise figée

**Statut** : accepté — 2026-12-05 (choix de Robin). Remplace, dans l'ADR-009, `profile/cv.md` (texte libre) ; le reste de l'ADR-009 tient toujours.

## Contexte

Le CV général était rédigé par un LLM à partir de `profile/cv.md`, et le CV ciblé aussi, pour chaque offre. Deux problèmes constatés :

- **Le CV changeait à chaque génération**, et un fait corrigé à un endroit du Profil pouvait être contredit par une consigne ailleurs : l'intitulé « Lead Développeur front-end Next.js », saisi sur l'expérience, était remplacé par « Développeur front-end senior Next.js » qu'imposait une consigne aux générateurs.
- **L'admin du Profil était confuse** : un document Markdown découpé en sections, avec un préambule, des fiches au contenu libre et un mode Markdown, sans dire ce qui finit sur le CV et ce qui ne sert qu'aux LLM.

## Décision

- Le Profil devient **`profile/profile.json`**, validé par `ProfileDataSchema` (`core/domain/profile-data.ts`) : titre et accroche du CV, groupes de compétences du CV, expériences (intitulé, dates, ligne de contexte, réalisations, stack, notes), projets, tableau des compétences avec Niveaux de preuve, formation, centres d'intérêt, et les textes réservés aux LLM (conditions recherchées, synthèse, parcours, qualités, consignes). Chaque réalisation, techno, projet, formation et centre d'intérêt porte un booléen `onCv`.
- **Le CV se construit sans LLM** (`buildCv`) : le texte du Profil est imprimé tel quel, seuls les éléments `onCv` y figurent. Même Profil, même CV. Il est construit à l'affichage : plus de génération, plus de table `general_cvs`, jamais périmé.
- **Le CV anglais passe par des traductions figées** (`profile/cv-translations.en.json`, texte français → texte anglais). Le bouton « Traduire » demande au LLM les seuls textes sans traduction (prompt `cv-translation.v1.md`) ; les traductions se corrigent à la main dans l'admin. Un texte du Profil modifié perd sa traduction et s'affiche en français jusqu'à la suivante.
- **Plus de CV ciblé** : le même CV sert pour toutes les offres. La lettre de motivation reste rédigée par le LLM. Colonne `applications.tailored_cv` supprimée.
- Le texte lu par les LLM (scoring, lettres, messages) est **composé** à partir de l'Identité et de `profile.json` (`composeProfileText`) : il contient tout, y compris ce qui n'est pas sur le CV.
- L'admin du Profil a des onglets (CV, Expériences, Projets, Formation, Compétences, Pour l'IA), une pastille « CV » ou « IA » sur chaque champ, et l'aperçu du CV à côté, mis à jour à chaque frappe.

## Conséquences

- Le format du texte lu par les LLM change : l'empreinte du Profil aussi, et les offres ouvertes repartent une fois au scoring.
- Plus de reformulation automatique du CV pour une offre : pour mettre en avant autre chose, on modifie le Profil (cocher, décocher, réordonner).
- Les textes du CV doivent être écrits pour le CV (une phrase par réalisation) ; les détails vont dans les notes, lues par les LLM seulement.
- Les prompts `general-cv.*` et `tailored-cv.*` sont retirés avec leur code.

## Signal de révision

Des candidatures qui demandent régulièrement un CV adapté à l'offre, que cocher et réordonner ne suffit pas à produire → réintroduire un CV ciblé qui **choisit** parmi les éléments du Profil (par identifiant) sans les réécrire.
