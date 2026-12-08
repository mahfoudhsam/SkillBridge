from pydantic import BaseModel, Field

from app.schemas.competence import CompetenceOut


class ExigenceMetierOut(BaseModel):
    competence: CompetenceOut
    niveau_requis: int

    model_config = {"from_attributes": True}


class ExigenceMetierCreate(BaseModel):
    competence_id: int
    niveau_requis: int = Field(ge=1, le=5)


class MetierOut(BaseModel):
    id: int
    nom: str
    description: str | None = None
    exigences: list[ExigenceMetierOut] = []

    model_config = {"from_attributes": True}


class MetierCreate(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    description: str | None = None
    exigences: list[ExigenceMetierCreate] = []


class MetierUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = None
