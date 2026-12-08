from pydantic import BaseModel, Field

from app.models.enums import SourceNiveau


class CompetenceOut(BaseModel):
    id: int
    nom: str
    categorie: str | None = None

    model_config = {"from_attributes": True}


class CompetenceCreate(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    categorie: str | None = Field(default=None, max_length=80)


class CompetenceUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=1, max_length=120)
    categorie: str | None = Field(default=None, max_length=80)


class NiveauCompetenceOut(BaseModel):
    id: int
    competence: CompetenceOut
    niveau: int
    source: SourceNiveau

    model_config = {"from_attributes": True}


class NiveauCompetenceCreate(BaseModel):
    competence_id: int
    niveau: int = Field(ge=0, le=5)


class NiveauCompetenceUpdate(BaseModel):
    niveau: int = Field(ge=0, le=5)
