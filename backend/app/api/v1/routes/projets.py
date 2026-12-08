"""Projets PFA (écrans 10, 11) : création et consultation par le chef de
projet (tout Etudiant qui crée un Projet en devient le pilote — "chef de
projet" est un rôle, pas une classe, voir docs/HYPOTHESES.md §1). La
génération de l'équipe suggérée par MoteurMatching arrive en Phase 5 ; ici,
on gère la création du projet et la validation d'une équipe déjà proposée
(ex. celle du seed)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_etudiant, get_current_user, get_db
from app.models.competence import Competence
from app.models.projet import Equipe, Projet
from app.models.utilisateur import Etudiant, Utilisateur
from app.schemas.projet import ProjetCreate, ProjetOut
from app.schemas.utilisateur import EtudiantPublicOut

router = APIRouter(tags=["projets"])


def _get_projet_ou_404(db: Session, projet_id: int) -> Projet:
    projet = db.get(Projet, projet_id)
    if projet is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Projet introuvable")
    return projet


def _verifier_pilote(projet: Projet, etudiant: Etudiant) -> None:
    if projet.pilote_id != etudiant.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seul le chef de projet (pilote) peut effectuer cette action",
        )


@router.post("/projets", response_model=ProjetOut, status_code=status.HTTP_201_CREATED)
def creer_projet(
    donnees: ProjetCreate,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> Projet:
    projet = Projet(
        titre=donnees.titre,
        description=donnees.description,
        taille_equipe=donnees.taille_equipe,
        pilote_id=etudiant.id,
    )
    if donnees.competence_ids:
        projet.competences_requises = (
            db.query(Competence).filter(Competence.id.in_(donnees.competence_ids)).all()
        )
    db.add(projet)
    db.commit()
    db.refresh(projet)
    return projet


@router.get("/projets/moi", response_model=list[ProjetOut])
def mes_projets(
    etudiant: Etudiant = Depends(get_current_etudiant), db: Session = Depends(get_db)
) -> list[Projet]:
    """Écran 10 "Mes projets" : les projets que l'étudiant pilote."""
    return db.query(Projet).filter_by(pilote_id=etudiant.id).order_by(Projet.cree_le.desc()).all()


@router.get("/projets/{projet_id}", response_model=ProjetOut)
def obtenir_projet(
    projet_id: int,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> Projet:
    projet = _get_projet_ou_404(db, projet_id)
    _verifier_pilote(projet, etudiant)
    return projet


@router.post(
    "/projets/{projet_id}/equipes/{equipe_id}/valider",
    response_model=ProjetOut,
)
def valider_equipe(
    projet_id: int,
    equipe_id: int,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
) -> Projet:
    """Écran 4 : "Valider cette équipe" (bloc opt, Objectif 3 Diapo 8)."""
    projet = _get_projet_ou_404(db, projet_id)
    _verifier_pilote(projet, etudiant)

    equipe = db.get(Equipe, equipe_id)
    if equipe is None or equipe.projet_id != projet.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Équipe introuvable")

    equipe.validee = True
    db.commit()
    db.refresh(projet)
    return projet


@router.get("/etudiants/{etudiant_id}", response_model=EtudiantPublicOut)
def obtenir_profil_public(
    etudiant_id: int, db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> Etudiant:
    """Écran 6 : "Profil d'un étudiant", consulté depuis une équipe proposée."""
    etudiant = db.get(Etudiant, etudiant_id)
    if etudiant is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Étudiant introuvable")
    return etudiant
