from fastapi import APIRouter

from app.api.v1.routes import auth, catalogue, cv, parcours, profil, projets

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(catalogue.router)
api_router.include_router(profil.router)
api_router.include_router(cv.router)
api_router.include_router(parcours.router)
api_router.include_router(projets.router)
