from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.competence import Competence
    from app.models.utilisateur import Etudiant


class Metier(Base):
    """Métier cible (ex. Data Scientist) (Objectif 3, Diapo 4)."""

    __tablename__ = "metiers"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    exigences: Mapped[list["ExigenceMetier"]] = relationship(
        back_populates="metier", cascade="all, delete-orphan"
    )
    etudiants_cibles: Mapped[list["Etudiant"]] = relationship(back_populates="metier_cible")


class ExigenceMetier(Base):
    """Association Métier × Compétence + niveau requis (Objectif 3, Diapo 4)."""

    __tablename__ = "exigences_metiers"
    __table_args__ = (
        UniqueConstraint("metier_id", "competence_id", name="uq_exigence_metier_competence"),
        CheckConstraint("niveau_requis >= 1 AND niveau_requis <= 5", name="ck_niveau_requis_1_5"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    metier_id: Mapped[int] = mapped_column(ForeignKey("metiers.id"), nullable=False)
    competence_id: Mapped[int] = mapped_column(ForeignKey("competences.id"), nullable=False)
    niveau_requis: Mapped[int] = mapped_column(nullable=False)

    metier: Mapped["Metier"] = relationship(back_populates="exigences")
    competence: Mapped["Competence"] = relationship(back_populates="exigences_metiers")
