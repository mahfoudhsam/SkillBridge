from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_user, get_db
from app.core.security import (
    JWTError,
    creer_access_token,
    creer_refresh_token,
    decoder_jeton,
    hash_password,
    verify_password,
)
from app.models.enums import RoleUtilisateur
from app.models.utilisateur import Etudiant, Utilisateur
from app.schemas.auth import InscriptionEtudiant, Jeton, RafraichirJetonRequete, UtilisateurMoi

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UtilisateurMoi, status_code=status.HTTP_201_CREATED)
def register(donnees: InscriptionEtudiant, db: Session = Depends(get_db)) -> UtilisateurMoi:
    """Inscription : réservée aux étudiants (écran 8). Les comptes Enseignant
    et Administrateur sont créés hors mobile (seed / admin)."""
    if db.query(Utilisateur).filter_by(email=donnees.email).one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cet email est déjà utilisé")

    etudiant = Etudiant(
        nom=donnees.nom,
        email=donnees.email,
        mot_de_passe_hash=hash_password(donnees.mot_de_passe),
    )
    db.add(etudiant)
    db.commit()
    db.refresh(etudiant)
    return UtilisateurMoi(id=etudiant.id, nom=etudiant.nom, email=etudiant.email, role=etudiant.type)


@router.post("/login", response_model=Jeton)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
) -> Jeton:
    """Connexion (écran 8). `username` du formulaire OAuth2 = l'email."""
    utilisateur = db.query(Utilisateur).filter_by(email=form_data.username).one_or_none()
    if utilisateur is None or not verify_password(form_data.password, utilisateur.mot_de_passe_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    role = utilisateur.type.value if isinstance(utilisateur.type, RoleUtilisateur) else utilisateur.type
    return Jeton(
        access_token=creer_access_token(utilisateur.id, role),
        refresh_token=creer_refresh_token(utilisateur.id, role),
    )


@router.post("/refresh", response_model=Jeton)
def refresh(donnees: RafraichirJetonRequete, db: Session = Depends(get_db)) -> Jeton:
    jeton_invalide = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token invalide ou expiré"
    )
    try:
        payload = decoder_jeton(donnees.refresh_token)
    except JWTError:
        raise jeton_invalide from None

    if payload.get("type") != "refresh":
        raise jeton_invalide

    utilisateur = db.query(Utilisateur).filter_by(id=int(payload["sub"])).one_or_none()
    if utilisateur is None:
        raise jeton_invalide

    role = utilisateur.type.value if isinstance(utilisateur.type, RoleUtilisateur) else utilisateur.type
    return Jeton(
        access_token=creer_access_token(utilisateur.id, role),
        refresh_token=creer_refresh_token(utilisateur.id, role),
    )


@router.get("/me", response_model=UtilisateurMoi)
def me(utilisateur: Utilisateur = Depends(get_current_user)) -> UtilisateurMoi:
    return UtilisateurMoi(
        id=utilisateur.id, nom=utilisateur.nom, email=utilisateur.email, role=utilisateur.type
    )
