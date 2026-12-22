"""Fixtures des tests d'API : base SQLite en mémoire (aucun impact sur la
base PostgreSQL de dev), services IA déterministes pour la recommandation."""

import re
import zlib
from collections.abc import Generator

import numpy as np
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401 — enregistre les tables dans Base.metadata
from app.api.v1 import deps, providers
from app.core.security import hash_password
from app.db.base import Base
from app.main import app
from app.models.competence import Competence
from app.models.formation import Formation
from app.models.metier import ExigenceMetier, Metier
from app.models.utilisateur import Administrateur, Etudiant
from app.services import MoteurRecommandation

MOT_DE_PASSE = "motdepasse123"


def embedder_deterministe(textes: list[str]) -> np.ndarray:
    """Sac de mots haché en 64 dimensions : similarité cosinus reproductible
    sans télécharger Sentence-Transformers."""
    vecteurs = np.zeros((len(textes), 64))
    for i, texte in enumerate(textes):
        for mot in re.findall(r"\w+", texte.lower()):
            vecteurs[i, zlib.crc32(mot.encode()) % 64] += 1
    return vecteurs


@pytest.fixture()
def db() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False)()
    yield session
    session.close()
    engine.dispose()


@pytest.fixture()
def client(db: Session) -> Generator[TestClient, None, None]:
    def _get_db():
        yield db

    app.dependency_overrides[deps.get_db] = _get_db
    app.dependency_overrides[providers.get_moteur_recommandation] = lambda: MoteurRecommandation(
        embedder=embedder_deterministe
    )
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture()
def catalogue(db: Session) -> dict[str, Competence]:
    noms = ["Python", "SQL", "Docker", "Kubernetes", "Backend", "Interface", "DevOps", "Machine learning"]
    competences = {n: Competence(nom=n, categorie="Test") for n in noms}
    db.add_all(competences.values())

    devops = Metier(nom="Ingénieur DevOps", description="test")
    devops.exigences = [
        ExigenceMetier(competence=competences["Python"], niveau_requis=3),
        ExigenceMetier(competence=competences["Docker"], niveau_requis=4),
        ExigenceMetier(competence=competences["Kubernetes"], niveau_requis=3),
    ]
    db.add(devops)

    f_docker = Formation(titre="Docker pour débutants", plateforme="Coursera")
    f_docker.competences_developpees = [competences["Docker"]]
    f_k8s = Formation(titre="Kubernetes en pratique", plateforme="Udemy")
    f_k8s.competences_developpees = [competences["Kubernetes"]]
    f_cuisine = Formation(titre="Cuisine italienne", plateforme="Udemy")
    db.add_all([f_docker, f_k8s, f_cuisine])
    db.commit()
    return competences


def creer_etudiant(
    db: Session, nom: str, competences: dict[str, int] | None = None, disponible: bool = True
) -> Etudiant:
    from app.models.competence import NiveauCompetence

    etudiant = Etudiant(
        nom=nom,
        email=f"{nom.lower()}@test.tn",
        mot_de_passe_hash=hash_password(MOT_DE_PASSE),
        disponible=disponible,
    )
    db.add(etudiant)
    db.flush()
    for nom_comp, niveau in (competences or {}).items():
        comp = db.query(Competence).filter_by(nom=nom_comp).one()
        db.add(NiveauCompetence(etudiant_id=etudiant.id, competence_id=comp.id, niveau=niveau, source="manuel"))
    db.commit()
    return etudiant


def creer_admin(db: Session) -> Administrateur:
    admin = Administrateur(
        nom="Admin", email="admin@test.tn", mot_de_passe_hash=hash_password(MOT_DE_PASSE)
    )
    db.add(admin)
    db.commit()
    return admin


def entetes(client: TestClient, email: str) -> dict[str, str]:
    reponse = client.post("/api/v1/auth/login", data={"username": email, "password": MOT_DE_PASSE})
    assert reponse.status_code == 200, reponse.text
    return {"Authorization": f"Bearer {reponse.json()['access_token']}"}
