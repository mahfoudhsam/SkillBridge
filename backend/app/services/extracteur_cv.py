"""ExtracteurCV : lit un PDF, en extrait le texte (pdfplumber), détecte les
compétences du référentiel (correspondance directe, FR/EN — voir
docs/HYPOTHESES.md §3) et estime un niveau de 1 à 5 à partir de mots-clés de
proficience trouvés au voisinage de chaque mention. spaCy (fr_core_news_md)
lemmatise le texte pour que ces mots-clés soient reconnus malgré les
variations de conjugaison/accord ("maîtrise", "maîtrisant", "maîtrisé(e)",
...), ce qui serait fragile avec une simple recherche de sous-chaîne."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from typing import BinaryIO

import pdfplumber
from spacy.language import Language

NIVEAU_PAR_DEFAUT = 3
NIVEAU_MIN, NIVEAU_MAX = 1, 5
SEUIL_OCCURRENCES_BONUS = 3
TAILLE_FENETRE_CARACTERES = 60

# lemmes indicatifs d'un niveau (repliés sans accents, en minuscules)
MOTS_CLES_NIVEAU: dict[str, int] = {
    "expert": 5,
    "maitrise": 5,
    "maitriser": 5,
    "avance": 5,
    "confirme": 5,
    "senior": 5,
    "intermediaire": 4,
    "experience": 4,
    "notion": 2,
    "debutant": 2,
    "initiation": 2,
    "junior": 2,
}


def _plier_accents(texte: str) -> str:
    nfkd = unicodedata.normalize("NFKD", texte)
    return "".join(c for c in nfkd if not unicodedata.combining(c)).lower()


@lru_cache(maxsize=1)
def _charger_pipeline_spacy() -> Language:
    import spacy

    return spacy.load("fr_core_news_md")


@dataclass
class CompetenceDetectee:
    nom: str
    niveau: int
    occurrences: int


def _niveau_mot_cle_dans(lemmes_fenetre: str) -> int | None:
    # Comparaison par mot entier : "base" ne doit pas se déclencher sur
    # "database", ni "expert" sur "expertise".
    lemmes = set(lemmes_fenetre.split())
    niveaux = [niveau for mot_cle, niveau in MOTS_CLES_NIVEAU.items() if mot_cle in lemmes]
    return max(niveaux) if niveaux else None


class ExtracteurCV:
    def __init__(self, nlp: Language | None = None):
        self._nlp = nlp or _charger_pipeline_spacy()

    def extraire_texte(self, source: str | BinaryIO) -> str:
        with pdfplumber.open(source) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)

    def detecter_competences(
        self, texte: str, referentiel: list[str]
    ) -> list[CompetenceDetectee]:
        texte_plie = _plier_accents(texte)

        # lemmes par position de caractère, calculés une seule fois pour
        # tout le texte (évite de relancer spaCy par fenêtre).
        doc = self._nlp(texte)
        lemmes_positionnes = [
            (token.idx, token.idx + len(token.text), _plier_accents(token.lemma_))
            for token in doc
        ]

        def lemmes_dans_fenetre(debut: int, fin: int) -> str:
            return " ".join(
                lemme for (s, e, lemme) in lemmes_positionnes if e > debut and s < fin
            )

        resultats: list[CompetenceDetectee] = []
        for nom_competence in referentiel:
            motif = _plier_accents(nom_competence)
            # Mot entier uniquement : "R" ne doit pas matcher dans "React",
            # ni "Go" dans "Google".
            motif_mot = rf"(?<!\w){re.escape(motif)}(?!\w)"
            positions = [m.start() for m in re.finditer(motif_mot, texte_plie)]
            if not positions:
                continue

            niveaux_mots_cles: list[int] = []
            for position in positions:
                debut = max(0, position - TAILLE_FENETRE_CARACTERES)
                fin = min(len(texte_plie), position + len(motif) + TAILLE_FENETRE_CARACTERES)
                niveau_trouve = _niveau_mot_cle_dans(lemmes_dans_fenetre(debut, fin))
                if niveau_trouve is not None:
                    niveaux_mots_cles.append(niveau_trouve)

            if niveaux_mots_cles:
                niveau_estime = max(niveaux_mots_cles)
            else:
                niveau_estime = NIVEAU_PAR_DEFAUT
                if len(positions) >= SEUIL_OCCURRENCES_BONUS:
                    niveau_estime += 1

            niveau_estime = max(NIVEAU_MIN, min(NIVEAU_MAX, niveau_estime))
            resultats.append(
                CompetenceDetectee(nom=nom_competence, niveau=niveau_estime, occurrences=len(positions))
            )

        return resultats

    def analyser(self, source: str | BinaryIO, referentiel: list[str]) -> list[CompetenceDetectee]:
        texte = self.extraire_texte(source)
        return self.detecter_competences(texte, referentiel)
