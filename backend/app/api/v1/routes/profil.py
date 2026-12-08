"""Profil de l'étudiant connecté (écrans 1, 5, 7, 13) : consultation, mise à
jour, choix du métier cible, et correction manuelle des compétences (la
source "cv" n'est posée que par ExtracteurCV en Phase 4/5 ; ici la source
est toujours "manuel", conformément à l'écran 7 : "+ Ajouter une compétence",
"-"/"+" pour ajuster, "Supprimer")."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_etudiant, get_db
from app.models.competence import Competence, NiveauCompetence
from app.models.enums import SourceNiveau
from app.models.metier import Metier
from app.models.utilisateur import Etudiant
from app.schemas.competence import NiveauCompetenceCreate, NiveauCompetenceOut, NiveauCompetenceUpdate
from app.schemas.utilisateur import ChoisirMetierCible, EtudiantOut, EtudiantUpdate

router = APIRouter(prefix="/profil", tags=["profil"])


@router.get("", response_model=EtudiantOut)
def obtenir_profil(etudiant: Etudiant = Depends(get_current_etudiant)) -> Etudiant:
    return etudiant


@router.patch("", response_model=EtudiantOut)
def modifier_profil(
    donnees: EtudiantUpdate,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> Etudiant:
    for champ, valeur in donnees.model_dump(exclude_unset=True).items():
        setattr(etudiant, champ, valeur)
    db.commit()
    db.refresh(etudiant)
    return etudiant


@router.put("/metier-cible", response_model=EtudiantOut)
def choisir_metier_cible(
    donnees: ChoisirMetierCible,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> Etudiant:
    if db.get(Metier, donnees.metier_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Métier introuvable")
    etudiant.metier_cible_id = donnees.metier_id
    db.commit()
    db.refresh(etudiant)
    return etudiant


@router.get("/competences", response_model=list[NiveauCompetenceOut])
def lister_mes_competences(
    etudiant: Etudiant = Depends(get_current_etudiant),
) -> list[NiveauCompetence]:
    return etudiant.niveaux_competences


@router.post(
    "/competences", response_model=NiveauCompetenceOut, status_code=status.HTTP_201_CREATED
)
def ajouter_competence(
    donnees: NiveauCompetenceCreate,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> NiveauCompetence:
    if db.get(Competence, donnees.competence_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compétence introuvable")
    existant = (
        db.query(NiveauCompetence)
        .filter_by(etudiant_id=etudiant.id, competence_id=donnees.competence_id)
        .one_or_none()
    )
    if existant is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Cette compétence est déjà dans le profil"
        )
    niveau = NiveauCompetence(
        etudiant_id=etudiant.id,
        competence_id=donnees.competence_id,
        niveau=donnees.niveau,
        source=SourceNiveau.manuel,
    )
    db.add(niveau)
    db.commit()
    db.refresh(niveau)
    return niveau


def _get_niveau_du_profil(db: Session, etudiant: Etudiant, niveau_id: int) -> NiveauCompetence:
    niveau = db.get(NiveauCompetence, niveau_id)
    if niveau is None or niveau.etudiant_id != etudiant.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compétence introuvable")
    return niveau


@router.patch("/competences/{niveau_id}", response_model=NiveauCompetenceOut)
def corriger_competence(
    niveau_id: int,
    donnees: NiveauCompetenceUpdate,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> NiveauCompetence:
    niveau = _get_niveau_du_profil(db, etudiant, niveau_id)
    niveau.niveau = donnees.niveau
    niveau.source = SourceNiveau.manuel
    db.commit()
    db.refresh(niveau)
    return niveau


@router.delete("/competences/{niveau_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer_competence(
    niveau_id: int,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> None:
    niveau = _get_niveau_du_profil(db, etudiant, niveau_id)
    db.delete(niveau)
    db.commit()
