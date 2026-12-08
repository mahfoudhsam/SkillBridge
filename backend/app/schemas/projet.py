from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.competence import CompetenceOut


class MembreEquipeOut(BaseModel):
    id: int
    nom: str

    model_config = {"from_attributes": True}


class EquipeOut(BaseModel):
    id: int
    score_couverture: float
    validee: bool
    cree_le: datetime
    membres: list[MembreEquipeOut] = []

    model_config = {"from_attributes": True}


class ProjetOut(BaseModel):
    id: int
    titre: str
    description: str | None = None
    taille_equipe: int
    pilote_id: int
    competences_requises: list[CompetenceOut] = []
    equipes: list[EquipeOut] = []

    model_config = {"from_attributes": True}


class ProjetCreate(BaseModel):
    titre: str = Field(min_length=1, max_length=200)
    description: str | None = None
    taille_equipe: int = Field(default=3, ge=2)
    competence_ids: list[int] = []
