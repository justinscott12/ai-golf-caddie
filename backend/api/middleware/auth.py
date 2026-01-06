"""Authentication middleware for Golf Caddie."""

from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from backend.lib.auth import verify_token

security = HTTPBearer()

