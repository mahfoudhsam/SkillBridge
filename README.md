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

> Les migrations de base de données et les données de démonstration seront
> ajoutées en Phase 2 (`docker compose exec api alembic upgrade head`, puis
> le script de seed).

## Démarrage — app mobile

À venir en Phase 6 (initialisation Expo, connexion à l'API via
`EXPO_PUBLIC_API_URL`, build de l'APK en Phase 7).

## Comptes de démonstration

À venir en Phase 2 (seed : ~8 étudiants fictifs dont Yasmine, Sarra, Mehdi,
Karim, 1 administrateur, 4 métiers, ~40 compétences, ~30 formations).

## Tests

```bash
# Backend (Phase 4+)
docker compose exec api pytest

# Mobile (Phase 6+)
cd mobile && npm test
```

## État d'avancement

| Phase | Contenu | Statut |
|---|---|---|
| 1 | Architecture, structure repo, docker-compose, README squelette | ✅ |
| 2 | Base de données : modèles, migrations, seed | ⏳ |
| 3 | Backend : auth JWT, CRUD, autorisations par rôle | ⏳ |
| 4 | Services IA (ExtracteurCV, MoteurRecommandation, MoteurMatching) + tests | ⏳ |
| 5 | API des 3 scénarios (CV→profil, métier→formations, projet→équipe) | ⏳ |
| 6 | App mobile : design system, navigation, 13 écrans | ⏳ |
| 7 | Sécurité (OWASP MASVS), build APK release, V2, tests E2E, documentation | ⏳ |

## Sécurité

L'APK sera analysé avec MobSF (objectif 4 du module). Les choix de
durcissement (JWT en `expo-secure-store`, HTTPS strict, build non-debuggable,
pas de secrets en dur, etc.) sont documentés au fil de l'eau dans
`docs/SECURITE.md` (créé en Phase 7).
