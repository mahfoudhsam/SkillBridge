"""Scénario 2 — métier → écart → formations (écrans 2, 3, 13).

Flux : profil + exigences du métier cible → écart (acquis / à renforcer /
à acquérir) → vectorisation + cosinus → top N formations → affichage de
l'écart et du parcours."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_etudiant, get_db
from app.api.v1.providers import get_moteur_recommandation
from app.models.formation import Formation, Recommandation
from app.models.utilisateur import Etudiant
from app.schemas.analyse import (
    EcartCompetenceOut,
    EcartOut,
    FormationRecommandeeOut,
    ParcoursOut,
    ResumeEcartOut,
)
from app.services import CompetenceEcart, FormationCandidate, MoteurRecommandation

router = APIRouter(prefix="/parcours", tags=["parcours"])


def _calculer_ecart(etudiant: Etudiant, moteur: MoteurRecommandation) -> tuple[EcartOut, list[CompetenceEcart]]:
    metier = etudiant.metier_cible
    if metier is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Choisissez d'abord un métier cible"
        )
    niveaux = {n.competence.nom: n.niveau for n in etudiant.niveaux_competences}
    exigences = {e.competence.nom: e.niveau_requis for e in metier.exigences}
    ecart = moteur.calculer_ecart(niveaux, exigences)
    comptes = {s: sum(1 for c in ecart if c.statut == s) for s in ("acquis", "a_renforcer", "a_acquerir")}
    sortie = EcartOut(
        metier_id=metier.id,
        metier_nom=metier.nom,
        competences=[
            EcartCompetenceOut(
                nom=c.nom,
                niveau_etudiant=c.niveau_etudiant,
                niveau_requis=c.niveau_requis,
                statut=c.statut,  # type: ignore[arg-type]
            )
            for c in ecart
        ],
        resume=ResumeEcartOut(**comptes),
    )
    return sortie, ecart


@router.get("/ecart", response_model=EcartOut)
def obtenir_ecart(
    etudiant: Etudiant = Depends(get_current_etudiant),
    moteur: MoteurRecommandation = Depends(get_moteur_recommandation),
) -> EcartOut:
    """Écran 2 « Mon parcours » : écart de compétences vis-à-vis du métier cible."""
    return _calculer_ecart(etudiant, moteur)[0]


@router.get("/formations", response_model=ParcoursOut)
def formations_recommandees(
    top_n: int = Query(default=5, ge=1, le=20),
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
    moteur: MoteurRecommandation = Depends(get_moteur_recommandation),
) -> ParcoursOut:
    """Écran 3 « Formations recommandées » : écart + top N formations avec
    leur score cosinus. Les recommandations sont mémorisées (classe
    Recommandation) en remplaçant les précédentes de l'étudiant."""
    ecart_out, ecart = _calculer_ecart(etudiant, moteur)

    formations = db.query(Formation).all()
    par_id = {f.id: f for f in formations}
    candidates = [
        FormationCandidate(f.id, f.titre, [c.nom for c in f.competences_developpees])
        for f in formations
    ]
    recommandees = moteur.recommander_formations(ecart, candidates, top_n=top_n)

    db.query(Recommandation).filter_by(etudiant_id=etudiant.id).delete()
    for r in recommandees:
        db.add(
            Recommandation(
                etudiant_id=etudiant.id, formation_id=r.formation_id, score_cosinus=r.score_cosinus
            )
        )
    db.commit()

    return ParcoursOut(
        ecart=ecart_out,
        formations=[
            FormationRecommandeeOut(
                formation=par_id[r.formation_id],  # type: ignore[arg-type]
                score_cosinus=round(r.score_cosinus, 4),
            )
            for r in recommandees
        ],
    )
