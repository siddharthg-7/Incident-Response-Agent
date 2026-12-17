from typing import List, Literal, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application runtime configuration."""
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Environment
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"

    # API Server
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173", "http://localhost:3000"]

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./sentinel_memory.db"

    # Hindsight Configuration
    HINDSIGHT_MODE: Literal["mock", "client"] = "mock"
    HINDSIGHT_BASE_URL: str = "http://localhost:8888"
    HINDSIGHT_API_KEY: Optional[str] = None
    HINDSIGHT_BANK_ID: str = "sentinel-incident-memory"

    # LLM Provider Configuration
    LLM_PROVIDER: Literal["mock", "groq", "openai"] = "mock"
    LLM_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    LLM_MODEL: str = "openai/gpt-oss-120b"
    LLM_TEMPERATURE: float = 0.1

    # Webhooks & Email Alerting
    GITHUB_WEBHOOK_SECRET: Optional[str] = None
    LOG_STREAM_TOKEN: Optional[str] = None
    EMAIL_API_KEY: Optional[str] = None
    ALERT_FROM_EMAIL: str = "onboarding@resend.dev"
    ALERT_TO_EMAILS: Optional[str] = None


settings = Settings()
