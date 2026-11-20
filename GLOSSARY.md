# JobHunt

Outil personnel de recherche d'un CDI de développeur front-end ou fullstack TypeScript : il collecte des offres, les trie et prépare les candidatures de Robin.

## Candidat

**Profil** :
Le parcours complet et vérifié de Robin (expériences, projets, compétences, histoires, consignes). C'est la seule source de vérité pour tout document de candidature.
_Avoid_: CV maître, CV complet

**Identité** :
Le nom, la ville, les coordonnées et les langues de Robin. Elle fait partie du Profil, mais se modifie à part, parce que les en-têtes de CV et les signatures la reprennent telle quelle.
_Avoid_: coordonnées, infos perso

**Niveau de preuve** :
Le degré de pratique réel d'une compétence dans le Profil : production, projet perso, formation ou notions. Une compétence peut en cumuler plusieurs (« production, perso ») et porter une précision libre (« quelques tests de composants », « ne plus mettre en avant »). Un stage ou un outil seulement essayé relève de « notions », la précision disant lequel. Il borne ce qu'un document de candidature peut revendiquer.
_Avoid_: niveau, maîtrise

**CV ciblé** :
Un CV court rédigé pour une offre précise à partir du Profil. C'est un document produit, jamais une source.
_Avoid_: CV adapté, CV personnalisé

**CV général** :
Un CV d'une page rédigé à partir du Profil, sans offre précise, en français ou en anglais. Comme le CV ciblé, c'est un document produit, jamais une source : il se régénère quand le Profil change.
_Avoid_: CV standard, CV de base, CV générique

**Lettre de motivation** :
Une lettre rédigée pour une offre précise à partir du Profil et du texte de l'offre.
_Avoid_: cover letter, LM

## Filtrage

**Critères de filtrage** :
Les règles (motifs de titre, stack, exclusions, localisations, type de remote) que le filtre déterministe applique à chaque offre avant tout scoring. Elles disent ce que Robin cherche, pas qui il est : elles ne font pas partie du Profil.
_Avoid_: critères de recherche, préférences

**Mot-clé** :
Un élément des Critères de filtrage écrit comme on le lit (« react », « next.js », « développeu* »). Il correspond au mot entier, sans tenir compte des accents, des majuscules ni de la ponctuation qui l'entoure. C'est la forme normale d'un critère. Plusieurs mots-clés équivalents (« vue, nuxt* ») peuvent former un seul élément : il est trouvé si l'un d'eux l'est, et ne compte qu'une fois.
_Avoid_: tag, terme

**Exception** :
Ce qui empêche une exclusion de s'appliquer : « écarter les titres qui parlent de PHP, sauf s'ils parlent aussi de React ». Seules les exclusions en portent.
_Avoid_: whitelist, dérogation

**Motif avancé** :
Un élément des Critères de filtrage écrit comme une expression régulière, pour les cas qu'un Mot-clé ne sait pas dire (début de texte, code postal). C'est l'exception.
_Avoid_: regex (dans l'UI), pattern
