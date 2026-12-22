"""Scénario 1 — CV → profil (écran 12 « Importer mon CV », écran 7).

Flux : upload → validation → stockage → ExtracteurCV → sauvegarde → profil.
Extraction imparfaite → l'étudiant corrige via PATCH /profil/competences/{id}
(bloc `alt` du diagramme de séquence). Les compétences saisies à la main
ne sont jamais écrasées par une ré-extraction."""

from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_etudiant, get_db
from app.api.v1.providers import get_extracteur_cv
from app.core.config import settings
from app.models.competence import Competence, NiveauCompetence
from app.models.cv import CV
from app.models.enums import SourceNiveau
from app.models.utilisateur import Etudiant
from app.schemas.analyse import CompetenceExtraiteOut, CVAnalyseOut, CVInfoOut
from app.services import ExtracteurCV

router = APIRouter(prefix="/cv", tags=["cv"])

TYPES_ACCEPTES = {"application/pdf", "application/x-pdf", "application/octet-stream"}


def _lire_pdf_valide(fichier: UploadFile) -> bytes:
    """Validation côté serveur : type MIME annoncé, taille maximale et
    signature réelle du fichier (« %PDF- »), le MIME seul étant falsifiable."""
    if fichier.content_type not in TYPES_ACCEPTES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Seuls les fichiers PDF sont acceptés"
        )
    contenu = fichier.file.read(settings.cv_taille_max_octets + 1)
    if len(contenu) > settings.cv_taille_max_octets:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Fichier trop volumineux (max {settings.cv_taille_max_octets // (1024 * 1024)} Mo)",
        )
    if not contenu.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Le fichier n'est pas un PDF valide"
        )
    return contenu


def _chemin_cv(etudiant_id: int) -> Path:
    # Nom dérivé de l'identifiant, jamais du nom envoyé par le client
    # (évite toute traversée de répertoire).
    return Path(settings.upload_dir) / "cv" / f"{etudiant_id}.pdf"


@router.post("", response_model=CVAnalyseOut, status_code=status.HTTP_201_CREATED)
def importer_cv(
    fichier: UploadFile = File(...),
    etudiant: Etudiant = Depends(get_current_etudiant),
    db: Session = Depends(get_db),
    extracteur: ExtracteurCV = Depends(get_extracteur_cv),
) -> CVAnalyseOut:
    contenu = _lire_pdf_valide(fichier)

    chemin = _chemin_cv(etudiant.id)
    chemin.parent.mkdir(parents=True, exist_ok=True)
    chemin.write_bytes(contenu)

    referentiel = {c.nom: c for c in db.query(Competence).all()}
    try:
        texte = extracteur.extraire_texte(str(chemin))
        detectees = extracteur.detecter_competences(texte, list(referentiel))
    except Exception:  # noqa: BLE001 — pdfplumber peut lever des erreurs variées
        chemin.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Impossible de lire ce PDF"
        ) from None

    cv = db.query(CV).filter_by(etudiant_id=etudiant.id).one_or_none()
    if cv is None:
        cv = CV(etudiant_id=etudiant.id, chemin_fichier=str(chemin), texte_extrait=texte)
        db.add(cv)
    else:
        cv.chemin_fichier = str(chemin)
        cv.texte_extrait = texte

    existants = {n.competence_id: n for n in etudiant.niveaux_competences}
    extraites: list[CompetenceExtraiteOut] = []
    for d in detectees:
        competence = referentiel[d.nom]
        existant = existants.get(competence.id)
        if existant is None:
            db.add(
                NiveauCompetence(
                    etudiant_id=etudiant.id,
                    competence_id=competence.id,
                    niveau=d.niveau,
                    source=SourceNiveau.cv,
                )
            )
            action = "ajoutee"
        elif existant.source == SourceNiveau.manuel:
            action = "conservee_manuel"
        else:
            existant.niveau = d.niveau
            action = "mise_a_jour"
        extraites.append(
            CompetenceExtraiteOut(nom=d.nom, niveau=d.niveau, occurrences=d.occurrences, action=action)
        )

    db.commit()
    db.refresh(etudiant)
    db.refresh(cv)
    return CVAnalyseOut(
        importe_le=cv.importe_le,
        nb_competences_detectees=len(extraites),
        competences_extraites=extraites,
        profil=etudiant.niveaux_competences,  # type: ignore[arg-type]
    )


@router.get("", response_model=CVInfoOut)
def infos_cv(
    etudiant: Etudiant = Depends(get_current_etudiant),
) -> CVInfoOut:
    """Écran 5 « Profil à compléter » : savoir si un CV a déjà été importé."""
    if etudiant.cv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Aucun CV importé")
    return CVInfoOut(importe_le=etudiant.cv.importe_le, taille_texte=len(etudiant.cv.texte_extrait or ""))
