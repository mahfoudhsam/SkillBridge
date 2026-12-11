from app.services.moteur_matching import MoteurMatching


def test_score_couverture_partielle():
    moteur = MoteurMatching()
    score, couvertes = moteur.score_couverture(
        competences_requises=["Backend", "DevOps", "Interface"],
        profils={1: {"Backend", "DevOps"}, 2: {"SQL"}},
    )
    assert score == 2 / 3
    assert couvertes == {"Backend", "DevOps"}


def test_score_couverture_sans_exigence_renvoie_1():
    moteur = MoteurMatching()
    score, couvertes = moteur.score_couverture([], {1: {"Backend"}})
    assert score == 1.0
    assert couvertes == set()


def test_proposer_equipes_reproduit_le_scenario_demo():
    """Reproduit le projet démo (Karim) et son équipe proposée (Sarra,
    Mehdi, Yasmine) — Objectif 3 Diapo 8 / écran 4 : couverture 4/5."""
    moteur = MoteurMatching()
    competences_requises = ["Backend", "DevOps", "Interface", "Machine learning", "Présentation orale"]
    candidats = {
        1: {"Backend", "DevOps", "Python", "SQL"},  # Sarra
        2: {"Interface", "Frontend", "React", "JavaScript"},  # Mehdi
        3: {"Python", "MATLAB", "UML", "SQL", "Machine learning"},  # Yasmine
        4: {"Gestion de projet", "Backend", "Agilité / Scrum"},  # Karim (pilote)
    }

    equipes = moteur.proposer_equipes(competences_requises, candidats, taille_equipe=3, nb_equipes=3)

    assert len(equipes) > 0
    meilleure = equipes[0]
    assert set(meilleure.membres) == {1, 2, 3}
    assert meilleure.score_couverture == 4 / 5
    assert set(meilleure.competences_couvertes) == {"Backend", "DevOps", "Interface", "Machine learning"}
    # classées par score décroissant
    assert all(
        equipes[i].score_couverture >= equipes[i + 1].score_couverture for i in range(len(equipes) - 1)
    )


def test_proposer_equipes_taille_minimale_invalide():
    moteur = MoteurMatching()
    try:
        moteur.proposer_equipes(["Backend"], {1: set(), 2: set()}, taille_equipe=1)
    except ValueError as exc:
        assert "deux étudiants" in str(exc)
    else:
        raise AssertionError("ValueError attendue pour une taille d'équipe < 2")


def test_proposer_equipes_pas_assez_de_candidats():
    moteur = MoteurMatching()
    try:
        moteur.proposer_equipes(["Backend"], {1: set()}, taille_equipe=2)
    except ValueError as exc:
        assert "Pas assez" in str(exc)
    else:
        raise AssertionError("ValueError attendue quand il n'y a pas assez de candidats")
