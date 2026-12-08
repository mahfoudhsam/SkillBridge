from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base
from app.models.enums import RoleUtilisateur

if TYPE_CHECKING:
    from app.models.competence import NiveauCompetence
    from app.models.cv import CV
    from app.models.formation import Recommandation
    from app.models.metier import Metier
    from app.models.projet import Equipe, Projet


class Utilisateur(Base):
    """Classe mère : nom, email, mot de passe haché (Objectif 3, Diapo 4)."""

    __tablename__ = "utilisateurs"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    mot_de_passe_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[RoleUtilisateur] = mapped_column(String(20), nullable=False)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __mapper_args__ = {
        "polymorphic_on": type,
        "polymorphic_identity": None,
    }


class Etudiant(Utilisateur):
    """Hérite de Utilisateur. "Chef de projet" est un rôle, pas une sous-classe
    (voir docs/HYPOTHESES.md §1) : tout Etudiant peut créer un Projet et en
    devenir le pilote via Projet.pilote_id.
    """

    __tablename__ = "etudiants"

    id: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), primary_key=True)
    metier_cible_id: Mapped[int | None] = mapped_column(ForeignKey("metiers.id"), nullable=True)
    disponible: Mapped[bool] = mapped_column(default=True)

    metier_cible: Mapped["Metier | None"] = relationship(back_populates="etudiants_cibles")
    niveaux_competences: Mapped[list["NiveauCompetence"]] = relationship(
        back_populates="etudiant", cascade="all, delete-orphan"
    )
    cv: Mapped["CV | None"] = relationship(back_populates="etudiant", cascade="all, delete-orphan")
    recommandations: Mapped[list["Recommandation"]] = relationship(
        back_populates="etudiant", cascade="all, delete-orphan"
    )
    projets_pilotes: Mapped[list["Projet"]] = relationship(back_populates="pilote")
    equipes: Mapped[list["Equipe"]] = relationship(
        secondary="equipe_membres", back_populates="membres"
    )

    __mapper_args__ = {"polymorphic_identity": RoleUtilisateur.etudiant}


class Enseignant(Utilisateur):
    """Hérite de Utilisateur. Encadre des Projet ; tableau de bord reporté en V2."""

    __tablename__ = "enseignants"

    id: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), primary_key=True)

    projets_encadres: Mapped[list["Projet"]] = relationship(back_populates="enseignant")

    __mapper_args__ = {"polymorphic_identity": RoleUtilisateur.enseignant}


class Administrateur(Utilisateur):
    """Hérite de Utilisateur. Gère le catalogue (compétences, métiers, formations)
    via les routes API, sans écran mobile dédié (voir docs/HYPOTHESES.md §5)."""

    __tablename__ = "administrateurs"

    id: Mapped[int] = mapped_column(ForeignKey("utilisateurs.id"), primary_key=True)

    __mapper_args__ = {"polymorphic_identity": RoleUtilisateur.administrateur}
