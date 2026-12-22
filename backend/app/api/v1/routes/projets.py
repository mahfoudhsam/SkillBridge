"""Projets PFA (écrans 10, 11) : création et consultation par le chef de
projet (tout Etudiant qui crée un Projet en devient le pilote — "chef de
projet" est un rôle, pas une classe, voir docs/HYPOTHESES.md §1).

Scénario 3 — projet → équipe → score : création du projet et de ses
compétences requises, matching (MoteurMatching) sur les étudiants
disponibles, équipes classées par couverture, validation optionnelle."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_etudiant, get_current_user, get_db
from app.api.v1.providers import get_moteur_matching
from app.models.competence import Competence
from app.models.projet import Equipe, Projet
from app.models.utilisateur import Etudiant, Utilisateur
from app.schemas.analyse import (
    CouvertureCompetenceOut,
    EquipeSuggereeOut,
    MembreSuggereOut,
)
from app.schemas.projet import ProjetCreate, ProjetOut
from app.services import MoteurMatching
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

    # Une seule équipe validée par projet.
    for autre in projet.equipes:
        autre.validee = autre.id == equipe.id
    db.commit()
    db.refresh(projet)
    return projet


def _niveaux_en_noms(etudiant: Etudiant) -> set[str]:
    """Compétences réellement possédées (niveau ≥ 1) d'un étudiant."""
    return {n.competence.nom for n in etudiant.niveaux_competences if n.niveau >= 1}


def _equipe_vers_sortie(
    equipe: Equipe, requises: list[str], moteur: MoteurMatching
) -> EquipeSuggereeOut:
    """Détail d'une équipe pour l'écran 4 : couverture « 4/5 », membres et,
    pour chaque compétence requise, qui la couvre."""
    profils = {m.id: _niveaux_en_noms(m) for m in equipe.membres}
    score, couvertes = moteur.score_couverture(requises, profils)
    return EquipeSuggereeOut(
        equipe_id=equipe.id,
        validee=equipe.validee,
        score_couverture=round(score, 4),
        couverture=f"{len(couvertes)}/{len(set(requises))}",
        membres=[
            MembreSuggereOut(
                id=m.id,
                nom=m.nom,
                competences_apportees=sorted(profils[m.id] & set(requises)),
            )
            for m in equipe.membres
        ],
        competences=[
            CouvertureCompetenceOut(
                nom=nom,
                couverte=nom in couvertes,
                couverte_par=[m.nom for m in equipe.membres if nom in profils[m.id]],
            )
            for nom in requises
        ],
    )


@router.post("/projets/{projet_id}/equipes/suggerer", response_model=list[EquipeSuggereeOut])
def suggerer_equipes(
    projet_id: int,
    nb_equipes: int = Query(default=3, ge=1, le=10),
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
    moteur: MoteurMatching = Depends(get_moteur_matching),
) -> list[EquipeSuggereeOut]:
    """Écran 4 « Équipe proposée » : équipes classées par couverture
    décroissante. Candidats : étudiants disponibles, hors pilote. Les
    équipes déjà validées sont conservées ; les autres sont remplacées."""
    projet = _get_projet_ou_404(db, projet_id)
    _verifier_pilote(projet, etudiant)

    requises = [c.nom for c in projet.competences_requises]
    if not requises:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Ajoutez des compétences requises au projet avant de composer une équipe",
        )

    candidats_db = (
        db.query(Etudiant).filter(Etudiant.disponible.is_(True), Etudiant.id != projet.pilote_id).all()
    )
    par_id = {e.id: e for e in candidats_db}
    candidats = {e.id: _niveaux_en_noms(e) for e in candidats_db}
    if len(candidats) < projet.taille_equipe:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Pas assez d'étudiants disponibles pour cette taille d'équipe",
        )

    propositions = moteur.proposer_equipes(
        requises, candidats, taille_equipe=projet.taille_equipe, nb_equipes=nb_equipes
    )

    for ancienne in [e for e in projet.equipes if not e.validee]:
        db.delete(ancienne)
    nouvelles: list[Equipe] = []
    for prop in propositions:
        equipe = Equipe(
            projet=projet,
            score_couverture=prop.score_couverture,
            membres=[par_id[i] for i in prop.membres],
        )
        db.add(equipe)
        nouvelles.append(equipe)
    db.commit()

    return [_equipe_vers_sortie(e, requises, moteur) for e in nouvelles]


@router.get("/projets/{projet_id}/equipes", response_model=list[EquipeSuggereeOut])
def lister_equipes(
    projet_id: int,
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
    moteur: MoteurMatching = Depends(get_moteur_matching),
) -> list[EquipeSuggereeOut]:
    projet = _get_projet_ou_404(db, projet_id)
    _verifier_pilote(projet, etudiant)
    requises = [c.nom for c in projet.competences_requises]
    equipes = sorted(projet.equipes, key=lambda e: e.score_couverture, reverse=True)
    return [_equipe_vers_sortie(e, requises, moteur) for e in equipes]


@router.get("/etudiants/{etudiant_id}", response_model=EtudiantPublicOut)
def obtenir_profil_public(
    etudiant_id: int, db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> Etudiant:
    """Écran 6 : "Profil d'un étudiant", consulté depuis une équipe proposée."""
    etudiant = db.get(Etudiant, etudiant_id)
    if etudiant is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Étudiant introuvable")
    return etudiant
