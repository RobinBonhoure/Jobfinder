> Source de vérité unique pour le scoring, les lettres de motivation et les CV ciblés.
> Tout ce qui n'est pas écrit ici n'existe pas pour les générateurs. Chaque compétence porte un **niveau de preuve** :
> **production** (utilisé en entreprise sur un produit livré) · **perso** (projets personnels) · **formation** (exercices de formation uniquement) · **notions**.

## Conditions recherchées

- **CDI**, **full remote** depuis la France, ou hybride à Toulouse et alentours.
- Développeur **front-end React / Next.js** (cœur de l'expérience) ou **fullstack TypeScript** (Next.js + Node/NestJS) selon l'offre.
- Disponible **immédiatement**, sans préavis.
- Salaire : **40 k€ brut annuel minimum, 45 k€ visés**, négociable au-delà.
- Ouvert à d'autres frameworks front JS (Vue, Nuxt, Angular, Svelte), **sans expérience pratique à ce jour**.

## Synthèse

- Développeur front-end **senior** : 5 ans d'expérience front-end, 2 ans en agence de communication, puis près de 3 ans en React / Next.js sur des produits en production (startup, ~1 M d'inscrits).
- Seul développeur front sur la construction d'un second produit, **Super Sitters**, marketplace de petsitting (30 000+ inscrits, 10 000 réservations), avec le produit, le CTO et le développeur back : réflexion produit, messagerie temps réel, paiement Stripe Connect, réservation avec panier, recherche, calendrier sur mesure.
- Applications mobiles iOS et Android des deux produits : adaptation des applications web pour qu'elles fonctionnent avec Expo et React Native.
- IA en production : modération automatique des descriptions et des photos publiées à l'inscription (API OpenAI), branchée dans le back Next.js.
- **Développement agentique** avec Claude Code dans un cadre rodé (skills de Matt Pocock) : cadrage du besoin avant le code, TDD red-green-refactor, relecture systématique de chaque modification de code générée, context engineering (CLAUDE.md, glossaire, ADR). Appliqué en production chez Emprunte mon toutou depuis 2026.
- Habitué à travailler avec le back, le design, le produit et le CTO dans une petite équipe en remote.
- Côté serveur : routes API Next.js en production ; NestJS, Prisma, Drizzle et PostgreSQL sur des projets personnels fullstack.
- Fibre créative : WebGL / Three.js en production, shaders, animations soignées.
- Profil scientifique reconverti (DUT, Licence et Master 1 en mécanique) : goût de la modélisation, rigueur.

## Expérience

### Emprunte mon toutou — Développeur front-end senior Next.js · janv. 2024 – aujourd'hui
*CDI de janvier 2024 à janvier 2026, puis mission freelance (depuis janvier 2026, en cours) pour accompagner l'entreprise dans une phase de redressement financier.*
Startup de 10 personnes (CTO, back, design, produit, marketing, service client), travail principalement en remote. Méthode agile, tickets Jira.

Deux produits :
- **Emprunte mon toutou** : plateforme communautaire de mise en relation entre propriétaires de chiens et passionnés, **~1 M d'inscrits**.
- **Super Sitters** (https://app.supersitters.app/) : marketplace de petsitting, **en production**, **30 000+ inscrits**, **10 000 réservations**.

Les deux produits existent en application web et en applications mobiles iOS et Android.

Réalisations :
- Maintenance et évolution de l'application communautaire Emprunte mon toutou : nouvelles fonctionnalités, correctifs en production.
- **Applications mobiles iOS et Android** des deux produits : adaptation des applications web pour qu'elles fonctionnent avec **Expo** et **React Native**.
- **Construction de Super Sitters**, en tant que **seul développeur front**, deuxième produit construit sur la même base :
  - participation à la réflexion produit ;
  - refonte du front pour accueillir cette nouvelle variante de l'application ;
  - **messagerie temps réel** avec Mercure ;
  - **paiement Stripe Connect** côté front avec Stripe Elements (l'onboarding des petsitters est géré par le back) ;
  - **formulaires de réservation complexes** avec panier local côté front et **recherche de petsitters** ;
  - **calendrier sur mesure**, dont le fonctionnement et le modèle de données ont été décidés avec le back et le produit.
- **Modération automatique par IA** des descriptions et des photos publiées à l'inscription, branchée dans le back Next.js (API OpenAI, modèle GPT-5.6 Luna).
- **Optimisation des performances** de la messagerie et de la recherche : cache TanStack Query, debounce, temps réel Mercure, lazy loading, pagination.
- Choix de modèles de données discutés et arbitrés avec le développeur back.
- Rendu côté serveur selon les pages : SSR (getServerSideProps), SSG (getStaticProps) et ISR (revalidate).
- Accessibilité, optimisation des images et bonnes pratiques de performance front, SEO, internationalisation (next-i18next), responsive.
- **Développement agentique avec Claude Code** (depuis 2026, mission freelance), dans un cadre rodé basé sur les skills de Matt Pocock :
  - cadrage du besoin avec l'agent et découpage en tâches avant d'écrire du code ;
  - TDD red-green-refactor : test qui échoue d'abord, puis implémentation ;
  - relecture systématique de chaque modification de code générée avant la pull request ;
  - context engineering : CLAUDE.md, glossaire du domaine et ADR qui cadrent l'agent sur le projet.
- Tests de composants avec Vitest ; CI/CD GitHub Actions ; hébergement Vercel.

Stack : Next.js (Pages Router), React, TypeScript, Expo, React Native, TanStack Query, Zustand, Context React, Tailwind CSS, MUI, next-i18next, Stripe Connect / Stripe Elements, Mercure, API REST Symfony (consommée côté front, authentification par bearer token ; le back Symfony n'est pas touché), API OpenAI, Vitest, GitHub Actions, Vercel, Jira, Claude Code.

### Melting.k — Développeur front-end · août 2021 – août 2023
Agence de communication d'une vingtaine de personnes à Toulouse, organisée autour de chefs de projet.

- **Plus de 15 sites clients livrés**, en responsive, sur un socle maison PHP + JavaScript (JavaScript en grande majorité), HTML, CSS/Sass.
- **WebGL avec Three.js brut** :
  - **Vo2x** (https://www.agence-vo2x.fr/, création de contenus audio) : modèles 3D animés en fonction de la souris et du scroll ;
  - site d'un **créateur de piscines** (plus en ligne) : **vertex shaders** pour déformer des photos, interactions au survol.
- **Intégration de maquettes de designers exigeants**, avec beaucoup d'animations CSS détaillées, par exemple **Napsia** (https://www.napsia.com/).
- **Domaine des Barrots** (https://www.domainedesbarrots.fr/) : site vitrine.
- Nombreuses animations JavaScript sur mesure.
- Un peu de PHP / AJAX pour les interfaces d'administration de blogs et de contenus.
- Accessibilité, SEO, traductions, Docker.
- Collaboration quotidienne avec designers et chefs de projet ; **code review** et **mentorat d'une autre alternante**.

Stack : JavaScript, HTML, CSS / Sass, Three.js, WebGL / GLSL, PHP, AJAX, Docker.

### Stage — LAAS-CNRS, Toulouse · avril – juillet 2019 (3 mois)
Laboratoire de recherche. Modélisation de membranes bilipidiques pour étudier leurs interactions biomécaniques avec des particules ; outils en Python, C++, Shell, Matlab.

### Stage — Arconic, Toulouse · 2017 (3 mois)
Outils VBA Excel de gestion de flux, automatisation de processus internes, formation de deux opérateurs à ces outils.

## Projets personnels

### JobHunt · 2026 · https://github.com/RobinBonhoure/Jobfinder
Outil personnel de recherche d'emploi, conçu et architecturé de bout en bout, en workflow agentique avec Claude Code : décisions consignées en ADR, revue et tests du code généré.
- Monorepo pnpm : application Next.js 16 (App Router, Server Components, server actions), worker Node planifié, extension Chrome MV3, logique métier dans un paquet TypeScript partagé.
- Collecte d'offres sur une dizaine d'API d'ATS (Greenhouse, Lever, Ashby, SmartRecruiters, Recruitee, Teamtailor…) et France Travail : client HTTP avec retry, throttle par hôte.
- PostgreSQL 18 (Docker) + Drizzle ; déduplication des offres par clés normalisées et similarité trigramme (pg_trgm).
- Filtre déterministe puis **scoring par LLM** (API Anthropic, sorties structurées validées par zod, prompts versionnés, cache) ; rédaction assistée de lettres de motivation.
- Pipeline de candidatures, relances, fiches entreprises.
- TypeScript strict, Vitest (fixtures réelles, tests d'intégration sur base dédiée), Biome, ADR.

### Simulateur de portefeuille · 2026 · https://github.com/RobinBonhoure/PorfolioSimulator (non déployé)
Application de backtest et de comparaison de stratégies d'investissement sur données historiques réelles, orientée investisseur français (PEA ou compte-titres).
- Next.js App Router, server actions, route handlers, proxy ; moteur de calcul en TypeScript pur, sans dépendance, testé avec Vitest.
- Drizzle + PostgreSQL, recherche floue ; authentification Better Auth (e-mail, Google OAuth optionnel) ; schémas zod partagés client et serveur.
- Données Yahoo Finance avec cache, séries d'inflation.

### Trello-like (NestApp) · 2026 · https://github.com/RobinBonhoure/NestApp
Projet pratique de la formation back-end Node.js. Monorepo Next.js + NestJS.
- API NestJS + Prisma + PostgreSQL (Neon) : workspaces, projets, boards, colonnes réordonnables, tâches, assignations, labels, commentaires, pièces jointes.
- Authentification Passport (stratégies locale et JWT), guards de rôles par workspace et par projet, DTO validés, tests unitaires.
- Déploiement : API sur Render, front sur Vercel.

### Portfolio · https://robinbonhoure.com
Next.js + React Three Fiber, bilingue FR / EN.

### Projets OpenClassrooms · 2021 – 2023
14 projets du parcours « Développeur d'application front-end React » (dont applications React, Redux, tests, intégration d'API).

## Compétences

| Domaine | Compétence | Niveau de preuve |
|---|---|---|
| Front | React | production |
| Front | Next.js Pages Router | production |
| Front | SSR, SSG, ISR | production |
| Front | Next.js App Router, Server Components, server actions | perso |
| Front | TypeScript, JavaScript | production |
| Front | HTML, CSS, Sass, responsive | production |
| Front | Tailwind CSS, MUI | production |
| Front | Animations CSS / JavaScript sur mesure | production |
| État & données | TanStack Query / React Query | production |
| État & données | Zustand, Context React | production |
| État & données | Redux | formation |
| État & données | zod | perso |
| 3D | Three.js, WebGL, shaders GLSL | production |
| 3D | React Three Fiber | perso |
| Mobile | Expo, React Native (adaptation des applications web pour iOS et Android) | production |
| Fonctionnel | Intégration d'API REST (auth par bearer token) | production |
| Fonctionnel | Stripe Connect, Stripe Elements | production |
| Fonctionnel | Temps réel avec Mercure | production |
| Fonctionnel | Modération de contenu par IA (texte et images, API OpenAI) | production |
| Fonctionnel | Intégration de LLM avec sorties structurées (API Anthropic) | perso |
| Back | Routes API Next.js | production |
| Back | Node.js | perso |
| Back | NestJS, Passport / JWT | perso |
| Back | Express | formation |
| Back | PostgreSQL | perso |
| Back | Prisma, Drizzle | perso |
| Back | Better Auth | perso |
| Back | PHP, AJAX | production (ne plus mettre en avant) |
| Qualité | Accessibilité | production |
| Qualité | Performance front (images, lazy loading, cache, pagination) | production |
| Qualité | SEO | production (notions) |
| Qualité | Internationalisation (next-i18next) | production |
| Tests | Vitest | production, perso (tests de composants ; TDD avec Claude Code depuis 2026) |
| Tests | Jest, Testing Library, Playwright, Cypress | perso, formation |
| Outillage | Git, GitHub Actions | production |
| Outillage | Docker | production, perso (Melting.k) |
| Outillage | Vercel | production |
| Outillage | Render, Neon | perso |
| Outillage | Biome, ESLint | perso |
| Méthode | Agile, Jira | production |
| Méthode | Code review, mentorat | production |
| Méthode | Travail avec designers, produit et back | production |
| Méthode | Maquettes (Figma) | perso |
| Méthode | Domain-Driven Design | notions |
| IA pour le dev | Claude Code (usage quotidien, skills Matt Pocock) | production, perso (en production depuis 2026) |
| IA pour le dev | Développement agentique : cadrage, TDD, revue systématique du code généré | production, perso (depuis 2026) |
| IA pour le dev | Context engineering (CLAUDE.md, glossaire, ADR) | production, perso (depuis 2026) |
| IA pour le dev | GitHub Copilot, Cursor | notions (testés) |
| Autres | Python, C++, Shell, Matlab | notions (stage de recherche) |
| Autres | VBA Excel | notions (stage) |

## Formation

- **2026** : formation back-end Node.js (Udemy et vidéos YouTube, non certifiante) : Node.js, Express, NestJS, TypeScript. Projet pratique : NestApp.
- **2022** : Three.js Journey (WebGL, Three.js, shaders).
- **2023** : titre RNCP niveau 6 (bac+3) « Développeur d'application front-end React », OpenClassrooms, en alternance chez Melting.k. 14 projets.
- **2020** : Master 1 Mécanique Énergétique, Université Paul Sabatier, Toulouse.
- **2019** : Licence Mécanique Énergétique, Université Paul Sabatier, Toulouse.
- **2017** : DUT Génie Mécanique et Productique, IUT Paul Sabatier, Toulouse (conception 3D sous CATIA).
- Baccalauréat STI2D.

## Parcours et reconversion

Formation de mécanicien, avec un vrai goût pour la programmation de modèles numériques (fluides, structures, puis membranes au LAAS-CNRS). Pendant le Master 1, Robin crée le site e-commerce de vente de cours de danse en ligne de l'école de bachata qu'il animait alors avec sa compagne : premier contact avec le web, et l'envie d'en faire son métier. De 2019 à 2021, il se forme seul à JavaScript, HTML, CSS et React, puis entre en alternance chez Melting.k avec OpenClassrooms. Depuis 2024, il travaille sur un produit grand public en production.

## Centres d'intérêt

- Échecs : classement Elo autour de 1400.
- Jardinage et culture de plantes.
- Outils de développement assistés par IA.

## Qualités

Créatif, pédagogue (cours de danse donnés par le passé, formation d'opérateurs, mentorat), curieux, ouvert d'esprit.

## Consignes pour les générateurs

- **Ne rien inventer.** Respecter le niveau de preuve : une compétence « perso », « formation » ou « notions » n'est jamais présentée comme une expérience en entreprise.
- Reprendre le vocabulaire de l'offre quand il désigne exactement ce qui est écrit ici (« React Query » pour TanStack Query, « SSR » pour getServerSideProps, « temps réel » pour Mercure). Jamais pour une compétence absente ou d'un niveau de preuve inférieur.
- Expérience Emprunte mon toutou : un seul bloc « janv. 2024 – aujourd'hui » (près de 3 ans), intitulé « Développeur front-end senior Next.js », sans préciser le type de contrat sur le CV (ni CDI, ni freelance, ni mission, y compris dans la ligne de contexte sous l'intitulé). Ne jamais écrire « CDI » pour toute la période, ni « 3 ans de CDI ». Dans une lettre, si la disponibilité immédiate est évoquée, l'expliquer par la mission freelance en cours chez Emprunte mon toutou, présentée comme une marque de confiance de l'entreprise.
- Expérience Melting.k : pas de mention « alternance » dans l'intitulé ni dans la synthèse, mais jamais présentée comme un CDI. Le titre RNCP obtenu en alternance reste dans la Formation.
- Intitulé par défaut : « Développeur front-end senior React / Next.js ». « Développeur fullstack TypeScript senior » seulement si l'offre est fullstack, en s'appuyant sur les projets perso et la modération IA.
- Positionnement **senior** (5 ans d'expérience front-end, dont près de 3 ans sur des produits à ~1 M et 30 000+ inscrits) : le dire dans l'intitulé et la synthèse. Jamais junior.
- Super Sitters : toujours « seul développeur front », dans une équipe avec le produit, le CTO et le développeur back. Ne jamais écrire « mené seul la construction » ni laisser entendre que le produit a été construit seul. Ne pas donner de durée au chantier (« pendant un an ») : elle paraît incohérente avec la période 2024 – aujourd'hui.
- Mettre en avant dès la première puce Emprunte mon toutou : développement des deux applications web (~1 M et 30 000+ inscrits) et de leurs applications mobiles iOS / Android.
- Expo / React Native : uniquement l'adaptation des applications web pour iOS et Android, jamais une application native écrite de zéro.
- Pas de jargon d'outil incompris hors de l'équipe (« diff », « PR ») : écrire « chaque modification de code ».
- Formation : écrire « Master 1 », jamais « Master » seul.
- Si l'offre touche à l'IA, au LLM ou à la modération, placer la modération IA en production en tête de la synthèse.
- Tests : citer Vitest dans la stack sans formule minimisante (« quelques tests ») ; pour démontrer une pratique des tests, s'appuyer sur le TDD chez Emprunte mon toutou (depuis 2026) et sur JobHunt (fixtures réelles, tests d'intégration).
- IA pour le dev : la présenter comme un cadre maîtrisé où le développeur garde la main (cadrage, tests, relecture de chaque modification de code), jamais comme « l'IA code à ma place ». Toujours préciser « depuis 2026 » pour l'usage en production. Développer davantage si l'offre parle d'IA, d'outillage ou de productivité ; sinon, une ligne suffit.
- **Jamais de WordPress.** PHP n'est jamais un argument.
- Vue, Nuxt, Angular, Svelte : seulement « ouvert à », jamais comme compétence.
- Projets à mettre en avant, dans cet ordre de priorité : JobHunt, Trello-like (NestApp), Simulateur de portefeuille, Portfolio.
- Ne jamais mentionner le salaire, ni la période de recherche d'emploi de 2023 – 2024.
- Langue : celle de l'offre (français par défaut, anglais si l'annonce est en anglais).
- Ton : personnel et direct, à la première personne, phrases simples, sans formules toutes faites ; vouvoiement dans les lettres.
