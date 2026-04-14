# core/config.py
import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App
    APP_NAME: str = "Avarta - Agile Management System"
    VERSION: str = "2.0.0"
    DEBUG: bool = False
    
    # Database
    # DATABASE_URL: str = os.getenv("DATABASE_URL", "techoptima:Optima_0668@192.168.1.19:5432/opt_zira")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/project_management")
 
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        # "http://localhost:5173",
        "http://localhost:3000",
        # "https://avarta.techoptima.ai"
    ]
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()