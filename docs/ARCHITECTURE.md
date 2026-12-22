# SkillBridge — Architecture (Phase 1)

Ce document traduit en architecture logicielle les décisions prises en semaines 1 à 4
(comptes rendus Semaine 1, 2, 4 et script Objectif 3). Il sert de référence pour
toutes les phases suivantes : toute classe, service, route ou écran créé plus tard
doit s'y rattacher.

## 1. Vue d'ensemble

```
┌─────────────────────┐        HTTPS / JWT        ┌──────────────────────┐
│   App mobile         │ ───────────────────────▶ │   API FastAPI         │
│   React Native/Expo   │ ◀─────────────────────── │   (backend/app)       │
│   13 écrans            │        JSON             │                       │
└─────────────────────┘                            │  ┌─────────────────┐  │
                                                     │  │ Services IA      │  │
                                                     │  │ - ExtracteurCV   │  │
                                                     │  │ - MoteurReco     │  │
                                                     │  │ - MoteurMatching │  │
                                                     │  └─────────────────┘  │
                                                     └──────────┬───────────┘
                                                                │ SQLAlchemy
                                                                ▼
                                                     ┌──────────────────────┐
                                                     │ PostgreSQL            │
                                                     │ base "skillbridge"    │
                                                     └──────────────────────┘
```

- **Mobile** : consommateur pur de l'API, aucune logique métier (le score de
  couverture, le calcul d'écart et la similarité cosinus restent côté serveur,
  pour rester cohérents et auditables).
- **API** : orchestre l'authentification, les autorisations par rôle et les
  3 scénarios de séquence (CV→profil, métier→formations, projet→équipe).
- **Services** : isolés du reste pour rester testables et remplaçables
  indépendamment (cf. Diapo 5, Objectif 3 — "nous pouvons tester et améliorer
  chaque moteur indépendamment").

## 2. Arborescence du monorepo (cible)

```
SkillBridge/
├── backend/
│   ├── app/
│   │   ├── main.py                  Point d'entrée FastAPI (Phase 1)
│   │   ├── core/
│   │   │   ├── config.py            Settings (Phase 1)
│   │   │   └── security.py          Hash mdp, JWT (Phase 3)
│   │   ├── db/
│   │   │   ├── base.py              Base déclarative SQLAlchemy (Phase 2)
│   │   │   └── session.py           Engine + SessionLocal (Phase 2)
│   │   ├── models/                  13 classes domaine (Phase 2)
│   │   ├── schemas/                 Pydantic request/response (Phase 3)
│   │   ├── api/v1/routes/           Routes REST (Phase 3 et 5)
│   │   ├── services/                ExtracteurCV, MoteurRecommandation,
│   │   │                            MoteurMatching (Phase 4)
│   │   └── seed/                    Données de démo (Phase 2)
│   ├── alembic/versions/            Migrations (Phase 2)
│   ├── tests/                       pytest (Phase 4 et 5)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── alembic.ini                  (Phase 2)
├── mobile/
│   └── src/
│       ├── navigation/              React Navigation, 4 onglets (Phase 6)
│       ├── screens/                 13 écrans numérotés (Phase 6)
│       ├── components/              Cartes, pastilles, jauges (Phase 6)
│       ├── api/                     Client Axios/React Query (Phase 6)
│       ├── theme/                   Design system (Phase 6)
│       └── store/                   Auth/session (Phase 6)
├── docs/
│   ├── ARCHITECTURE.md              (ce fichier)
│   ├── HYPOTHESES.md
│   └── SECURITE.md                  (Phase 7)
├── docker-compose.yml
├── .env.example
└── README.md
```

## 3. Modèle de données — 13 classes domaine (Phase 2)

Mapping direct depuis le diagramme de classes (Objectif 3, Diapo 4) :

| Classe | Rôle |
|---|---|
| `Utilisateur` | Classe mère : nom, email, mot de passe haché |
| `Etudiant` | Hérite de Utilisateur ; possède des `NiveauCompetence`, pilote des `Projet` |
| `Enseignant` | Hérite de Utilisateur ; encadre des `Projet` (V2 : tableau de bord) |
| `Administrateur` | Hérite de Utilisateur ; gère `Formation`/`Metier`/`Competence` |
| `Competence` | Référentiel (nom, catégorie) |
| `NiveauCompetence` | Association Étudiant × Compétence + niveau (1-5) + source (CV/manuel) |
| `Metier` | Métier cible (ex. Data Scientist) |
| `ExigenceMetier` | Association Métier × Compétence + niveau requis |
| `Formation` | Plateforme, titre, compétences développées |
| `Recommandation` | Association Étudiant × Formation + score cosinus |
| `Projet` | PFA : titre, description, taille d'équipe, compétences requises |
| `Equipe` | ≥ 2 étudiants, score de couverture |
| `CV` | Fichier PDF + texte extrait |

**Hypothèse sur le "chef de projet"** : voir `docs/HYPOTHESES.md` — ce n'est
*pas* une 14e classe persistée, pour rester cohérent avec "13 classes pour le
domaine" annoncé dans le script Objectif 3.

## 4. Couche services (Phase 4)

| Service | Entrée | Sortie | Algorithme |
|---|---|---|---|
| `ExtracteurCV` | PDF | Liste de `(competence, niveau_estime)` | pdfplumber (texte) + spaCy `fr_core_news_md` (reconnaissance sur référentiel FR/EN) |
| `MoteurRecommandation` | Étudiant, Métier | Écart (acquis/à renforcer/à acquérir) + top N formations | Vectorisation + similarité cosinus (Sentence-Transformers multilingue) |
| `MoteurMatching` | Projet, liste d'étudiants disponibles | Équipes classées + couverture par compétence | Score de couverture + algorithme glouton |

Chaque service est un module Python pur (pas de dépendance FastAPI), testé
indépendamment en Phase 4 — cf. Diapo 5 : "remplacer plus tard la méthode
cosinus par du filtrage collaboratif" sans toucher à l'API.

## 5. Les 3 scénarios (séquences) → routes API (Phase 5)

1. **CV → profil** : `POST /cv` (upload PDF, validé : MIME, taille, signature
   `%PDF-`) → stockage (`uploads/cv/<id>.pdf`) → `ExtracteurCV` → sauvegarde
   `NiveauCompetence` (source `cv`) → réponse avec le profil. Une ré-extraction
   n'écrase jamais une compétence saisie à la main. Alternative : l'étudiant
   corrige via `PATCH /profil/competences/{id}` (bloc `alt`).
2. **Métier → écart → formations** : `PUT /profil/metier-cible` →
   `GET /parcours/ecart` → `GET /parcours/formations` (`MoteurRecommandation`,
   cosinus ; résultats mémorisés dans `Recommandation`).
3. **Projet → équipe → score** : `POST /projets` →
   `POST /projets/{id}/equipes/suggerer` (boucle `MoteurMatching` sur les
   candidats disponibles hors pilote) → `POST /projets/{id}/equipes/{id}/valider`
   (bloc `opt`, facultatif ; une seule équipe validée par projet).

## 6. Mobile — 13 écrans (Phase 6)

Stack : Expo SDK 58 + TypeScript, React Navigation (barre d'onglets + 4 piles
natives), React Query (cache, rafraîchissement, hors ligne), Axios (jeton
Bearer + renouvellement automatique), `expo-secure-store` (jetons),
`expo-document-picker` (PDF).

```
src/
  theme/        couleurs (#0D756C, menthe, ambre), espacements, typographie
  components/   Screen, Card, Button, TextField, Pill/StatusPill, SkillGauge,
                ProgressBar, Chip, Stepper, Avatar, CompetencePicker, États
                (chargement / erreur / vide), OfflineBanner
  api/          client Axios, endpoints, types, erreurs FR, config, jetons
  store/        AuthContext (session)
  hooks/        requêtes React Query + invalidations groupées
  navigation/   RootNavigator, TabBar (onglet actif surligné), types
  screens/      les 13 écrans
```

| Écran | Fichier | Routes API |
|---|---|---|
| 8 Connexion / Inscription | LoginScreen | `/auth/login`, `/auth/register`, `/auth/me` |
| 9 Accueil | HomeScreen | `/profil`, `/parcours/ecart`, `/parcours/formations`, `/projets/moi` |
| 2 Mon parcours | MonParcoursScreen | `/parcours/ecart` |
| 13 Choix du métier cible | ChoixMetierScreen | `/metiers`, `PUT /profil/metier-cible` |
| 3 Formations recommandées | FormationsScreen | `/parcours/formations` |
| 10 Mes projets | MesProjetsScreen | `/projets/moi` |
| 11 Créer un projet | CreerProjetScreen | `/competences`, `POST /projets`, `/equipes/suggerer` |
| 4 Équipe proposée | EquipeProposeeScreen | `/projets/{id}`, `/equipes`, `/equipes/{id}/valider` |
| 6 Profil d'un étudiant | ProfilEtudiantScreen | `/etudiants/{id}` |
| 1 / 5 Profil | ProfilScreen | `/profil`, `/cv`, `/projets/moi` |
| 12 Importer mon CV | ImporterCVScreen | `POST /cv` |
| 7 Corriger mes compétences | CorrigerCompetencesScreen | `/profil/competences` (POST/PATCH/DELETE) |

Écarts par rapport aux maquettes : voir `docs/HYPOTHESES.md` §12.

## 7. Sécurité (durcie en Phase 7, anticipée dès le début)

- JWT (access + refresh) dans `expo-secure-store`, jamais en clair.
- Aucun secret en dur : tout passe par variables d'environnement
  (`.env` côté backend, `EXPO_PUBLIC_API_URL` côté mobile).
- HTTPS obligatoire en production ; CORS restrictif ; mots de passe hachés
  (passlib/bcrypt) ; validation stricte des PDF (type, taille).
- Build release mobile : non-debuggable, `allowBackup=false`, Hermes +
  ProGuard/R8 — détaillé dans `docs/SECURITE.md` en Phase 7.

## 8. Plan de phases (rappel)

| Phase | Contenu | Statut |
|---|---|---|
| 1 | Architecture, structure repo, docker-compose, README squelette | ✅ |
| 2 | Base de données : modèles, migrations Alembic, seed | ✅ |
| 3 | Backend : auth JWT, CRUD, autorisations par rôle | ✅ |
| 4 | Services IA (3 moteurs) + tests pytest | ⏳ |
| 5 | API des 3 scénarios de séquence | ⏳ |
| 6 | App mobile : design system, navigation, 13 écrans | ⏳ |
| 7 | Durcissement sécurité, build APK release, V2 (dashboard enseignant), E2E, doc finale | ⏳ |
