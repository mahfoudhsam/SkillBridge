"""Tests de la logique d'écart et de classement, avec un embedder factice
et déterministe (sac de mots partagés) pour vérifier le classement par
similarité sans télécharger le modèle Sentence-Transformers réel."""

import re

from app.services.moteur_recommandation import (
    STATUT_A_ACQUERIR,
    STATUT_A_RENFORCER,
    STATUT_ACQUIS,
    FormationCandidate,
    MoteurRecommandation,
)


def _tokeniser(texte: str) -> list[str]:
    return re.findall(r"\w+", texte.lower())


def _embedder_sac_de_mots(textes: list[str]) -> list[list[float]]:
    """Vecteur = compte des mots du vocabulaire observé dans `textes` : deux
    textes qui partagent plus de mots obtiennent une similarité cosinus plus
    grande. Déterministe, sans réseau ni modèle."""
    tokens_par_texte = [_tokeniser(texte) for texte in textes]
    vocabulaire = sorted({mot for tokens in tokens_par_texte for mot in tokens})
    return [[tokens.count(mot) for mot in vocabulaire] for tokens in tokens_par_texte]


def test_calculer_ecart_statuts():
    moteur = MoteurRecommandation()
    ecart = moteur.calculer_ecart(
        niveaux_etudiant={"Python": 4, "SQL": 2},
        exigences_metier={"Python": 5, "SQL": 1, "Statistiques": 4},
    )
    par_nom = {c.nom: c for c in ecart}
    assert par_nom["Python"].statut == STATUT_A_RENFORCER  # 4 < 5
    assert par_nom["SQL"].statut == STATUT_ACQUIS  # 2 >= 1
    assert par_nom["Statistiques"].statut == STATUT_A_ACQUERIR  # absent du profil


def test_recommander_formations_classe_par_similarite():
    moteur = MoteurRecommandation(embedder=_embedder_sac_de_mots)
    ecart = moteur.calculer_ecart(
        niveaux_etudiant={"Python": 3},
        exigences_metier={"Statistiques": 4, "Machine learning": 5},
    )

    formations = [
        FormationCandidate(id=1, titre="Statistiques pour la data science", competences=["Statistiques"]),
        FormationCandidate(id=2, titre="Cuisine moléculaire", competences=["Patisserie"]),
        FormationCandidate(
            id=3,
            titre="Machine learning et statistiques appliquées",
            competences=["Machine learning", "Statistiques"],
        ),
    ]

    recommandations = moteur.recommander_formations(ecart, formations, top_n=2)

    assert len(recommandations) == 2
    ids_recommandes = [r.formation_id for r in recommandations]
    assert 2 not in ids_recommandes  # la formation sans rapport est exclue du top 2
    assert ids_recommandes[0] == 3  # la plus proche de l'écart (2 mots communs)
    assert recommandations[0].score_cosinus >= recommandations[1].score_cosinus


def test_recommander_formations_rien_a_recommander_si_tout_acquis():
    moteur = MoteurRecommandation(embedder=_embedder_sac_de_mots)
    ecart = moteur.calculer_ecart(
        niveaux_etudiant={"Python": 5}, exigences_metier={"Python": 4}
    )
    formations = [FormationCandidate(id=1, titre="Python avancé", competences=["Python"])]

    assert moteur.recommander_formations(ecart, formations) == []


def test_embedder_sentence_transformers_reel_est_charge_a_la_demande():
    """Vérifie que l'embedder par défaut est bien celui basé sur
    Sentence-Transformers, sans déclencher son chargement ici (pas de
    réseau dans les tests unitaires)."""
    from app.services.moteur_recommandation import _embedder_sentence_transformers

    moteur = MoteurRecommandation()
    assert moteur._embedder is _embedder_sentence_transformers
