"""Hachage des mots de passe. La logique JWT (access/refresh, dépendances
FastAPI d'authentification) est ajoutée en Phase 3 ; ce module n'expose pour
l'instant que le hachage, nécessaire dès le seed de données en Phase 2."""

import bcrypt


def hash_password(mot_de_passe: str) -> str:
    return bcrypt.hashpw(mot_de_passe.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(mot_de_passe: str, mot_de_passe_hash: str) -> bool:
    return bcrypt.checkpw(mot_de_passe.encode("utf-8"), mot_de_passe_hash.encode("utf-8"))
