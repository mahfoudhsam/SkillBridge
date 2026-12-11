"""MoteurRecommandation : écart de compétences étudiant/métier, puis
classement des formations par similarité cosinus (content-based) sur des
embeddings Sentence-Transformers multilingues.

L'embedder est injectable (voir `Embedder`) : les tests unitaires peuvent
passer un embedder déterministe et sans réseau pour vérifier la logique de
classement sans télécharger le modèle réel (~470 Mo, voir
docs/HYPOTHESES.md §2 : paraphrase-multilingual-MiniLM-L12-v2)."""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from functools import lru_cache

import numpy as np

Embedder = Callable[[list[str]], Sequence[Sequence[float]]]

MODELE_PAR_DEFAUT = "paraphrase-multilingual-MiniLM-L12-v2"

STATUT_ACQUIS = "acquis"
STATUT_A_RENFORCER = "a_renforcer"
STATUT_A_ACQUERIR = "a_acquerir"


@lru_cache(maxsize=1)
def _charger_modele_defaut():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(MODELE_PAR_DEFAUT)


def _embedder_sentence_transformers(textes: list[str]) -> Sequence[Sequence[float]]:
    modele = _charger_modele_defaut()
    return modele.encode(textes, normalize_embeddings=True)


@dataclass
class CompetenceEcart:
    nom: str
    niveau_etudiant: int
    niveau_requis: int
    statut: str


@dataclass
class FormationCandidate:
    id: int
    titre: str
    competences: list[str]


@dataclass
class FormationRecommandee:
    formation_id: int
    titre: str
    score_cosinus: float


class MoteurRecommandation:
    def __init__(self, embedder: Embedder | None = None):
        self._embedder = embedder or _embedder_sentence_transformers

    def calculer_ecart(
        self, niveaux_etudiant: dict[str, int], exigences_metier: dict[str, int]
    ) -> list[CompetenceEcart]:
        """Compare le profil de l'étudiant aux exigences du métier visé.
        Statuts repris tels quels des maquettes (écran 2) : "Acquis" si le
        niveau atteint ou dépasse l'exigence, "À renforcer" si un niveau
        existe mais est insuffisant, "À acquérir" si la compétence est
        absente du profil."""
        ecart = []
        for nom, niveau_requis in exigences_metier.items():
            niveau_etudiant = niveaux_etudiant.get(nom, 0)
            if niveau_etudiant >= niveau_requis:
                statut = STATUT_ACQUIS
            elif niveau_etudiant > 0:
                statut = STATUT_A_RENFORCER
            else:
                statut = STATUT_A_ACQUERIR
            ecart.append(CompetenceEcart(nom, niveau_etudiant, niveau_requis, statut))
        return ecart

    def recommander_formations(
        self,
        ecart: list[CompetenceEcart],
        formations: list[FormationCandidate],
        top_n: int = 5,
    ) -> list[FormationRecommandee]:
        """Vectorise l'écart (compétences manquantes ou insuffisantes) et
        chaque formation, puis classe par similarité cosinus décroissante."""
        competences_manquantes = [c.nom for c in ecart if c.statut != STATUT_ACQUIS]
        if not competences_manquantes or not formations:
            return []

        texte_ecart = ", ".join(competences_manquantes)
        textes_formations = [
            f"{formation.titre} ({', '.join(formation.competences)})" for formation in formations
        ]

        vecteurs = np.asarray(self._embedder([texte_ecart, *textes_formations]), dtype=float)
        v_ecart, v_formations = vecteurs[0], vecteurs[1:]

        normes = np.linalg.norm(v_formations, axis=1) * np.linalg.norm(v_ecart)
        normes[normes == 0] = 1e-9
        scores = (v_formations @ v_ecart) / normes

        classement = sorted(zip(formations, scores), key=lambda paire: paire[1], reverse=True)
        return [
            FormationRecommandee(formation_id=f.id, titre=f.titre, score_cosinus=float(s))
            for f, s in classement[:top_n]
        ]
