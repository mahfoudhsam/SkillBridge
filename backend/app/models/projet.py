from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.competence import Competence
    from app.models.utilisateur import Enseignant, Etudiant

projet_competences = Table(
    "projet_competences",
    Base.metadata,
    Column("projet_id", ForeignKey("projets.id"), primary_key=True),
    Column("competence_id", ForeignKey("competences.id"), primary_key=True),
)

equipe_membres = Table(
    "equipe_membres",
    Base.metadata,
    Column("equipe_id", ForeignKey("equipes.id"), primary_key=True),
    Column("etudiant_id", ForeignKey("etudiants.id"), primary_key=True),
)


class Projet(Base):
    """PFA : titre, description, taille d'équipe, compétences requises
    (Objectif 3, Diapo 4). Le "chef de projet" est l'Etudiant référencé par
    pilote_id (voir docs/HYPOTHESES.md §1)."""

    __tablename__ = "projets"

    id: Mapped[int] = mapped_column(primary_key=True)
    titre: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    taille_equipe: Mapped[int] = mapped_column(nullable=False, default=3)
    pilote_id: Mapped[int] = mapped_column(ForeignKey("etudiants.id"), nullable=False)
    enseignant_id: Mapped[int | None] = mapped_column(ForeignKey("enseignants.id"), nullable=True)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    pilote: Mapped["Etudiant"] = relationship(back_populates="projets_pilotes")
    enseignant: Mapped["Enseignant | None"] = relationship(back_populates="projets_encadres")
    competences_requises: Mapped[list["Competence"]] = relationship(
        secondary=projet_competences, back_populates="projets_requis"
    )
    equipes: Mapped[list["Equipe"]] = relationship(
        back_populates="projet", cascade="all, delete-orphan"
    )


class Equipe(Base):
    """Équipe proposée pour un Projet : au moins deux étudiants, score de
    couverture (Objectif 3, Diapo 4)."""

    __tablename__ = "equipes"

    id: Mapped[int] = mapped_column(primary_key=True)
    projet_id: Mapped[int] = mapped_column(ForeignKey("projets.id"), nullable=False)
    score_couverture: Mapped[float] = mapped_column(nullable=False)
    validee: Mapped[bool] = mapped_column(default=False)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    projet: Mapped["Projet"] = relationship(back_populates="equipes")
    membres: Mapped[list["Etudiant"]] = relationship(
        secondary=equipe_membres, back_populates="equipes"
    )
