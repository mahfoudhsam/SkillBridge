"""Fournisseurs des 3 services IA (singletons paresseux). Dépendances
FastAPI : les tests d'API les remplacent via `app.dependency_overrides`
pour éviter de charger spaCy / Sentence-Transformers."""

from functools import lru_cache

from app.services import ExtracteurCV, MoteurMatching, MoteurRecommandation


@lru_cache(maxsize=1)
def get_extracteur_cv() -> ExtracteurCV:
    return ExtracteurCV()


@lru_cache(maxsize=1)
def get_moteur_recommandation() -> MoteurRecommandation:
    return MoteurRecommandation()


@lru_cache(maxsize=1)
def get_moteur_matching() -> MoteurMatching:
    return MoteurMatching()
