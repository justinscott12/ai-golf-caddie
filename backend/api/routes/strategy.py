"""Strategy routes for Golf Caddie."""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, Dict, Any, List

from backend.db.session import get_async_session
from backend.db.models import UserProfile
from backend.lib.auth import verify_token, security
from backend.agents.nodes import generate_hole_strategy_simple
from backend.lib.effective_handicap import calculate_effective_handicap
from backend.lib.feedback_history import get_recent_feedback_history

router = APIRouter(prefix="/strategy", tags=["strategy"])


class HazardInfo(BaseModel):
    """Hazard information."""
    type: str
    location: str


class HoleDescriptionRequest(BaseModel):
    """Hole description request."""
    par: int
    yardage: int
    hazards: Optional[List[HazardInfo]] = None  # List of hazards, can have multiple of same type
    wind: Optional[str] = None
    lie_conditions: Optional[str] = None
    current_round_id: Optional[int] = None  # Optional current round ID for immediate feedback usage


class ShotStrategyResponse(BaseModel):
    """Shot strategy response."""
    club: str
    target: str
    reasoning: str


class HoleStrategyResponse(BaseModel):
    """Complete hole strategy response."""
    teebox_strategy: ShotStrategyResponse
    fairway_strategy: Optional[ShotStrategyResponse] = None
    chip_strategy: Optional[ShotStrategyResponse] = None


@router.post("", response_model=HoleStrategyResponse)
async def get_strategy(
    request: HoleDescriptionRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_async_session),
) -> HoleStrategyResponse:
    """Generate strategy for a hole based on user profile and hole description."""
    # Authenticate user
    token_data = await verify_token(credentials)
    user_id = token_data["user_id"]
    
    # Fetch user profile
    result = await db.execute(select(UserProfile).where(UserProfile.user_id == user_id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found. Please set up your profile first.",
        )
    
    # Calculate effective handicap based on feedback
    base_handicap = profile.handicap or 18
    effective_handicap = await calculate_effective_handicap(base_handicap, user_id, db)
    
    # Fetch feedback history for AI learning
    feedback_history = await get_recent_feedback_history(
        user_id=user_id,
        db=db,
        current_round_id=request.current_round_id,
    )
    feedback_summary = feedback_history.get("formatted_summary", None)
    
    # Generate strategy
    try:
        strategy = await generate_hole_strategy_simple(
            profile,
            request,
            effective_handicap,
            feedback_summary=feedback_summary,
        )
        return HoleStrategyResponse(**strategy)
    except Exception:
        # Details are logged in generate_hole_strategy_simple; don't leak provider errors to clients.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not generate a strategy right now. Please try again.",
        )

