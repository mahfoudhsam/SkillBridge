"""Catalogue (compétences, métiers, formations) : lecture ouverte à tout
utilisateur authentifié, écriture réservée à l'Administrateur (voir
docs/HYPOTHESES.md §5 : pas d'écran mobile dédié, gestion via Swagger)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_administrateur, get_current_user, get_db
from app.models.competence import Competence
from app.models.formation import Formation
from app.models.metier import ExigenceMetier, Metier
from app.models.utilisateur import Administrateur, Utilisateur
from app.schemas.competence import CompetenceCreate, CompetenceOut, CompetenceUpdate
from app.schemas.formation import FormationCreate, FormationOut, FormationUpdate
from app.schemas.metier import MetierCreate, MetierOut, MetierUpdate

router = APIRouter(tags=["catalogue"])


def _get_or_404(db: Session, model, id_: int):
    obj = db.get(model, id_)
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ressource introuvable")
    return obj


# --- Compétences ---------------------------------------------------------


@router.get("/competences", response_model=list[CompetenceOut])
def lister_competences(
    db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> list[Competence]:
    return db.query(Competence).order_by(Competence.nom).all()


@router.post("/competences", response_model=CompetenceOut, status_code=status.HTTP_201_CREATED)
def creer_competence(
    donnees: CompetenceCreate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Competence:
    if db.query(Competence).filter_by(nom=donnees.nom).one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cette compétence existe déjà")
    competence = Competence(**donnees.model_dump())
    db.add(competence)
    db.commit()
    db.refresh(competence)
    return competence


@router.patch("/competences/{competence_id}", response_model=CompetenceOut)
def modifier_competence(
    competence_id: int,
    donnees: CompetenceUpdate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Competence:
    competence = _get_or_404(db, Competence, competence_id)
    for champ, valeur in donnees.model_dump(exclude_unset=True).items():
        setattr(competence, champ, valeur)
    db.commit()
    db.refresh(competence)
    return competence


@router.delete("/competences/{competence_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer_competence(
    competence_id: int,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> None:
    competence = _get_or_404(db, Competence, competence_id)
    db.delete(competence)
    db.commit()


# --- Métiers ---------------------------------------------------------------


@router.get("/metiers", response_model=list[MetierOut])
def lister_metiers(
    db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> list[Metier]:
    return db.query(Metier).order_by(Metier.nom).all()


@router.get("/metiers/{metier_id}", response_model=MetierOut)
def obtenir_metier(
    metier_id: int, db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> Metier:
    return _get_or_404(db, Metier, metier_id)


@router.post("/metiers", response_model=MetierOut, status_code=status.HTTP_201_CREATED)
def creer_metier(
    donnees: MetierCreate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Metier:
    if db.query(Metier).filter_by(nom=donnees.nom).one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ce métier existe déjà")
    metier = Metier(nom=donnees.nom, description=donnees.description)
    db.add(metier)
    db.flush()
    for exigence in donnees.exigences:
        _get_or_404(db, Competence, exigence.competence_id)
        db.add(
            ExigenceMetier(
                metier_id=metier.id,
                competence_id=exigence.competence_id,
                niveau_requis=exigence.niveau_requis,
            )
        )
    db.commit()
    db.refresh(metier)
    return metier


@router.patch("/metiers/{metier_id}", response_model=MetierOut)
def modifier_metier(
    metier_id: int,
    donnees: MetierUpdate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Metier:
    metier = _get_or_404(db, Metier, metier_id)
    for champ, valeur in donnees.model_dump(exclude_unset=True).items():
        setattr(metier, champ, valeur)
    db.commit()
    db.refresh(metier)
    return metier


@router.delete("/metiers/{metier_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer_metier(
    metier_id: int,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> None:
    metier = _get_or_404(db, Metier, metier_id)
    db.delete(metier)
    db.commit()


# --- Formations --------------------------------------------------------------


@router.get("/formations", response_model=list[FormationOut])
def lister_formations(
    db: Session = Depends(get_db), _: Utilisateur = Depends(get_current_user)
) -> list[Formation]:
    return db.query(Formation).order_by(Formation.titre).all()


@router.post("/formations", response_model=FormationOut, status_code=status.HTTP_201_CREATED)
def creer_formation(
    donnees: FormationCreate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Formation:
    formation = Formation(
        titre=donnees.titre,
        plateforme=donnees.plateforme,
        url=donnees.url,
        description=donnees.description,
    )
    if donnees.competence_ids:
        formation.competences_developpees = (
            db.query(Competence).filter(Competence.id.in_(donnees.competence_ids)).all()
        )
    db.add(formation)
    db.commit()
    db.refresh(formation)
    return formation


@router.patch("/formations/{formation_id}", response_model=FormationOut)
def modifier_formation(
    formation_id: int,
    donnees: FormationUpdate,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> Formation:
    formation = _get_or_404(db, Formation, formation_id)
    champs = donnees.model_dump(exclude_unset=True, exclude={"competence_ids"})
    for champ, valeur in champs.items():
        setattr(formation, champ, valeur)
    if donnees.competence_ids is not None:
        formation.competences_developpees = (
            db.query(Competence).filter(Competence.id.in_(donnees.competence_ids)).all()
        )
    db.commit()
    db.refresh(formation)
    return formation


@router.delete("/formations/{formation_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer_formation(
    formation_id: int,
    db: Session = Depends(get_db),
    _: Administrateur = Depends(get_current_administrateur),
) -> None:
    formation = _get_or_404(db, Formation, formation_id)
    db.delete(formation)
    db.commit()
