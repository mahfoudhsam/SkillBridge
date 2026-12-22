from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://skillbridge:change_me@localhost:5432/skillbridge"
    jwt_secret_key: str = "change_me_use_a_long_random_value"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    cors_origins: str = "http://localhost:19006,http://localhost:8081"
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    # Import de CV (docs/SECURITE.md : validation serveur du type et de la taille)
    upload_dir: str = "uploads"
    cv_taille_max_octets: int = 5 * 1024 * 1024

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
