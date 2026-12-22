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

## Essayer l'application (guide pas à pas pour l'équipe)

Il n'y a **pas de venv Python à créer** : le backend tourne dans Docker, et
l'app mobile s'installe avec npm.

### 0. Prérequis

- **Git**, **Docker Desktop** (lancé, icône verte) et **Node.js 22.13+ ou 24.3+**
- **Expo Go** sur votre téléphone (Play Store / App Store), ou Android Studio pour un émulateur
- Un **compte gratuit sur [expo.dev](https://expo.dev)**, utilisé à la fois sur le PC et dans Expo Go
- ~10 Go de disque libre (images Docker : PyTorch, spaCy) et une bonne connexion pour le premier build

### 1. Récupérer le code

```bash
git clone https://github.com/mahfoudhsam/SkillBridge.git
cd SkillBridge
```

### 2. Lancer le backend (API + base PostgreSQL)

```bash
cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
```

Éditez `.env` : mettez au minimum un `POSTGRES_PASSWORD` et un `JWT_SECRET_KEY`
longs et aléatoires (ex. `python -c "import secrets; print(secrets.token_urlsafe(48))"`).
Le mot de passe de `DATABASE_URL`
(`postgresql+psycopg://skillbridge:<mot-de-passe>@db:5432/skillbridge`) doit être
**identique** à `POSTGRES_PASSWORD`. Ne commitez jamais ce fichier (il est ignoré par git).

```bash
docker compose up -d --build     # le 1er build est long (plusieurs Go)
docker compose exec api alembic upgrade head       # crée les tables
docker compose exec api python -m app.seed.seed    # charge les données de démo
```

Vérification : ouvrez http://localhost:8000/docs (utilisez `localhost`, pas
`0.0.0.0`). La page Swagger doit s'afficher.

> Commandes à taper **une par une, sans les ``` du README**. Le seed peut être
> relancé sans risque (« déjà présent » est normal).

### 3. Trouver l'IP de votre PC (pour un téléphone physique)

Le téléphone et le PC doivent être sur le **même Wi-Fi** (un réseau d'école ou
de faculté isole parfois les appareils : dans ce cas, utilisez le partage de
connexion d'un téléphone).

```powershell
ipconfig        # Windows : « Adresse IPv4 » de la carte Wi-Fi (pas WSL/Docker/VirtualBox)
```
```bash
ip addr         # Linux ;  macOS : ipconfig getifaddr en0
```

Test : ouvrez `http://<IP-du-PC>:8000/docs` dans le navigateur du **téléphone**.
Si la page Swagger s'affiche, c'est bon. Sinon, autorisez Node/Docker (port
8000) dans le pare-feu Windows, réseau privé.

### 4. Lancer l'app mobile

```bash
cd mobile
cp .env.example .env     # Windows : Copy-Item .env.example .env
```

Dans `mobile/.env`, réglez l'URL de l'API :

| Cible | `EXPO_PUBLIC_API_URL` |
|---|---|
| Téléphone physique (Expo Go) | `http://<IP-du-PC>:8000` |
| Émulateur Android | `http://10.0.2.2:8000` |

```bash
npm install
npx expo login           # se connecter avec le compte expo.dev (une seule fois)
npx expo start
```

- **Téléphone** : connectez-vous au même compte dans Expo Go, puis scannez le
  QR code (appareil photo sur iPhone, « Scan QR code » dans Expo Go sur Android).
  Si le QR ne marche pas : « Enter URL manually » et `exp://<IP-du-PC>:8081`,
  ou `npx expo start --tunnel`.
- **Émulateur Android** : appuyez sur `a` dans le terminal.
- Après toute modification de `mobile/.env` : Ctrl+C puis relancez `npx expo start`.

### 5. Parcours de test

Mot de passe de tous les comptes : `password123` (voir
[Comptes de démonstration](#comptes-de-démonstration)).

**Étudiante — `yasmine@supcom.tn`**
1. Accueil : synthèse et raccourcis.
2. Choix du métier : choisir « Data Scientist » puis « Ingénieur Machine learning ».
3. Mon parcours : jauges de compétences, écart (acquis / à renforcer / à acquérir).
4. Formations recommandées : classées par score de similarité.
5. Profil, puis Import du CV : importer un PDF (< 5 Mo) ; un fichier non-PDF doit être refusé.
6. Corriger mes compétences : modifier un niveau, ajouter/supprimer une compétence.

**Chef de projet — `karim@supcom.tn`**
1. Mes projets : projet démo « Plateforme PFA ».
2. Créer un projet : nom, compétences requises, taille d'équipe.
3. Équipe proposée : « Proposition 1/2/3 », score de couverture, compétences
   manquantes, validation d'une équipe (une seule validée par projet).
4. Toucher un membre : profil public de l'étudiant.

**Cas d'erreur** : mauvais mot de passe (message en français) ; compte
`admin@supcom.tn` (refusé : l'app est réservée aux étudiants) ; mode avion
(bandeau « hors ligne ») ; déconnexion puis réouverture.

### 6. Problèmes fréquents

| Symptôme | Cause / solution |
|---|---|
| « You need to be signed in to Expo Go and Expo CLI » | `npx expo login` sur le PC (depuis `mobile/`) **et** même compte dans Expo Go |
| « Network request failed » / connexion impossible | Mauvaise IP dans `mobile/.env`, Docker arrêté, pare-feu, ou Wi-Fi qui isole les appareils. Tester `http://<IP>:8000/docs` sur le téléphone |
| `ERR_ADDRESS_INVALID` sur `0.0.0.0:8000` | Ouvrir `http://localhost:8000/docs` à la place |
| `ENOSPC: no space left on device` | Disque plein : `npm cache clean --force`, vider les fichiers temporaires |
| `No module named app.seed.see` | Faute de frappe : la commande est `python -m app.seed.seed` |
| Formations recommandées très lentes la 1re fois | Téléchargement du modèle IA (~470 Mo) ; patienter, puis c'est en cache |
| `npx expo <votre-email>` → « Invalid project root » | L'e-mail ne se tape pas en commande : `npx expo login` le demande |

> ⚠️ Ne lancez `cp .env.example .env` **qu'une seule fois** : sur un `.env` déjà
> rempli, cela écraserait vos mots de passe.

Réinitialiser les données de démo (efface tout) :

```bash
docker compose exec api alembic downgrade base
docker compose exec api alembic upgrade head
docker compose exec api python -m app.seed.seed
```

## Prérequis (résumé)

- Docker et Docker Compose (backend + base de données)
- Node.js 22.13+ ou 24.3+ et npm (app mobile)
- Expo Go (test rapide) ou Android Studio (émulateur)
- Python 3.11+ uniquement pour un lancement du backend hors Docker

## Démarrage — backend (référence)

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

Application React Native (Expo SDK 58, TypeScript, React Navigation, React Query).
Prérequis : Node 22.13+ ou 24.3+, le backend lancé (`docker compose up -d`).

```bash
cd mobile
cp .env.example .env        # puis ajuster EXPO_PUBLIC_API_URL (voir ci-dessous)
npm install
npx expo start              # QR code : ouvrir avec Expo Go, ou taper "a" pour l'émulateur Android
```

| Cible | `EXPO_PUBLIC_API_URL` |
|---|---|
| Émulateur Android | `http://10.0.2.2:8000` (alias de `localhost` de votre PC) |
| Téléphone physique (Expo Go) | `http://<IP-locale-du-PC>:8000` (même réseau Wi-Fi ; autoriser le port 8000 dans le pare-feu) |
| Production / APK release | `https://…` **obligatoire** : l'app refuse le HTTP hors développement |

Connexion avec un compte de démonstration ci-dessous (l'app est réservée aux
étudiants : enseignant = V2, administrateur = Swagger). Le build de l'APK
release et le durcissement sécurité sont traités en Phase 7.

Qualité (dans `mobile/`) : `npm run typecheck`, `npm run lint`, `npm test`.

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

# Mobile (Jest + React Native Testing Library)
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
| 6 | App mobile : design system, navigation, 13 écrans | 🔶 Code complet, typage/lint/28 tests/bundle OK ; essai sur appareil à valider |
| 7 | Sécurité (OWASP MASVS), build APK release, V2, tests E2E, documentation | ⏳ |

## Sécurité

L'APK sera analysé avec MobSF (objectif 4 du module). Les choix de
durcissement (JWT en `expo-secure-store`, HTTPS strict, build non-debuggable,
pas de secrets en dur, etc.) sont documentés au fil de l'eau dans
`docs/SECURITE.md` (créé en Phase 7).
