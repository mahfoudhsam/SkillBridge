"""Tests de détection de compétences (logique de niveau) sur du texte brut,
et un test d'intégration qui lit un vrai PDF via pdfplumber. Charge le
pipeline spaCy réel (fr_core_news_md, cf. Dockerfile) : ces tests tournent
dans le conteneur où le modèle est installé."""

from pathlib import Path

import pytest

from app.services.extracteur_cv import ExtracteurCV

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture(scope="module")
def extracteur() -> ExtracteurCV:
    return ExtracteurCV()


def test_competence_absente_non_detectee(extracteur: ExtracteurCV):
    resultats = extracteur.detecter_competences("Je fais du jardinage.", ["Python", "SQL"])
    assert resultats == []


def test_niveau_par_defaut_sans_mot_cle(extracteur: ExtracteurCV):
    resultats = extracteur.detecter_competences("J'ai utilisé Python pour ce projet.", ["Python"])
    assert len(resultats) == 1
    assert resultats[0].nom == "Python"
    assert resultats[0].niveau == 3
    assert resultats[0].occurrences == 1


def test_mot_cle_expert_releve_le_niveau(extracteur: ExtracteurCV):
    resultats = extracteur.detecter_competences(
        "Expert en Python depuis 5 ans, maîtrise du langage.", ["Python"]
    )
    assert resultats[0].niveau == 5


def test_mot_cle_debutant_abaisse_le_niveau(extracteur: ExtracteurCV):
    resultats = extracteur.detecter_competences(
        "Notions de base en SQL acquises lors d'un cours d'initiation.", ["SQL"]
    )
    assert resultats[0].niveau == 2


def test_mentions_repetees_sans_mot_cle_donnent_un_bonus(extracteur: ExtracteurCV):
    texte = "Python, Python, Python : utilisé dans trois projets différents en Python."
    resultats = extracteur.detecter_competences(texte, ["Python"])
    assert resultats[0].occurrences >= 3
    assert resultats[0].niveau == 4  # 3 (défaut) + 1 (bonus répétition), sans mot-clé


def test_competence_anglaise_detectee_directement(extracteur: ExtracteurCV):
    """Les termes anglais sont reconnus par correspondance directe sur le
    référentiel, sans second modèle spaCy anglais (docs/HYPOTHESES.md §3)."""
    resultats = extracteur.detecter_competences(
        "Solid background in Machine Learning and DevOps practices.",
        ["Machine learning", "DevOps"],
    )
    noms = {r.nom for r in resultats}
    assert noms == {"Machine learning", "DevOps"}


def test_extraire_texte_depuis_un_pdf_reel(extracteur: ExtracteurCV):
    chemin_pdf = FIXTURES / "cv_exemple.pdf"
    texte = extracteur.extraire_texte(str(chemin_pdf))
    assert "Python" in texte
    assert "SQL" in texte


def test_analyser_pdf_bout_en_bout(extracteur: ExtracteurCV):
    chemin_pdf = FIXTURES / "cv_exemple.pdf"
    referentiel = ["Python", "SQL", "Machine learning", "Gestion de projet"]
    resultats = extracteur.analyser(str(chemin_pdf), referentiel)
    noms = {r.nom for r in resultats}
    assert "Python" in noms
    assert "SQL" in noms


def test_competence_courte_ne_matche_pas_dans_un_autre_mot(extracteur: ExtracteurCV):
    resultats = extracteur.detecter_competences("Développement avec React et Google Cloud.", ["R", "Go"])
    assert resultats == []


def test_mot_cle_ne_se_declenche_pas_dans_un_mot_plus_long(extracteur: ExtracteurCV):
    """"base" ne doit plus abaisser le niveau dans "base de données"."""
    resultats = extracteur.detecter_competences("Administration d'une base de données SQL.", ["SQL"])
    assert resultats[0].niveau == 3
