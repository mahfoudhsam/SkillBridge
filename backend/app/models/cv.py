from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.utilisateur import Etudiant


class CV(Base):
    """Fichier (PDF) et texte extrait (Objectif 3, Diapo 4). Un CV par
    étudiant : un nouvel import remplace le précédent (ré-extraction)."""

    __tablename__ = "cvs"

    id: Mapped[int] = mapped_column(primary_key=True)
    etudiant_id: Mapped[int] = mapped_column(
        ForeignKey("etudiants.id"), unique=True, nullable=False
    )
    chemin_fichier: Mapped[str] = mapped_column(String(500), nullable=False)
    texte_extrait: Mapped[str | None] = mapped_column(Text, nullable=True)
    importe_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    etudiant: Mapped["Etudiant"] = relationship(back_populates="cv")
