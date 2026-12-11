"""MoteurMatching : score de couverture d'un groupe par rapport aux
compétences requises d'un projet, et proposition d'équipes classées par un
algorithme glouton (simple et explicable, cf. docs/HYPOTHESES.md §7 — pas
d'optimisation globale type PuLP, volontairement reportée en "Plus tard").

Module pur, sans dépendance FastAPI ni base de données : il manipule des
noms de compétences (str) et des identifiants d'étudiants (int), fournis par
l'appelant (Phase 5)."""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class EquipeProposee:
    membres: list[int]
    score_couverture: float
    competences_couvertes: list[str] = field(default_factory=list)


class MoteurMatching:
    def score_couverture(
        self, competences_requises: list[str], profils: dict[int, set[str]]
    ) -> tuple[float, set[str]]:
        """Compétences requises couvertes par au moins un membre du groupe
        `profils`. Retourne (score entre 0 et 1, ensemble des compétences
        couvertes)."""
        requises = set(competences_requises)
        if not requises:
            return 1.0, set()
        couvertes: set[str] = set()
        for competences_membre in profils.values():
            couvertes |= competences_membre & requises
        return len(couvertes) / len(requises), couvertes

    def _completer_equipe_gloutonnement(
        self,
        premier_membre: int,
        requises: set[str],
        candidats: dict[int, set[str]],
        taille_equipe: int,
    ) -> tuple[list[int], set[str]]:
        equipe = [premier_membre]
        couverture = candidats[premier_membre] & requises
        restants = [i for i in candidats if i != premier_membre]

        while len(equipe) < taille_equipe and restants:
            # à chaque étape : le candidat qui comble le plus de compétences
            # encore manquantes.
            meilleur = max(
                restants, key=lambda i: len((candidats[i] & requises) - couverture)
            )
            apport = len((candidats[meilleur] & requises) - couverture)
            if apport == 0:
                # plus personne n'ajoute de nouvelle compétence : on complète
                # quand même jusqu'à la taille voulue avec le profil le plus
                # polyvalent sur les compétences requises (étudiants
                # supplémentaires utiles au projet même sans combler un trou).
                meilleur = max(restants, key=lambda i: len(candidats[i] & requises))
            equipe.append(meilleur)
            couverture |= candidats[meilleur] & requises
            restants.remove(meilleur)

        return equipe, couverture

    def proposer_equipes(
        self,
        competences_requises: list[str],
        candidats: dict[int, set[str]],
        taille_equipe: int,
        nb_equipes: int = 3,
    ) -> list[EquipeProposee]:
        """Pour chaque candidat pris comme point de départ, complète une
        équipe gloutonnement jusqu'à `taille_equipe`, puis classe les
        équipes distinctes obtenues par score de couverture décroissant.
        Reflète Objectif 3 Diapo 8 : bloc `loop` sur les combinaisons
        candidates, puis équipes renvoyées classées."""
        requises = set(competences_requises)
        if taille_equipe < 2:
            raise ValueError("Une équipe compte au moins deux étudiants")
        if len(candidats) < taille_equipe:
            raise ValueError("Pas assez d'étudiants disponibles pour cette taille d'équipe")

        propositions: dict[frozenset[int], EquipeProposee] = {}
        for premier_membre in candidats:
            membres, couverture = self._completer_equipe_gloutonnement(
                premier_membre, requises, candidats, taille_equipe
            )
            cle = frozenset(membres)
            if cle in propositions:
                continue
            score = len(couverture) / len(requises) if requises else 1.0
            propositions[cle] = EquipeProposee(
                membres=membres,
                score_couverture=score,
                competences_couvertes=sorted(couverture),
            )

        classees = sorted(propositions.values(), key=lambda e: e.score_couverture, reverse=True)
        return classees[:nb_equipes]
