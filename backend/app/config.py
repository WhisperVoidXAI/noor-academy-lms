from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables (prefix ``NOOR_``) or ``.env``."""

    model_config = SettingsConfigDict(env_file=".env", env_prefix="NOOR_", extra="ignore")

    database_url: str = "sqlite:///./noor.db"
    secret_key: str = "dev-only-secret-change-me-in-production-0123456789"
    token_minutes: int = 60 * 24
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    seed_demo_data: bool = True

    # AI: "auto" uses an OpenAI-compatible API when a key is set, otherwise the built-in local engine.
    ai_provider: str = "auto"
    openai_api_key: str | None = Field(default=None, validation_alias="OPENAI_API_KEY")
    openai_base_url: str = Field(default="https://api.openai.com/v1", validation_alias="OPENAI_BASE_URL")
    openai_model: str = "gpt-4o-mini"


@lru_cache
def get_settings() -> Settings:
    return Settings()
