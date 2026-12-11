"""ExtracteurCV, MoteurRecommandation, MoteurMatching : les 3 services de
Phase 4, modules Python purs, sans dépendance FastAPI, testés indépendamment
(cf. docs/ARCHITECTURE.md §4)."""

from app.services.extracteur_cv import CompetenceDetectee, ExtracteurCV
from app.services.moteur_matching import EquipeProposee, MoteurMatching
from app.services.moteur_recommandation import (
    CompetenceEcart,
    FormationCandidate,
    FormationRecommandee,
    MoteurRecommandation,
)

__all__ = [
    "ExtracteurCV",
    "CompetenceDetectee",
    "MoteurRecommandation",
    "CompetenceEcart",
    "FormationCandidate",
    "FormationRecommandee",
    "MoteurMatching",
    "EquipeProposee",
]
