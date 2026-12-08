import enum


class RoleUtilisateur(str, enum.Enum):
    etudiant = "etudiant"
    enseignant = "enseignant"
    administrateur = "administrateur"


class SourceNiveau(str, enum.Enum):
    cv = "cv"
    manuel = "manuel"
