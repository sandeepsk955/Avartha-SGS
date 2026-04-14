# app/main.py
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware  # ✅ Add this import

# Import models and database
from models.models import Base, User, UserRole
from app.database import engine, get_db

# Import routers
from routes.user_auth import router as auth_router
from routes.projects import router as projects_router
from routes.sprints import router as sprints_router
from routes.tasks import router as tasks_router
from routes.bugs import router as bugs_router
from routes.subtasks import router as subtasks_router
from routes.backlog import router as backlog_router
from routes.epics import router as epics_router
from routes.features import router as features_router
from routes.user_stories import router as user_stories_router
from routes.sprint_backlog import router as sprint_backlog_router
from routes.notifications import router as notifications_router
from routes.client import router as client_router
from routes.activity import router as activity_router
from routes.calendar import router as calendar_router
from routes.calendar_enhanced import router as calendar_enhanced_router

# Import security
from security.security_config import security_config
from security.rate_limiter import limiter, rate_limit_exceeded_handler
from middleware.security_headers import SecurityHeadersMiddleware

# Import core
from core.auth import get_password_hash

# Create database tables
Base.metadata.create_all(bind=engine)

# ✅ ADD LIFESPAN FOR DEFAULT USERS
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events (idempotent seeding of default users)"""
    db = next(get_db())
    try:
        # Define seed users
        seed_users = [
            {
                "email": "sandeep02@yopmail.com",
                "name": "Admin",
                "password": get_password_hash("Sandeep@123"),
                "role": UserRole.ADMIN,
            },
            {
                "email": "kalviktest01@yopmail.com",
                "name": "kalvik Developer",
                "password": get_password_hash("Kalvik@123"),
                "role": UserRole.DEVELOPER,
            },
            {
                "email": "shivatest01@yopmail.com",
                "name": "shiva Tester",
                "password": get_password_hash("Shiva@123"),
                "role": UserRole.TESTER,
            },
        ]

        # Check which seed emails already exist
        emails = [u["email"] for u in seed_users]
        existing = db.query(User).filter(User.email.in_(emails)).all()
        existing_emails = {u.email for u in existing}

        # Create only missing users
        to_create = []
        for s in seed_users:
            if s["email"] not in existing_emails:
                to_create.append(User(
                    email=s["email"],
                    name=s["name"],
                    password=s["password"],
                    role=s["role"],
                ))

        if to_create:
            db.add_all(to_create)
            db.commit()
            print(f"✅ Created {len(to_create)} default user(s)")
        else:
            print("ℹ️ Default users already present; skipping seeding")
    except Exception as e:
        print(f"❌ Error creating default users: {e}")
    finally:
        db.close()

    yield

# Initialize FastAPI app
app = FastAPI(
    title="Avarta - Agile Management System",
    description="A secure, role-based project management system built with FastAPI",
    version="2.0.0",
    lifespan=lifespan,  # ✅ Add lifespan
    docs_url="/docs",
    redoc_url="/redoc"
)

# ============ SECURITY MIDDLEWARE ============

# 1. ✅ Rate Limiter (CRITICAL: Add all 3 lines!)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)  # ✅ THIS WAS MISSING!

# 2. Security Headers
app.add_middleware(SecurityHeadersMiddleware)

# 3. Trusted Host Middleware
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=security_config.ALLOWED_HOSTS
)

# 4. CORS Middleware (MUST BE LAST)
app.add_middleware(
    CORSMiddleware,
    allow_origins=security_config.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=security_config.ALLOWED_METHODS,
    allow_headers=security_config.ALLOWED_HEADERS,
    max_age=3600,
)

# ============ STATIC FILES ============
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# ============ API ROUTES ============
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(sprints_router)
app.include_router(tasks_router)
app.include_router(bugs_router)
app.include_router(subtasks_router)
app.include_router(backlog_router)
app.include_router(epics_router)
app.include_router(features_router)
app.include_router(user_stories_router)
app.include_router(sprint_backlog_router)
app.include_router(notifications_router)
app.include_router(client_router)
app.include_router(activity_router)
# Use the enhanced calendar router which includes dashboard and leave management
app.include_router(calendar_enhanced_router)

# ============ ROOT ENDPOINTS ============
@app.get("/", tags=["Root"])
def read_root():
    return {
        "message": "Welcome to Avarta - Agile Management System API",
        "version": "2.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "status": "🚀 Running with enhanced security"
    }

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "version": "2.0.0",
        "database": "connected"
    }




# from fastapi import FastAPI
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.staticfiles import StaticFiles  # 🆕 Add this import
# import models
# from app.database import engine, get_db
# # Import routers
# from routes.user_auth import router as auth_router
# from routes.projects import router as projects_router
# from routes.sprints import router as sprints_router
# from routes.tasks import router as tasks_router
# from routes.bugs import router as bugs_router
# from routes.subtasks import router as subtasks_router
# from routes.backlog import router as backlog_router
# from routes.epics import router as epics_router
# from routes.features import router as features_router
# from routes.user_stories import router as user_stories_router
# from routes.sprint_backlog import router as sprint_backlog_router
# from routes.notifications import router as notifications_router
# from routes.client import router as client_router
# from routes.activity import router as activity_router

# from core.auth import get_password_hash
# from contextlib import asynccontextmanager

# models.Base.metadata.create_all(bind=engine)

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     db = next(get_db())
#     try:
#         admin = db.query(models.User).filter(models.User.email == "admin@example.com").first()
#         if not admin:
#             admin_user = models.User(
#                 email="admin@example.com",
#                 name="Admin User",
#                 password=get_password_hash("admin123"),
#                 role=models.UserRole.ADMIN
#             )
#             developer = models.User(
#                 email="developer@example.com",
#                 name="John Developer",
#                 password=get_password_hash("dev123"),
#                 role=models.UserRole.DEVELOPER
#             )
#             tester = models.User(
#                 email="tester@example.com",
#                 name="Jane Tester",
#                 password=get_password_hash("test123"),
#                 role=models.UserRole.TESTER
#             )
#             db.add_all([admin_user, developer, tester])
#             db.commit()
#             print("✅ Default users created")
#     except Exception as e:
#         print(f"Error creating default users: {e}")
#     finally:
#         db.close()
#     yield

# app = FastAPI(
#     title="Project Management System",
#     description="A role-based project management system for developers and testers",
#     version="1.0.0",
#     lifespan=lifespan
# )

# # 🆕 Serve static files (uploads)
# app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:5173", "http://localhost:3000","https://avarta.techoptima.ai"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# app.include_router(auth_router)
# app.include_router(projects_router)
# app.include_router(tasks_router)
# app.include_router(sprints_router)
# app.include_router(backlog_router)  # 🆕 NEW: Product Backlog routes
# app.include_router(bugs_router)
# app.include_router(subtasks_router)
# # main.py (app.include_router(...))
# app.include_router(user_stories_router)  # 🆕
# app.include_router(features_router)
# app.include_router(epics_router)
# app.include_router(sprint_backlog_router)  # 🆕
# app.include_router(client_router)
# app.include_router(notifications_router)
# @app.get("/")
# def read_root():
#     return {"message": "Welcome to Project Management System API", "docs": "/docs"}