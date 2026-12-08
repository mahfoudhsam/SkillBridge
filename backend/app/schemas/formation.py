from pydantic import BaseModel, Field

from app.schemas.competence import CompetenceOut


class FormationOut(BaseModel):
    id: int
    titre: str
    plateforme: str
    url: str | None = None
    description: str | None = None
    competences_developpees: list[CompetenceOut] = []

    model_config = {"from_attributes": True}


class FormationCreate(BaseModel):
    titre: str = Field(min_length=1, max_length=200)
    plateforme: str = Field(min_length=1, max_length=80)
    url: str | None = Field(default=None, max_length=500)
    description: str | None = None
    competence_ids: list[int] = []


class FormationUpdate(BaseModel):
    titre: str | None = Field(default=None, min_length=1, max_length=200)
    plateforme: str | None = Field(default=None, min_length=1, max_length=80)
    url: str | None = Field(default=None, max_length=500)
    description: str | None = None
    competence_ids: list[int] | None = None
