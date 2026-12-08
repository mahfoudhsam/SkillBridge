"""Données brutes du seed (Phase 2) : référentiel de compétences, métiers avec
leurs exigences, catalogue de formations, et profils des étudiants fictifs
utilisés pour rejouer les scénarios des maquettes (Semaine 4) :
Yasmine (écran 1/2/5), Sarra/Mehdi (écran 4/6), Karim (persona chef de projet).
"""

# (nom, catégorie)
COMPETENCES: list[tuple[str, str]] = [
    ("Python", "Dev"),
    ("Java", "Dev"),
    ("JavaScript", "Dev"),
    ("TypeScript", "Dev"),
    ("SQL", "Data"),
    ("MATLAB", "Data"),
    ("UML", "Dev"),
    ("Statistiques", "Data"),
    ("Machine learning", "Data"),
    ("Deep learning", "Data"),
    ("Visualisation", "Data"),
    ("Data engineering", "Data"),
    ("NLP", "Data"),
    ("Computer vision", "Data"),
    ("Backend", "Dev"),
    ("Frontend", "Dev"),
    ("Interface", "Dev"),
    ("React", "Dev"),
    ("Node.js", "Dev"),
    ("API REST", "Dev"),
    ("Bases de données NoSQL", "Data"),
    ("Tests logiciels", "Dev"),
    ("Architecture logicielle", "Dev"),
    ("DevOps", "DevOps/Cloud"),
    ("Docker", "DevOps/Cloud"),
    ("Kubernetes", "DevOps/Cloud"),
    ("CI/CD", "DevOps/Cloud"),
    ("Cloud AWS", "DevOps/Cloud"),
    ("Linux", "DevOps/Cloud"),
    ("Sécurité informatique", "DevOps/Cloud"),
    ("Réseaux", "DevOps/Cloud"),
    ("Git", "Dev"),
    ("Agilité / Scrum", "Soft skill"),
    ("Gestion de projet", "Soft skill"),
    ("Présentation orale", "Soft skill"),
    ("Rédaction technique", "Soft skill"),
    ("Travail d'équipe", "Soft skill"),
    ("Résolution de problèmes", "Soft skill"),
    ("Anglais technique", "Langue"),
    ("Mathématiques appliquées", "Data"),
    ("Algorithmique", "Dev"),
]

# (nom métier, description, {competence: niveau_requis})
METIERS: list[tuple[str, str, dict[str, int]]] = [
    (
        "Data Scientist",
        "Python, statistiques, machine learning",
        {
            "Python": 5,
            "Statistiques": 4,
            "Machine learning": 5,
            "Visualisation": 3,
            "SQL": 3,
        },
    ),
    (
        "Ingénieur DevOps",
        "Déploiement, automatisation, backend",
        {
            "DevOps": 5,
            "Docker": 4,
            "CI/CD": 4,
            "Backend": 3,
            "Linux": 4,
        },
    ),
    (
        "Développeur Full Stack",
        "Interface, backend, bases de données",
        {
            "Interface": 4,
            "Backend": 4,
            "React": 4,
            "API REST": 4,
            "SQL": 3,
        },
    ),
    (
        "Ingénieur Machine learning",
        "Modèles, données, mise en production",
        {
            "Machine learning": 5,
            "Deep learning": 4,
            "Data engineering": 3,
            "Python": 4,
            "DevOps": 2,
        },
    ),
]

# (titre, plateforme, [competences developpees])
FORMATIONS: list[tuple[str, str, list[str]]] = [
    ("Machine learning : les fondamentaux", "Coursera", ["Machine learning", "Python"]),
    ("Statistiques pour la data science", "OpenClassrooms", ["Statistiques", "Mathématiques appliquées"]),
    ("SQL pour l'analyse de données", "DataCamp", ["SQL"]),
    ("Python pour la data science", "Coursera", ["Python", "Algorithmique"]),
    ("Deep learning spécialisation", "Coursera", ["Deep learning", "Machine learning"]),
    ("Visualisation de données avec Python", "DataCamp", ["Visualisation", "Python"]),
    ("Introduction au NLP", "edX", ["NLP", "Machine learning"]),
    ("Computer vision appliquée", "Udemy", ["Computer vision", "Deep learning"]),
    ("Data engineering sur le cloud", "Coursera", ["Data engineering", "Cloud AWS"]),
    ("Docker pour les développeurs", "Udemy", ["Docker", "DevOps"]),
    ("Kubernetes de A à Z", "Udemy", ["Kubernetes", "Docker"]),
    ("CI/CD avec GitLab", "OpenClassrooms", ["CI/CD", "Git"]),
    ("Administration Linux", "LinkedIn Learning", ["Linux", "Réseaux"]),
    ("AWS fondamentaux", "Coursera", ["Cloud AWS", "DevOps"]),
    ("Sécurité des applications web", "OpenClassrooms", ["Sécurité informatique", "Backend"]),
    ("Développement Backend avec FastAPI", "Udemy", ["Backend", "API REST", "Python"]),
    ("React pour débutants", "OpenClassrooms", ["React", "Frontend", "JavaScript"]),
    ("Node.js et API REST", "Udemy", ["Node.js", "API REST", "JavaScript"]),
    ("Concevoir une interface utilisateur", "Coursera", ["Interface", "Frontend"]),
    ("TypeScript avancé", "Udemy", ["TypeScript", "JavaScript"]),
    ("Bases de données NoSQL avec MongoDB", "DataCamp", ["Bases de données NoSQL"]),
    ("Tests logiciels et qualité", "OpenClassrooms", ["Tests logiciels", "Backend"]),
    ("Architecture logicielle moderne", "Pluralsight", ["Architecture logicielle", "UML"]),
    ("UML pour la modélisation", "OpenClassrooms", ["UML"]),
    ("Gestion de projet agile", "Coursera", ["Agilité / Scrum", "Gestion de projet"]),
    ("Prise de parole en public", "LinkedIn Learning", ["Présentation orale"]),
    ("Rédaction technique efficace", "OpenClassrooms", ["Rédaction technique"]),
    ("Anglais technique pour ingénieurs", "Coursera", ["Anglais technique"]),
    ("Git et le travail collaboratif", "OpenClassrooms", ["Git", "Travail d'équipe"]),
    ("Algorithmique et structures de données", "edX", ["Algorithmique", "Résolution de problèmes"]),
]

# Profils étudiants : (nom, email, mot_de_passe, metier_cible | None,
#   {competence: (niveau, source)})
ETUDIANTS: list[tuple[str, str, str, str | None, dict[str, tuple[int, str]]]] = [
    (
        "Yasmine",
        "yasmine@supcom.tn",
        "password123",
        "Data Scientist",
        {
            "Python": (4, "cv"),
            "MATLAB": (3, "cv"),
            "UML": (3, "cv"),
            "SQL": (2, "cv"),
            "Machine learning": (2, "cv"),
        },
    ),
    (
        "Sarra",
        "sarra@supcom.tn",
        "password123",
        "Ingénieur DevOps",
        {
            "Backend": (4, "cv"),
            "DevOps": (4, "cv"),
            "Python": (3, "manuel"),
            "SQL": (4, "cv"),
        },
    ),
    (
        "Mehdi",
        "mehdi@supcom.tn",
        "password123",
        "Développeur Full Stack",
        {
            "Interface": (4, "cv"),
            "Frontend": (4, "cv"),
            "React": (3, "cv"),
            "JavaScript": (3, "manuel"),
        },
    ),
    (
        "Karim",
        "karim@supcom.tn",
        "password123",
        "Développeur Full Stack",
        {
            "Gestion de projet": (4, "manuel"),
            "Backend": (2, "cv"),
            "Agilité / Scrum": (3, "manuel"),
        },
    ),
    (
        "Ahmed",
        "ahmed@supcom.tn",
        "password123",
        "Ingénieur Machine learning",
        {
            "Machine learning": (3, "cv"),
            "Deep learning": (2, "cv"),
            "Python": (4, "cv"),
        },
    ),
    (
        "Salma",
        "salma@supcom.tn",
        "password123",
        "Ingénieur DevOps",
        {
            "DevOps": (3, "cv"),
            "Docker": (3, "cv"),
            "Linux": (4, "manuel"),
        },
    ),
    (
        "Mohamed",
        "mohamed@supcom.tn",
        "password123",
        "Data Scientist",
        {
            "Statistiques": (3, "cv"),
            "Visualisation": (3, "cv"),
            "Python": (3, "manuel"),
        },
    ),
    (
        "Ines",
        "ines@supcom.tn",
        "password123",
        None,
        {
            "Présentation orale": (4, "manuel"),
            "Rédaction technique": (3, "manuel"),
        },
    ),
]

ADMIN = ("Admin SkillBridge", "admin@supcom.tn", "password123")

# Projet et équipe démo, fidèles aux maquettes (écrans 11 et 4) :
# "Plateforme PFA" pilotée par Karim, compétences requises Backend/DevOps/
# Interface/Machine learning/Présentation orale, équipe proposée Sarra +
# Mehdi + Yasmine (couverture 4/5, cf. écran 4).
PROJET_DEMO = {
    "titre": "Plateforme PFA",
    "description": (
        "Plateforme web qui analyse des données et affiche les résultats "
        "dans une interface, déployée en ligne."
    ),
    "taille_equipe": 3,
    "pilote_email": "karim@supcom.tn",
    "competences_requises": ["Backend", "DevOps", "Interface", "Machine learning", "Présentation orale"],
    "equipe_membres_emails": ["sarra@supcom.tn", "mehdi@supcom.tn", "yasmine@supcom.tn"],
    "score_couverture": 0.8,
}
