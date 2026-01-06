"""Authentication utilities for Golf Caddie."""

import os
from datetime import datetime, timedelta
from typing import Optional

import bcrypt
from jose import JWTError, jwt
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

# JWT settings
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

security = HTTPBearer(auto_error=False)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))


def get_password_hash(password: str) -> str:
    """Hash a password."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


async def verify_token(credentials: HTTPAuthorizationCredentials = Security(security)) -> dict:
    """Verify JWT token and return user info."""
    import json
    import time
    
    token = credentials.credentials
    token_preview = token[:20] + "..." if token and len(token) > 20 else token
    
    # #region agent log
    log_data = {"location": "auth.py:44", "message": "verify_token called", "data": {"has_credentials": credentials is not None, "has_token": bool(token), "token_length": len(token) if token else 0, "token_preview": token_preview, "scheme": credentials.scheme if credentials else None}, "timestamp": time.time() * 1000, "sessionId": "debug-session", "runId": "run1", "hypothesisId": "AUTH9"}
    try:
        with open("/workspace/.cursor/debug.log", "a") as f:
            f.write(json.dumps(log_data) + "\n")
            f.flush()
    except Exception as e:
        import sys
        print(f"DEBUG LOG ERROR: {e}", file=sys.stderr)
    # #endregion
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        sub = payload.get("sub")
        # Handle both string and integer sub (backward compatibility)
        if sub is None:
            user_id = None
        elif isinstance(sub, str):
            user_id = int(sub)
        elif isinstance(sub, int):
            user_id = sub  # Old token format - backward compatibility
        else:
            user_id = None
        
        # #region agent log
        log_data = {"location": "auth.py:56", "message": "Token decoded successfully", "data": {"user_id": user_id, "sub": sub, "sub_type": type(sub).__name__, "has_exp": "exp" in payload}, "timestamp": time.time() * 1000, "sessionId": "debug-session", "runId": "run1", "hypothesisId": "AUTH10"}
        try:
            with open("/workspace/.cursor/debug.log", "a") as f:
                f.write(json.dumps(log_data) + "\n")
                f.flush()
        except:
            pass
        # #endregion
        
        if user_id is None:
            # #region agent log
            log_data = {"location": "auth.py:65", "message": "Token missing user_id", "timestamp": time.time() * 1000, "sessionId": "debug-session", "runId": "run1", "hypothesisId": "AUTH11"}
            try:
                with open("/workspace/.cursor/debug.log", "a") as f:
                    f.write(json.dumps(log_data) + "\n")
                    f.flush()
            except:
                pass
            # #endregion
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return {"user_id": user_id, "token": token}
    except JWTError as e:
        # #region agent log
        error_msg = str(e)
        is_subject_error = "Subject must be a string" in error_msg or "sub" in error_msg.lower()
        log_data = {"location": "auth.py:95", "message": "JWT decode failed", "data": {"error": error_msg, "error_type": type(e).__name__, "is_subject_error": is_subject_error}, "timestamp": time.time() * 1000, "sessionId": "debug-session", "runId": "run1", "hypothesisId": "AUTH12"}
        try:
            with open("/workspace/.cursor/debug.log", "a") as f:
                f.write(json.dumps(log_data) + "\n")
                f.flush()
        except:
            pass
        # #endregion
        
        # Provide helpful error message for old token format
        if is_subject_error:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Please log out and log back in to refresh your authentication token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

