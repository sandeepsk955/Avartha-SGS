from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# # For development, using SQLite. For production, use PostgreSQL
SQLALCHEMY_DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg2://postgres:sandeep789@localhost:5432/optima_zira"
)
# For development, using SQLite. For production, use PostgreSQL
# SQLALCHEMY_DATABASE_URL = os.getenv(
#     "DATABASE_URL",
#     "postgresql+psycopg2://techoptima:Optima_0668@192.168.1.19:5432/opt_zira"
# )

# Database Name: optima_zira
# Username: postgres
# Host/IP: localhost
# Port: 5432
# Authentication: postgres

engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
