"""Schémas des 3 scénarios (CV → profil, métier → écart → formations,
projet → équipe → score)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas.competence import NiveauCompetenceOut
from app.schemas.formation import FormationOut

# --- Scénario 1 : CV → profil (écrans 12, 7) -------------------------------

ActionCV = Literal["ajoutee", "mise_a_jour", "conservee_manuel"]


class CompetenceExtraiteOut(BaseModel):
    nom: str
    niveau: int
    occurrences: int
    action: ActionCV


class CVAnalyseOut(BaseModel):
    importe_le: datetime
    nb_competences_detectees: int
    competences_extraites: list[CompetenceExtraiteOut]
    profil: list[NiveauCompetenceOut]


class CVInfoOut(BaseModel):
    importe_le: datetime
    taille_texte: int


# --- Scénario 2 : métier → écart → formations (écrans 2, 3, 13) ---------------

StatutEcart = Literal["acquis", "a_renforcer", "a_acquerir"]


class EcartCompetenceOut(BaseModel):
    nom: str
    niveau_etudiant: int
    niveau_requis: int
    statut: StatutEcart


class ResumeEcartOut(BaseModel):
    acquis: int
    a_renforcer: int
    a_acquerir: int


class EcartOut(BaseModel):
    metier_id: int
    metier_nom: str
    competences: list[EcartCompetenceOut]
    resume: ResumeEcartOut


class FormationRecommandeeOut(BaseModel):
    formation: FormationOut
    score_cosinus: float


class ParcoursOut(BaseModel):
    ecart: EcartOut
    formations: list[FormationRecommandeeOut]


# --- Scénario 3 : projet → équipe → score (écrans 4, 6) -----------------------


class MembreSuggereOut(BaseModel):
    id: int
    nom: str
    competences_apportees: list[str]


class CouvertureCompetenceOut(BaseModel):
    nom: str
    couverte: bool
    couverte_par: list[str]


class EquipeSuggereeOut(BaseModel):
    equipe_id: int
    validee: bool
    score_couverture: float
    couverture: str  # ex. "4/5" (écran 4)
    membres: list[MembreSuggereOut]
    competences: list[CouvertureCompetenceOut]
