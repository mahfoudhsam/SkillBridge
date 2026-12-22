# SkillBridge

**Smart Learning & Skill Matching** — application mobile pour étudiants
ingénieurs : profil de compétences structuré, extraction automatique depuis
le CV, recommandation de formations et constitution d'équipes de projet par
score de couverture. Projet d'équipe, Sup'Com 2026-2027.

Pour le détail des décisions de conception, voir [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
et les hypothèses retenues dans [`docs/HYPOTHESES.md`](docs/HYPOTHESES.md).

## Équipe

Adem Mathlouthi · Eya Tlili · Nassara D. Fortunatus · Samar Mahfoudh

## Structure du repo

```
SkillBridge/
├── backend/     API FastAPI + PostgreSQL + services IA
├── mobile/      App React Native / Expo (13 écrans)
├── docs/        Architecture, hypothèses, sécurité
└── docker-compose.yml
```

## Prérequis

- Docker et Docker Compose (backend + base de données)
- Node.js 20+ et npm (app mobile — Phase 6)
- Expo Go (test rapide) ou Android Studio (émulateur) — Phase 6
- Python 3.11+ (si lancement du backend hors Docker)

## Démarrage — backend

```bash
cp .env.example .env
# éditer .env (au minimum JWT_SECRET_KEY et POSTGRES_PASSWORD)
docker compose up --build
```

L'API est servie sur http://localhost:8000, documentation interactive sur
http://localhost:8000/docs, vérification de santé sur http://localhost:8000/health.

Appliquer les migrations puis charger les données de démo :

```bash
docker compose exec api alembic upgrade head
docker compose exec api python -m app.seed.seed
```

## API (Phases 3 et 5)

Auth JWT (access 30 min / refresh 7 jours) et autorisations par rôle sont en
place. Toutes les routes sont sous `/api/v1`, documentées sur `/docs`.

| Route | Méthode | Accès |
|---|---|---|
| `/auth/register` | POST | Public — crée un compte Étudiant |
| `/auth/login` | POST | Public — OAuth2 form (`username`=email) |
| `/auth/refresh` | POST | Public (avec refresh token valide) |
| `/auth/me` | GET | Authentifié |
| `/competences`, `/metiers`, `/formations` | GET | Authentifié (catalogue) |
| `/competences`, `/metiers`, `/formations` | POST/PATCH/DELETE | Administrateur |
| `/profil` | GET/PATCH | Étudiant (son propre profil) |
| `/profil/metier-cible` | PUT | Étudiant |
| `/profil/competences` | GET/POST/PATCH/DELETE | Étudiant (corriger ses compétences, écran 7) |
| `/projets` | POST | Étudiant (devient pilote = chef de projet) |
| `/projets/moi`, `/projets/{id}` | GET | Le pilote du projet |
| `/projets/{id}/equipes/{id}/valider` | POST | Le pilote du projet |
| `/etudiants/{id}` | GET | Authentifié (profil public, écran 6) |

Routes des 3 scénarios (Phase 5) :

| Route | Méthode | Accès |
|---|---|---|
| `/cv` | POST (multipart `fichier`, PDF ≤ 5 Mo) | Étudiant — importe le CV, extrait les compétences, fusionne dans le profil |
| `/cv` | GET | Étudiant — CV déjà importé ? (404 sinon, écran 5) |
| `/parcours/ecart` | GET | Étudiant — écart acquis / à renforcer / à acquérir vs métier cible (409 si pas de métier) |
| `/parcours/formations?top_n=5` | GET | Étudiant — écart + top N formations avec score cosinus |
| `/projets/{id}/equipes/suggerer?nb_equipes=3` | POST | Pilote — équipes classées, couverture « 4/5 » et détail par compétence |
| `/projets/{id}/equipes` | GET | Pilote — équipes proposées / validée |
| `/projets/{id}/equipes/{id}/valider` | POST | Pilote — valide l'équipe (une seule par projet) |

> Le premier appel à `/parcours/formations` télécharge le modèle
> Sentence-Transformers (~470 Mo, mis en cache dans le volume Docker).

## Démarrage — app mobile

À venir en Phase 6 (initialisation Expo, connexion à l'API via
`EXPO_PUBLIC_API_URL`, build de l'APK en Phase 7).

## Comptes de démonstration

Mot de passe pour tous : `password123`.

| Email | Rôle | Profil |
|---|---|---|
| yasmine@supcom.tn | Étudiante | CV analysé, métier cible Data Scientist (écrans 1/2) |
| karim@supcom.tn | Étudiant / chef de projet | Pilote le projet démo "Plateforme PFA" (écran 11) |
| sarra@supcom.tn, mehdi@supcom.tn | Étudiants | Membres de l'équipe proposée du projet de Karim (écran 4) |
| ahmed, salma, mohamed, ines @supcom.tn | Étudiants | Profils complémentaires pour les démos de matching |
| admin@supcom.tn | Administrateur | Gestion du catalogue (Swagger uniquement) |

Catalogue : 41 compétences, 4 métiers (Data Scientist, Ingénieur DevOps,
Développeur Full Stack, Ingénieur Machine learning) avec leurs exigences,
30 formations.

## Tests

```bash
# Backend (services + API ; base SQLite en mémoire, la base de dev n'est pas touchée)
docker compose exec api pytest

# Mobile (Phase 6+)
cd mobile && npm test
```

## État d'avancement

| Phase | Contenu | Statut |
|---|---|---|
| 1 | Architecture, structure repo, docker-compose, README squelette | ✅ |
| 2 | Base de données : modèles, migrations, seed | ✅ |
| 3 | Backend : auth JWT, CRUD, autorisations par rôle | ✅ |
| 4 | Services IA (ExtracteurCV, MoteurRecommandation, MoteurMatching) + tests | ✅ |
| 5 | API des 3 scénarios (CV→profil, métier→formations, projet→équipe) | ✅ |
| 6 | App mobile : design system, navigation, 13 écrans | ⏳ |
| 7 | Sécurité (OWASP MASVS), build APK release, V2, tests E2E, documentation | ⏳ |

## Sécurité

L'APK sera analysé avec MobSF (objectif 4 du module). Les choix de
durcissement (JWT en `expo-secure-store`, HTTPS strict, build non-debuggable,
pas de secrets en dur, etc.) sont documentés au fil de l'eau dans
`docs/SECURITE.md` (créé en Phase 7).
