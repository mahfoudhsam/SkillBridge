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


class EtudiantPublicOut(BaseModel):
    """Profil public d'un étudiant, consulté depuis une équipe proposée
    (écran 6 : "Profil d'un étudiant")."""

    id: int
    nom: str
    niveaux_competences: list[NiveauCompetenceOut] = []

    model_config = {"from_attributes": True}


class EtudiantUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=1, max_length=120)
    disponible: bool | None = None


class ChoisirMetierCible(BaseModel):
    metier_id: int
