"""Effective handicap calculation based on feedback history."""

from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from backend.db.models import Round, RoundHole


async def calculate_effective_handicap(
    base_handicap: int,
    user_id: int,
    db: AsyncSession,
) -> int:
    """
    Calculate effective handicap based on recent feedback.
    
    Returns an adjusted handicap that reflects recent performance:
    - If average feedback < 3: increase handicap by 1-2 (worse performance)
    - If average feedback > 4: decrease handicap by 0.5-1 (better performance)
    
    Args:
        base_handicap: User's base handicap
        user_id: User ID
        db: Database session
    
    Returns:
        Effective handicap (adjusted from base)
    """
    # Get recent feedback (last 10 holes or last 5 rounds, whichever is more)
    recent_rounds_subquery = (
        select(Round.id)
        .where(Round.user_id == user_id)
        .where(Round.status == "completed")
        .order_by(desc(Round.round_date))
        .limit(5)
        .subquery()
    )
    
    # Get feedback ratings from recent rounds
    result = await db.execute(
        select(
            func.avg(RoundHole.feedback_rating).label("avg_feedback"),
            func.count(RoundHole.id).label("hole_count"),
        )
        .select_from(RoundHole)
        .join(recent_rounds_subquery, RoundHole.round_id == recent_rounds_subquery.c.id)
        .where(RoundHole.feedback_rating.isnot(None))
    )
    
    stats = result.first()
    
    if not stats or stats.hole_count == 0 or stats.avg_feedback is None:
        # No feedback history, use base handicap
        return base_handicap
    
    avg_feedback = float(stats.avg_feedback)
    
    # Adjust handicap based on feedback
    if avg_feedback < 3.0:
        # Poor performance: increase handicap (make it easier)
        adjustment = 2 if avg_feedback < 2.0 else 1
        effective_handicap = base_handicap + adjustment
    elif avg_feedback > 4.0:
        # Good performance: decrease handicap (make it harder)
        adjustment = 1 if avg_feedback > 4.5 else 0.5
        effective_handicap = max(0, base_handicap - adjustment)
    else:
        # Average performance: use base handicap
        effective_handicap = base_handicap
    
    return int(effective_handicap)

