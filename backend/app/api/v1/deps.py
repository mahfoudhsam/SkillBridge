from collections.abc import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import JWTError, decoder_jeton
from app.db.session import SessionLocal
from app.models.enums import RoleUtilisateur
from app.models.utilisateur import Administrateur, Enseignant, Etudiant, Utilisateur

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    jeton: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> Utilisateur:
    identifiants_invalides = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Identifiants invalides ou expirés",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decoder_jeton(jeton)
    except JWTError:
        raise identifiants_invalides from None

    if payload.get("type") != "access":
        raise identifiants_invalides

    utilisateur_id = payload.get("sub")
    if utilisateur_id is None:
        raise identifiants_invalides

    utilisateur = db.query(Utilisateur).filter_by(id=int(utilisateur_id)).one_or_none()
    if utilisateur is None:
        raise identifiants_invalides
    return utilisateur


def get_current_etudiant(
    utilisateur: Utilisateur = Depends(get_current_user),
) -> Etudiant:
    if utilisateur.type != RoleUtilisateur.etudiant:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Réservé aux étudiants (le chef de projet est un étudiant, voir docs/HYPOTHESES.md)",
        )
    return utilisateur  # type: ignore[return-value]


def get_current_enseignant(
    utilisateur: Utilisateur = Depends(get_current_user),
) -> Enseignant:
    if utilisateur.type != RoleUtilisateur.enseignant:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Réservé aux enseignants")
    return utilisateur  # type: ignore[return-value]


def get_current_administrateur(
    utilisateur: Utilisateur = Depends(get_current_user),
) -> Administrateur:
    if utilisateur.type != RoleUtilisateur.administrateur:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Réservé aux administrateurs")
    return utilisateur  # type: ignore[return-value]
