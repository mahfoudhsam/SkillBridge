"""Hachage des mots de passe (bcrypt direct, cf. docs/HYPOTHESES.md — passlib
1.7.4 est incompatible avec bcrypt>=4.1) et jetons JWT access/refresh."""

from datetime import datetime, timedelta, timezone
from enum import StrEnum

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings


def hash_password(mot_de_passe: str) -> str:
    return bcrypt.hashpw(mot_de_passe.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(mot_de_passe: str, mot_de_passe_hash: str) -> bool:
    return bcrypt.checkpw(mot_de_passe.encode("utf-8"), mot_de_passe_hash.encode("utf-8"))


class TypeJeton(StrEnum):
    access = "access"
    refresh = "refresh"


def _creer_jeton(sub: str, role: str, type_jeton: TypeJeton, expire_dans: timedelta) -> str:
    maintenant = datetime.now(timezone.utc)
    payload = {
        "sub": sub,
        "role": role,
        "type": type_jeton.value,
        "iat": maintenant,
        "exp": maintenant + expire_dans,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def creer_access_token(utilisateur_id: int, role: str) -> str:
    return _creer_jeton(
        str(utilisateur_id),
        role,
        TypeJeton.access,
        timedelta(minutes=settings.access_token_expire_minutes),
    )


def creer_refresh_token(utilisateur_id: int, role: str) -> str:
    return _creer_jeton(
        str(utilisateur_id),
        role,
        TypeJeton.refresh,
        timedelta(days=settings.refresh_token_expire_days),
    )


def decoder_jeton(jeton: str) -> dict:
    """Lève jose.JWTError si le jeton est invalide, malformé ou expiré."""
    return jwt.decode(jeton, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])


__all__ = [
    "hash_password",
    "verify_password",
    "TypeJeton",
    "creer_access_token",
    "creer_refresh_token",
    "decoder_jeton",
    "JWTError",
]
