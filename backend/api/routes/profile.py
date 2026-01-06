"""User profile routes for Golf Caddie."""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, Dict, Any

from backend.db.session import get_async_session
from backend.db.models import UserProfile
from backend.lib.auth import verify_token, security

router = APIRouter(prefix="/profile", tags=["profile"])


class ProfileUpdateRequest(BaseModel):
    """Profile update request."""
    handicap: Optional[int] = None
    club_ranges: Optional[Dict[str, Any]] = None
    club_confidence: Optional[Dict[str, int]] = None  # 0 = don't have, 1-5 = confidence level
    playstyle_preferences: Optional[Dict[str, Any]] = None


class ProfileResponse(BaseModel):
    """Profile response."""
    user_id: int
    handicap: Optional[int] = None
    club_ranges: Optional[Dict[str, Any]] = None
    club_confidence: Optional[Dict[str, int]] = None
    playstyle_preferences: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


@router.get("", response_model=ProfileResponse)
async def get_profile(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_async_session),
) -> ProfileResponse:
    """Get user profile."""
    token_data = await verify_token(credentials)
    user_id = token_data["user_id"]
    
    result = await db.execute(select(UserProfile).where(UserProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )
    
    return ProfileResponse(
        user_id=profile.user_id,
        handicap=profile.handicap,
        club_ranges=profile.club_ranges,
        club_confidence=profile.club_confidence,
        playstyle_preferences=profile.playstyle_preferences,
    )


@router.put("", response_model=ProfileResponse)
async def update_profile(
    request: ProfileUpdateRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_async_session),
) -> ProfileResponse:
    """Update user profile."""
    token_data = await verify_token(credentials)
    user_id = token_data["user_id"]
    
    result = await db.execute(select(UserProfile).where(UserProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )
    
    # Update fields
    if request.handicap is not None:
        profile.handicap = request.handicap
    if request.club_ranges is not None:
        profile.club_ranges = request.club_ranges
    if request.club_confidence is not None:
        profile.club_confidence = request.club_confidence
    if request.playstyle_preferences is not None:
        profile.playstyle_preferences = request.playstyle_preferences
    
    await db.commit()
    await db.refresh(profile)
    
    return ProfileResponse(
        user_id=profile.user_id,
        handicap=profile.handicap,
        club_ranges=profile.club_ranges,
        club_confidence=profile.club_confidence,
        playstyle_preferences=profile.playstyle_preferences,
    )

