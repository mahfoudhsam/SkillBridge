from pydantic import BaseModel, EmailStr, Field

from app.models.enums import RoleUtilisateur


class InscriptionEtudiant(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    email: EmailStr
    mot_de_passe: str = Field(min_length=8, max_length=72)


class Jeton(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RafraichirJetonRequete(BaseModel):
    refresh_token: str


class UtilisateurMoi(BaseModel):
    id: int
    nom: str
    email: EmailStr
    role: RoleUtilisateur

    model_config = {"from_attributes": True}
