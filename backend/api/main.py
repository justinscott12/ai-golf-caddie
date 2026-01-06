"""FastAPI main application for Golf Caddie."""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from backend.api.routes import auth, profile, health, strategy
from backend.api.routes import rounds
from backend.api.middleware.logging import LoggingMiddleware
from backend.lib.logging import configure_logging

# Configure logging
configure_logging()

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Golf Caddie API",
    description="Personalized AI Golf Caddie API",
    version="1.0.0",
)

# Add rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS middleware - MUST be added before other middleware
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Logging middleware
app.add_middleware(LoggingMiddleware)

# Global exception handler to ensure CORS headers on errors
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler to ensure CORS headers are always present."""
    import traceback
    from backend.lib.logging import get_logger
    logger = get_logger("api.main")
    logger.error("unhandled_exception", error=str(exc), path=request.url.path, exc_info=True)
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"},
        headers={
            "Access-Control-Allow-Origin": cors_origins.split(",")[0],
            "Access-Control-Allow-Credentials": "true",
        }
    )

# Include routers
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(strategy.router)
app.include_router(rounds.router)


@app.get("/")
async def root() -> dict:
    """Root endpoint."""
    return {"message": "Golf Caddie API", "version": "1.0.0"}

