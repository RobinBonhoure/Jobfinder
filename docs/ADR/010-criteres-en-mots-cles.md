# ADR-010 — Critères de filtrage écrits en Mots-clés, regex en dernier recours

**Statut** : accepté — 2026-11-20 (choix de Robin).

## Contexte

Les Critères de filtrage (`profile/criteria.json`) sont des listes d'expressions régulières appliquées au texte plié des offres (minuscules, sans accents, ponctuation → espace sauf `+ # .`). Les modifier depuis l'app (ADR-009) reste pénible : il faut lire et écrire `\bnext\.?js\b|\bnextjs\b`, et trois exclusions conditionnelles (« PHP, sauf si le titre parle aussi de React ») sont des regex à lookahead illisibles. Robin ne veut plus voir de regex dans l'usage courant.

Deux contraintes : le pré-score compte les correspondances **par élément** (+8 par stack requise, 4 au plus), donc les synonymes regroupés aujourd'hui dans une alternance (`vue|nuxt`) doivent continuer à compter une fois ; et le fichier doit rester lisible dans un diff git et éditable dans VS Code.

## Options

1. **Garder les regex et les « traduire » à l'affichage** : on reconnaît les formes simples (`\bfoo\b`) pour les montrer comme des mots. Fragile, et rien n'empêche d'écrire une regex à la main.
2. **Mots-clés stockés comme chaînes, regex en exception** : le fichier contient ce que Robin lit, le filtre compile lui-même.
3. **Objets structurés partout** (`{ keywords: [...], prefix: true, ... }`) : explicite, mais verbeux dans le fichier et dans les diffs.

## Décision

**Option 2.** Un élément d'une liste est :

- une **chaîne de Mots-clés équivalents** séparés par des virgules : `"react, react.js"`, `"vue, vue.js, nuxt*"`. Chaque Mot-clé est plié comme le texte de l'offre et correspond au mot entier ; un point ou une espace internes sont optionnels (`next.js` trouve aussi `nextjs` et `next js`, `full stack` trouve `fullstack`) ; un `*` final en fait un préfixe (`développeu*`). L'élément est trouvé si l'un de ses Mots-clés l'est, et compte une fois ;
- ou un **Motif avancé** : une chaîne entre barres obliques, `"/^31\\b/"`, compilée telle quelle (insensible à la casse, comme avant) ;
- ou, dans les listes d'exclusion seulement, une **exclusion avec Exception** : `{ "match": "php, symfony", "unless": "react, front*" }`. `match` et `unless` suivent la règle ci-dessus ; l'élément est trouvé si `match` l'est et `unless` ne l'est pas, sur le même texte.

La compilation vit dans `core/domain` (fonction pure) : le filtre et le testeur de l'UI l'utilisent tous les deux. Les noms d'entreprise exclus ne changent pas (ce ne sont pas des motifs).

## Conséquences

- `criteria.json` est migré une fois, à la main : les motifs simples deviennent des Mots-clés, les lookaheads deviennent des Exceptions, le reste devient des Motifs avancés. Avant d'écrire, l'ancien et le nouveau filtre sont comparés sur toutes les offres en base ; Robin valide les éventuelles différences.
- Les codes de rejet (`stack_exclusion:…`, `seniority:…`) et `matched_stack` contiennent désormais le texte de l'élément au lieu de la source de la regex.
- Un Mot-clé ne sait pas exprimer « début de texte » ni un nombre de chiffres : c'est le rôle des Motifs avancés, qui restent visibles comme tels dans l'UI.

## Signal de révision

Plus d'un élément sur cinq écrit en Motif avancé → la syntaxe des Mots-clés ne couvre pas le besoin et doit s'étendre.
