"""Round routes for Golf Caddie."""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import Optional, List, Dict, Any
from datetime import datetime

from backend.db.session import get_async_session
from backend.db.models import User, Course, Round, RoundHole
from backend.lib.auth import verify_token, security

router = APIRouter(prefix="/rounds", tags=["rounds"])

class HoleData(BaseModel):
    """Hole data for round creation."""
    hole_number: int
    strategy: Dict[str, Any]
    feedback_rating: Optional[int] = Field(None, ge=1, le=5)
    feedback_text: Optional[str] = None

class CreateRoundRequest(BaseModel):
    """Create round request."""
    course_name: str
    holes: List[HoleData]
    round_feedback_text: Optional[str] = None

class RoundResponse(BaseModel):
    """Round response."""
    id: int
    course_name: str
    round_date: datetime
    status: str

@router.post("", response_model=RoundResponse)
async def create_round(
    request: CreateRoundRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_async_session),
) -> RoundResponse:
    """Create and save a round with holes."""
    token_data = await verify_token(credentials)
    user_id = token_data["user_id"]
    
    # Find or create course
    result = await db.execute(
        select(Course).where(Course.name == request.course_name)
    )
    course = result.scalar_one_or_none()
    
    if not course:
        # Create new course with minimal data
        course = Course(
            name=request.course_name,
            location=None,
            course_data={},  # Empty course data for manual rounds
            source="manual",
        )
        db.add(course)
        await db.flush()  # Flush to get course.id
    
    # Create round
    round_obj = Round(
        user_id=user_id,
        course_id=course.id,
        round_date=datetime.utcnow(),
        status="completed",
        pre_round_strategy=None,
        round_feedback_text=request.round_feedback_text,
    )
    db.add(round_obj)
    await db.flush()  # Flush to get round_obj.id
    
    # Create round holes
    for hole_data in request.holes:
        round_hole = RoundHole(
            round_id=round_obj.id,
            hole_number=hole_data.hole_number,
            initial_strategy=hole_data.strategy,
            feedback_rating=hole_data.feedback_rating,
            feedback_text=hole_data.feedback_text,
        )
        db.add(round_hole)
    
    await db.commit()
    await db.refresh(round_obj)
    
    response = RoundResponse(
        id=round_obj.id,
        course_name=course.name,
        round_date=round_obj.round_date,
        status=round_obj.status,
    )
    return response

@router.get("", response_model=List[RoundResponse])
async def get_rounds(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_async_session),
) -> List[RoundResponse]:
    """Get all rounds for the authenticated user."""
    token_data = await verify_token(credentials)
    user_id = token_data["user_id"]
    
    # Fetch rounds with course information
    result = await db.execute(
        select(Round, Course)
        .join(Course, Round.course_id == Course.id)
        .where(Round.user_id == user_id)
        .order_by(desc(Round.round_date))
    )
    rounds_data = result.all()
    
    return [
        RoundResponse(
            id=round_obj.id,
            course_name=course.name,
            round_date=round_obj.round_date,
            status=round_obj.status,
        )
        for round_obj, course in rounds_data
    ]

