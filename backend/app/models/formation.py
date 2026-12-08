from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Column, DateTime, ForeignKey, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.competence import Competence
    from app.models.utilisateur import Etudiant

formation_competences = Table(
    "formation_competences",
    Base.metadata,
    Column("formation_id", ForeignKey("formations.id"), primary_key=True),
    Column("competence_id", ForeignKey("competences.id"), primary_key=True),
)


class Formation(Base):
    """Plateforme, titre, compétences développées (Objectif 3, Diapo 4)."""

    __tablename__ = "formations"

    id: Mapped[int] = mapped_column(primary_key=True)
    titre: Mapped[str] = mapped_column(String(200), nullable=False)
    plateforme: Mapped[str] = mapped_column(String(80), nullable=False)
    url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    competences_developpees: Mapped[list["Competence"]] = relationship(
        secondary=formation_competences, back_populates="formations"
    )
    recommandations: Mapped[list["Recommandation"]] = relationship(
        back_populates="formation", cascade="all, delete-orphan"
    )


class Recommandation(Base):
    """Association Étudiant × Formation + score de similarité cosinus
    (Objectif 3, Diapo 4)."""

    __tablename__ = "recommandations"
    __table_args__ = (
        UniqueConstraint("etudiant_id", "formation_id", name="uq_recommandation_etudiant_formation"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    etudiant_id: Mapped[int] = mapped_column(ForeignKey("etudiants.id"), nullable=False)
    formation_id: Mapped[int] = mapped_column(ForeignKey("formations.id"), nullable=False)
    score_cosinus: Mapped[float] = mapped_column(nullable=False)
    calculee_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    etudiant: Mapped["Etudiant"] = relationship(back_populates="recommandations")
    formation: Mapped["Formation"] = relationship(back_populates="recommandations")
