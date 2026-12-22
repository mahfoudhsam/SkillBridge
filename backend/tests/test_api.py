"""Tests d'API : authentification, autorisations par rôle, et les 3
scénarios de la Phase 5 (CV → profil, métier → écart → formations,
projet → équipe → score)."""

from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.competence import Competence
from tests.conftest import MOT_DE_PASSE, creer_admin, creer_etudiant, entetes

API = "/api/v1"
PDF_EXEMPLE = Path(__file__).parent / "fixtures" / "cv_exemple.pdf"


# --- Authentification et rôles -------------------------------------------------


def test_inscription_puis_connexion(client: TestClient):
    r = client.post(
        f"{API}/auth/register",
        json={"nom": "Lina", "email": "lina@test.tn", "mot_de_passe": MOT_DE_PASSE},
    )
    assert r.status_code == 201
    assert r.json()["role"] == "etudiant"
    assert "mot_de_passe" not in r.text

    h = entetes(client, "lina@test.tn")
    assert client.get(f"{API}/auth/me", headers=h).json()["email"] == "lina@test.tn"


def test_inscription_email_deja_utilise(client: TestClient):
    corps = {"nom": "Lina", "email": "lina@test.tn", "mot_de_passe": MOT_DE_PASSE}
    client.post(f"{API}/auth/register", json=corps)
    assert client.post(f"{API}/auth/register", json=corps).status_code == 409


def test_connexion_refusee_mauvais_mot_de_passe(client: TestClient, db: Session):
    creer_etudiant(db, "Lina")
    r = client.post(f"{API}/auth/login", data={"username": "lina@test.tn", "password": "faux"})
    assert r.status_code == 401


def test_refresh_ne_accepte_pas_un_access_token(client: TestClient, db: Session):
    creer_etudiant(db, "Lina")
    r = client.post(f"{API}/auth/login", data={"username": "lina@test.tn", "password": MOT_DE_PASSE})
    jetons = r.json()
    assert client.post(f"{API}/auth/refresh", json={"refresh_token": jetons["access_token"]}).status_code == 401
    assert client.post(f"{API}/auth/refresh", json={"refresh_token": jetons["refresh_token"]}).status_code == 200


def test_routes_protegees_sans_jeton(client: TestClient):
    assert client.get(f"{API}/profil").status_code == 401
    assert client.get(f"{API}/parcours/ecart").status_code == 401


def test_etudiant_ne_peut_pas_gerer_le_catalogue(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina")
    h = entetes(client, "lina@test.tn")
    assert client.post(f"{API}/competences", headers=h, json={"nom": "Rust"}).status_code == 403


def test_admin_cree_une_competence_mais_n_a_pas_de_profil(client: TestClient, db: Session):
    creer_admin(db)
    h = entetes(client, "admin@test.tn")
    assert client.post(f"{API}/competences", headers=h, json={"nom": "Rust"}).status_code == 201
    assert client.get(f"{API}/profil", headers=h).status_code == 403


# --- Scénario 1 : CV → profil ----------------------------------------------------


def test_import_cv_cree_les_competences_du_profil(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina")
    h = entetes(client, "lina@test.tn")
    with PDF_EXEMPLE.open("rb") as f:
        r = client.post(f"{API}/cv", headers=h, files={"fichier": ("cv.pdf", f, "application/pdf")})
    assert r.status_code == 201, r.text
    corps = r.json()
    noms = {c["nom"] for c in corps["competences_extraites"]}
    assert {"Python", "SQL"} <= noms
    assert all(c["action"] == "ajoutee" for c in corps["competences_extraites"])
    assert {n["competence"]["nom"] for n in corps["profil"]} >= {"Python", "SQL"}
    assert all(n["source"] == "cv" for n in corps["profil"])
    assert client.get(f"{API}/cv", headers=h).status_code == 200


def test_reimport_cv_conserve_les_corrections_manuelles(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina", {"Python": 1})  # niveau saisi à la main
    h = entetes(client, "lina@test.tn")
    with PDF_EXEMPLE.open("rb") as f:
        r = client.post(f"{API}/cv", headers=h, files={"fichier": ("cv.pdf", f, "application/pdf")})
    actions = {c["nom"]: c["action"] for c in r.json()["competences_extraites"]}
    assert actions["Python"] == "conservee_manuel"
    niveaux = {n["competence"]["nom"]: n["niveau"] for n in r.json()["profil"]}
    assert niveaux["Python"] == 1


def test_import_cv_refuse_un_fichier_non_pdf(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina")
    h = entetes(client, "lina@test.tn")
    # Faux PDF : bon type MIME annoncé, mais mauvaise signature.
    r = client.post(f"{API}/cv", headers=h, files={"fichier": ("cv.pdf", b"MZ pas un pdf", "application/pdf")})
    assert r.status_code == 415
    r = client.post(f"{API}/cv", headers=h, files={"fichier": ("cv.txt", b"%PDF-1.4", "text/plain")})
    assert r.status_code == 415


def test_import_cv_refuse_un_fichier_trop_gros(client: TestClient, db: Session, catalogue, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "cv_taille_max_octets", 100)
    creer_etudiant(db, "Lina")
    h = entetes(client, "lina@test.tn")
    r = client.post(
        f"{API}/cv", headers=h, files={"fichier": ("cv.pdf", b"%PDF-" + b"0" * 500, "application/pdf")}
    )
    assert r.status_code == 413


# --- Scénario 2 : métier → écart → formations ------------------------------------


def test_ecart_exige_un_metier_cible(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina")
    h = entetes(client, "lina@test.tn")
    assert client.get(f"{API}/parcours/ecart", headers=h).status_code == 409


def test_ecart_et_formations_recommandees(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Lina", {"Python": 4, "Docker": 2})
    h = entetes(client, "lina@test.tn")
    metiers = client.get(f"{API}/metiers", headers=h).json()
    assert client.put(f"{API}/profil/metier-cible", headers=h, json={"metier_id": metiers[0]["id"]}).status_code == 200

    ecart = client.get(f"{API}/parcours/ecart", headers=h).json()
    statuts = {c["nom"]: c["statut"] for c in ecart["competences"]}
    assert statuts == {"Python": "acquis", "Docker": "a_renforcer", "Kubernetes": "a_acquerir"}
    assert ecart["resume"] == {"acquis": 1, "a_renforcer": 1, "a_acquerir": 1}

    parcours = client.get(f"{API}/parcours/formations?top_n=2", headers=h).json()
    titres = [f["formation"]["titre"] for f in parcours["formations"]]
    assert len(titres) == 2
    assert "Cuisine italienne" not in titres  # la formation hors-sujet est écartée
    scores = [f["score_cosinus"] for f in parcours["formations"]]
    assert scores == sorted(scores, reverse=True)


def test_formations_recommandees_sont_memorisees_sans_doublon(client: TestClient, db: Session, catalogue):
    from app.models.formation import Recommandation

    creer_etudiant(db, "Lina", {"Python": 4})
    h = entetes(client, "lina@test.tn")
    metier_id = client.get(f"{API}/metiers", headers=h).json()[0]["id"]
    client.put(f"{API}/profil/metier-cible", headers=h, json={"metier_id": metier_id})
    client.get(f"{API}/parcours/formations?top_n=2", headers=h)
    client.get(f"{API}/parcours/formations?top_n=2", headers=h)
    assert db.query(Recommandation).count() == 2


# --- Scénario 3 : projet → équipe → score ----------------------------------------


def _creer_projet(client: TestClient, h: dict, catalogue, noms: list[str], taille: int = 3) -> int:
    r = client.post(
        f"{API}/projets",
        headers=h,
        json={
            "titre": "Plateforme PFA",
            "taille_equipe": taille,
            "competence_ids": [catalogue[n].id for n in noms],
        },
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


def test_equipe_suggeree_validee_et_listee(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Karim", {"Backend": 3})  # pilote
    creer_etudiant(db, "Sarra", {"Backend": 4, "DevOps": 3})
    creer_etudiant(db, "Mehdi", {"Interface": 4})
    creer_etudiant(db, "Yasmine", {"Machine learning": 3, "Python": 3})
    creer_etudiant(db, "Absent", {"Interface": 5, "DevOps": 5}, disponible=False)
    h = entetes(client, "karim@test.tn")
    requises = ["Backend", "DevOps", "Interface", "Machine learning", "SQL"]
    projet_id = _creer_projet(client, h, catalogue, requises)

    r = client.post(f"{API}/projets/{projet_id}/equipes/suggerer", headers=h)
    assert r.status_code == 200, r.text
    equipes = r.json()
    meilleure = equipes[0]
    assert meilleure["couverture"] == "4/5"  # « SQL » n'est possédée par personne
    assert {m["nom"] for m in meilleure["membres"]} == {"Sarra", "Mehdi", "Yasmine"}
    manquantes = [c["nom"] for c in meilleure["competences"] if not c["couverte"]]
    assert manquantes == ["SQL"]
    assert "Karim" not in {m["nom"] for m in meilleure["membres"]}  # le pilote n'est pas candidat
    assert "Absent" not in {m["nom"] for m in meilleure["membres"]}  # indisponible
    assert [e["score_couverture"] for e in equipes] == sorted(
        (e["score_couverture"] for e in equipes), reverse=True
    )

    v = client.post(f"{API}/projets/{projet_id}/equipes/{meilleure['equipe_id']}/valider", headers=h)
    assert v.status_code == 200
    liste = client.get(f"{API}/projets/{projet_id}/equipes", headers=h).json()
    assert [e["validee"] for e in liste].count(True) == 1

    # une nouvelle suggestion conserve l'équipe validée
    client.post(f"{API}/projets/{projet_id}/equipes/suggerer", headers=h)
    liste = client.get(f"{API}/projets/{projet_id}/equipes", headers=h).json()
    assert any(e["equipe_id"] == meilleure["equipe_id"] and e["validee"] for e in liste)


def test_suggestion_reservee_au_chef_de_projet(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Karim", {"Backend": 3})
    creer_etudiant(db, "Sarra", {"Backend": 4})
    projet_id = _creer_projet(client, entetes(client, "karim@test.tn"), catalogue, ["Backend"], taille=2)
    h_autre = entetes(client, "sarra@test.tn")
    assert client.post(f"{API}/projets/{projet_id}/equipes/suggerer", headers=h_autre).status_code == 403
    assert client.get(f"{API}/projets/{projet_id}/equipes", headers=h_autre).status_code == 403


def test_suggestion_sans_competences_requises(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Karim")
    h = entetes(client, "karim@test.tn")
    projet_id = _creer_projet(client, h, catalogue, [])
    assert client.post(f"{API}/projets/{projet_id}/equipes/suggerer", headers=h).status_code == 422


def test_suggestion_pas_assez_d_etudiants(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Karim")
    creer_etudiant(db, "Sarra", {"Backend": 4})
    h = entetes(client, "karim@test.tn")
    projet_id = _creer_projet(client, h, catalogue, ["Backend"], taille=3)
    assert client.post(f"{API}/projets/{projet_id}/equipes/suggerer", headers=h).status_code == 409


def test_profil_public_d_un_etudiant(client: TestClient, db: Session, catalogue):
    creer_etudiant(db, "Karim")
    sarra = creer_etudiant(db, "Sarra", {"Backend": 4})
    h = entetes(client, "karim@test.tn")
    r = client.get(f"{API}/etudiants/{sarra.id}", headers=h)
    assert r.status_code == 200
    assert "email" not in r.json()  # le profil public n'expose pas l'email
    assert r.json()["disponible"] is True
    assert r.json()["metier_cible"] is None
    assert r.json()["niveaux_competences"][0]["competence"]["nom"] == "Backend"
