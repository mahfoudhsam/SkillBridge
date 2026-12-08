from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import SourceNiveau

if TYPE_CHECKING:
    from app.models.formation import Formation
    from app.models.metier import ExigenceMetier
    from app.models.projet import Projet
    from app.models.utilisateur import Etudiant


class Competence(Base):
    """Référentiel de compétences, FR et EN (Objectif 3, Diapo 4)."""

    __tablename__ = "competences"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    categorie: Mapped[str | None] = mapped_column(String(80), nullable=True)

    niveaux_etudiants: Mapped[list["NiveauCompetence"]] = relationship(back_populates="competence")
    exigences_metiers: Mapped[list["ExigenceMetier"]] = relationship(back_populates="competence")
    formations: Mapped[list["Formation"]] = relationship(
        secondary="formation_competences", back_populates="competences_developpees"
    )
    projets_requis: Mapped[list["Projet"]] = relationship(
        secondary="projet_competences", back_populates="competences_requises"
    )


class NiveauCompetence(Base):
    """Association Étudiant × Compétence + niveau (1-5) + source (CV/manuel).
    Classe intermédiaire car le niveau n'appartient ni à l'étudiant ni à la
    compétence seule, mais à leur relation (voir docs/HYPOTHESES.md).
    """

    __tablename__ = "niveaux_competences"
    __table_args__ = (
        UniqueConstraint("etudiant_id", "competence_id", name="uq_niveau_etudiant_competence"),
        CheckConstraint("niveau >= 0 AND niveau <= 5", name="ck_niveau_0_5"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    etudiant_id: Mapped[int] = mapped_column(ForeignKey("etudiants.id"), nullable=False)
    competence_id: Mapped[int] = mapped_column(ForeignKey("competences.id"), nullable=False)
    niveau: Mapped[int] = mapped_column(nullable=False)
    source: Mapped[SourceNiveau] = mapped_column(String(10), nullable=False)

    etudiant: Mapped["Etudiant"] = relationship(back_populates="niveaux_competences")
    competence: Mapped["Competence"] = relationship(back_populates="niveaux_etudiants")
