from pydantic import BaseModel, Field

from app.schemas.competence import NiveauCompetenceOut
from app.schemas.metier import MetierOut


class EtudiantOut(BaseModel):
    id: int
    nom: str
    email: str
    disponible: bool
    metier_cible: MetierOut | None = None
    niveaux_competences: list[NiveauCompetenceOut] = []

    model_config = {"from_attributes": True}


class MetierPublicOut(BaseModel):
    """Objectif affiché sur le profil public : nom du métier uniquement
    (sans exigences)."""

    id: int
    nom: str

    model_config = {"from_attributes": True}


class EtudiantPublicOut(BaseModel):
    """Profil public d'un étudiant, consulté depuis une équipe proposée
    (écran 6 : "Profil d'un étudiant")."""

    id: int
    nom: str
    disponible: bool
    metier_cible: MetierPublicOut | None = None
    niveaux_competences: list[NiveauCompetenceOut] = []

    model_config = {"from_attributes": True}


class EtudiantUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=1, max_length=120)
    disponible: bool | None = None


class ChoisirMetierCible(BaseModel):
    metier_id: int
