"""Peuple la base avec les données de démo (Phase 2).

Idempotent : peut être relancé sans dupliquer les lignes (recherche par clé
naturelle — nom ou email — avant insertion).

Lancer depuis le conteneur :
    docker compose exec api python -m app.seed.seed
"""

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import (
    CV,
    Administrateur,
    Competence,
    Equipe,
    Etudiant,
    ExigenceMetier,
    Formation,
    Metier,
    NiveauCompetence,
    Projet,
)
from app.seed.data import ADMIN, COMPETENCES, ETUDIANTS, FORMATIONS, METIERS, PROJET_DEMO


def _get_or_create_competence(db: Session, nom: str, categorie: str | None = None) -> Competence:
    comp = db.query(Competence).filter_by(nom=nom).one_or_none()
    if comp is None:
        comp = Competence(nom=nom, categorie=categorie)
        db.add(comp)
        db.flush()
    return comp


def seed_competences(db: Session) -> dict[str, Competence]:
    competences: dict[str, Competence] = {}
    for nom, categorie in COMPETENCES:
        competences[nom] = _get_or_create_competence(db, nom, categorie)
    db.commit()
    print(f"Compétences : {len(competences)} (référentiel)")
    return competences


def seed_metiers(db: Session, competences: dict[str, Competence]) -> dict[str, Metier]:
    metiers: dict[str, Metier] = {}
    for nom, description, exigences in METIERS:
        metier = db.query(Metier).filter_by(nom=nom).one_or_none()
        if metier is None:
            metier = Metier(nom=nom, description=description)
            db.add(metier)
            db.flush()
        metiers[nom] = metier

        existantes = {e.competence_id for e in metier.exigences}
        for nom_competence, niveau_requis in exigences.items():
            competence = competences[nom_competence]
            if competence.id not in existantes:
                db.add(
                    ExigenceMetier(
                        metier_id=metier.id, competence_id=competence.id, niveau_requis=niveau_requis
                    )
                )
    db.commit()
    print(f"Métiers : {len(metiers)}")
    return metiers


def seed_formations(db: Session, competences: dict[str, Competence]) -> None:
    count = 0
    for titre, plateforme, noms_competences in FORMATIONS:
        formation = db.query(Formation).filter_by(titre=titre).one_or_none()
        if formation is None:
            formation = Formation(titre=titre, plateforme=plateforme)
            formation.competences_developpees = [competences[n] for n in noms_competences]
            db.add(formation)
            count += 1
    db.commit()
    print(f"Formations : {count} créées (ou déjà présentes)")


def seed_etudiants_et_admin(
    db: Session, competences: dict[str, Competence], metiers: dict[str, Metier]
) -> dict[str, Etudiant]:
    etudiants: dict[str, Etudiant] = {}

    admin_nom, admin_email, admin_mdp = ADMIN
    if db.query(Administrateur).filter_by(email=admin_email).one_or_none() is None:
        db.add(
            Administrateur(
                nom=admin_nom, email=admin_email, mot_de_passe_hash=hash_password(admin_mdp)
            )
        )

    for nom, email, mdp, metier_cible_nom, niveaux in ETUDIANTS:
        etudiant = db.query(Etudiant).filter_by(email=email).one_or_none()
        if etudiant is None:
            etudiant = Etudiant(
                nom=nom,
                email=email,
                mot_de_passe_hash=hash_password(mdp),
                metier_cible_id=metiers[metier_cible_nom].id if metier_cible_nom else None,
                disponible=True,
            )
            db.add(etudiant)
            db.flush()
        etudiants[email] = etudiant

        existantes = {nc.competence_id for nc in etudiant.niveaux_competences}
        for nom_competence, (niveau, source) in niveaux.items():
            competence = competences[nom_competence]
            if competence.id not in existantes:
                db.add(
                    NiveauCompetence(
                        etudiant_id=etudiant.id,
                        competence_id=competence.id,
                        niveau=niveau,
                        source=source,
                    )
                )
    db.commit()
    print(f"Étudiants : {len(etudiants)} + 1 administrateur")
    return etudiants


def seed_projet_demo(
    db: Session, competences: dict[str, Competence], etudiants: dict[str, Etudiant]
) -> None:
    existant = db.query(Projet).filter_by(titre=PROJET_DEMO["titre"]).one_or_none()
    if existant is not None:
        print("Projet démo : déjà présent, non recréé")
        return

    pilote = etudiants[PROJET_DEMO["pilote_email"]]
    projet = Projet(
        titre=PROJET_DEMO["titre"],
        description=PROJET_DEMO["description"],
        taille_equipe=PROJET_DEMO["taille_equipe"],
        pilote_id=pilote.id,
    )
    projet.competences_requises = [competences[n] for n in PROJET_DEMO["competences_requises"]]
    db.add(projet)
    db.flush()

    equipe = Equipe(
        projet_id=projet.id,
        score_couverture=PROJET_DEMO["score_couverture"],
        validee=False,
    )
    equipe.membres = [etudiants[email] for email in PROJET_DEMO["equipe_membres_emails"]]
    db.add(equipe)
    db.commit()
    print("Projet démo : créé avec équipe proposée (Sarra, Mehdi, Yasmine)")


def run() -> None:
    db = SessionLocal()
    try:
        competences = seed_competences(db)
        metiers = seed_metiers(db, competences)
        seed_formations(db, competences)
        etudiants = seed_etudiants_et_admin(db, competences, metiers)
        seed_projet_demo(db, competences, etudiants)
        print("Seed terminé.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
