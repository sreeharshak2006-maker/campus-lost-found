"""FastAPI application entry point."""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select

from . import models  # noqa: F401 - ensures all models are registered
from .config import settings
from .database import Base, SessionLocal, engine
from .models.enums import Role
from .models.user import User
from .routers import admin, auth, claims, found_items, lost_items, notifications, users
from .security import hash_password

logger = logging.getLogger("campus_lost_found")


def seed_bootstrap_admin() -> None:
    """Create the initial administrator when the database is empty."""
    with SessionLocal() as db:
        email = settings.admin_email.strip().lower()
        existing = db.scalar(select(User).where(func.lower(User.email) == email))
        if existing is not None:
            if existing.role != Role.admin:
                logger.warning(
                    "Bootstrap admin email %s belongs to a non-admin account; skipping admin creation.",
                    email,
                )
            return
        admin_user = User(
            full_name=settings.admin_name,
            email=email,
            hashed_password=hash_password(settings.admin_password),
            department="Administration",
            role=Role.admin,
            is_active=True,
        )
        db.add(admin_user)
        db.commit()
        logger.info("Bootstrap administrator created: %s", email)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    seed_bootstrap_admin()
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        "A full-stack campus lost & found platform with JWT authentication, item reporting, "
        "search, potential matching, ownership claims, notifications and an admin dashboard."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    first = errors[0] if errors else {}
    message = first.get("msg", "Some of the submitted information is invalid.")
    if message.startswith("Value error, "):
        message = message.replace("Value error, ", "", 1)
    location = [str(part) for part in first.get("loc", []) if part not in ("body", "query")]
    if location:
        message = f"{'.'.join(location)}: {message}"
    return JSONResponse(
        status_code=422,
        content={
            "detail": message,
            "errors": [
                {"loc": [str(part) for part in error.get("loc", [])], "msg": error.get("msg", "")}
                for error in errors
            ],
        },
    )


@app.get("/", tags=["Health"])
def root():
    return {
        "name": settings.app_name,
        "status": "ok",
        "docs": "/docs",
        "api": settings.api_prefix,
    }


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "healthy", "service": settings.app_name}


app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(users.router, prefix=settings.api_prefix)
app.include_router(lost_items.router, prefix=settings.api_prefix)
app.include_router(found_items.router, prefix=settings.api_prefix)
app.include_router(claims.router, prefix=settings.api_prefix)
app.include_router(notifications.router, prefix=settings.api_prefix)
app.include_router(admin.router, prefix=settings.api_prefix)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")
