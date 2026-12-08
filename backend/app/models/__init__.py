"""Les 13 classes domaine (Objectif 3, Diapo 4) :
Utilisateur, Etudiant, Enseignant, Administrateur, Competence,
NiveauCompetence, Metier, ExigenceMetier, Formation, Recommandation,
Projet, Equipe, CV.

Tous les modèles sont importés ici pour que `Base.metadata` les connaisse
(nécessaire à la découverte automatique d'Alembic dans alembic/env.py).
"""

from app.models.competence import Competence, NiveauCompetence
from app.models.cv import CV
from app.models.formation import Formation, Recommandation, formation_competences
from app.models.metier import ExigenceMetier, Metier
from app.models.projet import Equipe, Projet, equipe_membres, projet_competences
from app.models.utilisateur import Administrateur, Enseignant, Etudiant, Utilisateur

__all__ = [
    "Utilisateur",
    "Etudiant",
    "Enseignant",
    "Administrateur",
    "Competence",
    "NiveauCompetence",
    "Metier",
    "ExigenceMetier",
    "Formation",
    "Recommandation",
    "Projet",
    "Equipe",
    "CV",
    "formation_competences",
    "projet_competences",
    "equipe_membres",
]
