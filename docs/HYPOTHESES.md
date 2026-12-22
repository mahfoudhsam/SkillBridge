# Hypothèses de conception

Ce fichier liste les points non explicités (ou ambigus) dans les 4 documents
sources, et la décision prise pour ne pas interrompre le développement. À
valider avec l'encadrant si besoin (cf. Diapo 9, Objectif 3 : "valider ces
diagrammes avec notre encadrant").

## 1. "Chef de projet" n'est pas une 14e classe persistée

Le script Objectif 3 (Diapo 3) dit que le chef de projet "est un étudiant" et
"hérite de tous les droits de l'étudiant", mais le total annoncé reste
"13 classes pour le domaine". Si `ChefDeProjet` était une sous-classe
persistée distincte, on aurait 14 classes (Utilisateur, Étudiant, Enseignant,
Administrateur, ChefDeProjet + 9 autres).

**Décision** : `ChefDeProjet` est un **rôle**, pas une table. Techniquement,
un `Etudiant` devient "chef de projet" simplement en étant le `pilote` d'un
`Projet` (relation `Projet.pilote_id → Etudiant.id`, cf. Diapo 4 : "un étudiant
en pilote"). Aucune classe `ChefDeProjet` en base ; l'autorisation "créer un
projet / valider une équipe" est ouverte à tout `Etudiant` authentifié dès
qu'il en crée un, et restreinte à son propre projet pour la validation
d'équipe.

## 2. Modèle sémantique pour la similarité (Sentence-Transformers)

Le cahier des charges demande "Sentence-Transformers multilingue" sans nommer
un modèle précis.

**Décision** : `paraphrase-multilingual-MiniLM-L12-v2` (léger, gratuit,
local, couvre FR/EN) pour `MoteurRecommandation`. Réévaluable en Phase 4 si
les performances/latence ne conviennent pas.

## 3. Modèle spaCy pour l'extraction CV

**Décision** : `fr_core_news_md` (nommé explicitement dans le cahier des
charges) pour le texte français ; les termes techniques anglais (ex. "Machine
Learning", "DevOps") sont détectés par correspondance directe sur le
référentiel de compétences plutôt que par un second modèle spaCy anglais,
pour limiter la taille de l'image Docker. Réévaluable en Phase 4.

## 4. Durée de vie des jetons JWT

Non spécifiée dans les documents.

**Décision** : access token 30 minutes, refresh token 7 jours (valeurs
standard, configurables via `.env`, cf. `ACCESS_TOKEN_EXPIRE_MINUTES` et
`REFRESH_TOKEN_EXPIRE_DAYS`).

## 5. Administrateur sans écran mobile dédié

Conforme au cahier des charges ("pas d'écran mobile dédié sauf si la
Semaine 2 l'exige") : la gestion du catalogue (formations, métiers,
compétences) passe uniquement par les routes API documentées dans Swagger
(`/docs`), pas par l'app mobile.

## 6. Tableau de bord enseignant (V2)

Reporté en toute fin de Phase 7, comme demandé, après le durcissement
sécurité et le build APK du MVP.

## 7. Algorithme de matching d'équipe

Le cahier des charges précise "score de couverture + algorithme glouton
(simple et explicable)", et exclut PuLP (listé en "Plus tard / Could have").

**Décision** : Phase 4 implémente un glouton qui classe les combinaisons
d'étudiants disponibles par couverture décroissante des compétences requises
du projet, sans recherche d'optimum global (cohérent avec "matching
explicable" mis en avant comme force du produit, Semaine 2).

## 8. Taille et nom de la base de données

**Décision** : base PostgreSQL nommée `skillbridge` (donnée explicitement
dans le cahier des charges), utilisateur applicatif dédié du même nom en
local/dev (voir `.env.example`).

## 9. Routes de la Phase 5 (écart par rapport au plan d'architecture initial)

Le plan initial nommait `GET /ecart`, `GET /formations/recommandees` et
`POST /projets/{id}/equipe-suggeree`. **Décision** : regroupées sous
`/parcours/ecart`, `/parcours/formations` et `/projets/{id}/equipes/suggerer`
(+ `GET /projets/{id}/equipes`), pour éviter la collision avec le CRUD
catalogue `/formations` et suivre l'écran « Mon parcours ». Le contrat est
inchangé pour le mobile (Phase 6).

## 10. Règles de matching

- Candidats : étudiants `disponible`, **hors pilote** (le chef de projet
  compose son équipe, il n'en fait pas partie ; cohérent avec la maquette :
  Karim pilote, équipe Sarra + Mehdi + Yasmine).
- Une compétence compte comme possédée dès le niveau 1 (niveau 0 = absente).
- Relancer une suggestion remplace les équipes non validées ; l'équipe validée
  est conservée.

## 11. Import de CV

- Taille maximale 5 Mo (`CV_TAILLE_MAX_OCTETS`), PDF uniquement. Un seul CV
  par étudiant (le nouvel import remplace le précédent).
- Un PDF scanné (sans texte) ne produit aucune compétence : l'étudiant
  complète via l'écran 7.
- Détection par **mot entier** (« R » ne matche pas dans « React »).

## 12. Application mobile — écarts et décisions (Phase 6)

- **Mobile natif plutôt que web.** Le compte rendu de la Semaine 1 retenait
  React (Vite) et classait « Application mobile native » parmi les fonctionnalités
  « Plus tard » (Semaine 2). Les maquettes de la Semaine 4 et le cahier des
  charges de cette phase sont mobiles : **React Native + Expo** est donc
  implémenté. À faire valider avec l'encadrant.
- **Application réservée aux étudiants.** Enseignant (tableau de bord = V2) et
  administrateur (Swagger) sont refusés à la connexion avec un message clair.
- **Écran 8 — « Mot de passe oublié ? »** : présent sur la maquette mais sans
  route backend ; le lien affiche un message informatif (hors périmètre MVP).
- **Icône de recherche (en-tête des maquettes)** : non implémentée, aucune
  fonction de recherche globale n'est décrite dans les documents.
- **Écran 6 — carte « Projets »** de la maquette : l'API ne liste pas les
  projets dont un étudiant est simple membre ; la carte n'est donc pas affichée
  (le profil public expose en revanche `disponible` et l'objectif).
- **Écran 10 — statut « Terminé »** : le modèle `Projet` n'a pas de statut ;
  tous les projets pilotés s'affichent « En cours » (et « Équipe validée »
  quand une équipe l'est). Les projets où l'on est simple membre ne sont pas listés.
- **Écran 11 — compétences suggérées** : détection côté mobile (nom de la
  compétence + quelques mots associés, ex. « interface », « en ligne »), sans
  appel IA supplémentaire ; l'étudiant peut retirer/ajouter des compétences.
  Création du projet puis suggestion d'équipe en enchaînant deux appels API.
- **Écran 4** : si plusieurs équipes sont proposées, des puces « Proposition 1/2/3 »
  permettent de les parcourir (le diagramme de séquence renvoie des équipes classées).
- **Écran 3** : les filtres par compétence s'appliquent côté mobile aux N
  formations déjà reçues ; « Voir plus » augmente N (5 → 20).
- **Écrans 1 / 5** : « Profil à compléter » s'affiche tant que les 2 étapes
  (CV importé, métier cible choisi) ne sont pas faites ; « Se déconnecter » a été
  ajouté en bas du profil (indispensable, absent des maquettes).
- **Niveaux** : l'écran 7 borne les niveaux entre 1 et 5 (l'API accepte 0–5).
- **Mode hors ligne** : bandeau « hors ligne », requêtes suspendues puis
  reprises à la reconnexion ; pas de cache persistant des données (hors
  périmètre MVP).
- **Version d'Expo** : SDK 58 (dernière version stable à la date du projet) ;
  Expo Go sur le téléphone doit être à jour.
