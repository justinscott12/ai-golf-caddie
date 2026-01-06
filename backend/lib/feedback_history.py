"""Feedback history retrieval and formatting for AI strategy generation."""

from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, and_
from backend.db.models import Round, RoundHole


async def get_recent_feedback_history(
    user_id: int,
    db: AsyncSession,
    current_round_id: Optional[int] = None,
    limit_holes: int = 20,
    limit_rounds: int = 5,
) -> Dict[str, Any]:
    """
    Retrieve and format recent feedback history for AI strategy generation.
    
    Args:
        user_id: User ID to fetch feedback for
        db: Database session
        current_round_id: Optional current round ID to separate current round feedback
        limit_holes: Maximum number of holes to include (default: 20)
        limit_rounds: Maximum number of rounds to consider (default: 5)
    
    Returns:
        Dictionary with:
        - current_round_feedback: List of feedback from current round (if applicable)
        - historical_feedback: List of feedback from past rounds
        - formatted_summary: Formatted string for AI prompts
    """
    # Get recent completed rounds
    recent_rounds_result = await db.execute(
        select(Round.id, Round.round_date, Round.round_feedback_text)
        .where(Round.user_id == user_id)
        .where(Round.status == "completed")
        .order_by(desc(Round.round_date))
        .limit(limit_rounds)
    )
    recent_rounds = recent_rounds_result.all()
    
    if not recent_rounds:
        return {
            "current_round_feedback": [],
            "historical_feedback": [],
            "formatted_summary": "",
        }
    
    # Separate current round from historical rounds
    current_round_ids = []
    historical_round_ids = []
    
    for round_data in recent_rounds:
        if current_round_id and round_data.id == current_round_id:
            current_round_ids.append(round_data.id)
        else:
            historical_round_ids.append(round_data.id)
    
    # Fetch feedback from holes
    all_round_ids = [r.id for r in recent_rounds]
    
    feedback_result = await db.execute(
        select(
            RoundHole.round_id,
            RoundHole.hole_number,
            RoundHole.feedback_text,
            RoundHole.initial_strategy,
        )
        .where(RoundHole.round_id.in_(all_round_ids))
        .where(RoundHole.feedback_text.isnot(None))
        .where(RoundHole.feedback_text != "")
        .order_by(desc(RoundHole.round_id), RoundHole.hole_number)
        .limit(limit_holes)
    )
    feedback_data = feedback_result.all()
    
    # Separate current round and historical feedback
    current_round_feedback = []
    historical_feedback = []
    
    for feedback in feedback_data:
        feedback_entry = {
            "round_id": feedback.round_id,
            "hole_number": feedback.hole_number,
            "feedback_text": feedback.feedback_text,
            "strategy": feedback.initial_strategy,
        }
        
        if feedback.round_id in current_round_ids:
            current_round_feedback.append(feedback_entry)
        else:
            historical_feedback.append(feedback_entry)
    
    # Format summary for AI prompts
    formatted_summary = _format_feedback_summary(
        current_round_feedback,
        historical_feedback,
        recent_rounds,
    )
    
    return {
        "current_round_feedback": current_round_feedback,
        "historical_feedback": historical_feedback,
        "formatted_summary": formatted_summary,
    }


def _format_feedback_summary(
    current_round_feedback: List[Dict[str, Any]],
    historical_feedback: List[Dict[str, Any]],
    recent_rounds: List[Any],
) -> str:
    """
    Format feedback into a concise summary for AI prompts.
    
    Args:
        current_round_feedback: Feedback from current round
        historical_feedback: Feedback from past rounds
        recent_rounds: Recent round data including round-level feedback
    
    Returns:
        Formatted string summarizing feedback patterns
    """
    if not current_round_feedback and not historical_feedback:
        return ""
    
    summary_parts = []
    
    # Current round feedback (immediate context)
    if current_round_feedback:
        summary_parts.append("=== Current Round Feedback ===")
        for feedback in current_round_feedback[:5]:  # Limit to 5 most recent
            hole_num = feedback.get("hole_number", "?")
            text = feedback.get("feedback_text", "")
            if text:
                # Truncate long feedback
                truncated = text[:200] + "..." if len(text) > 200 else text
                summary_parts.append(f"Hole {hole_num}: {truncated}")
    
    # Historical feedback (learning patterns)
    if historical_feedback:
        summary_parts.append("\n=== Recent Feedback Patterns ===")
        
        # Group by themes (simplified - could be enhanced with NLP)
        positive_feedback = []
        negative_feedback = []
        neutral_feedback = []
        
        for feedback in historical_feedback[:10]:  # Limit to 10 most recent
            text = feedback.get("feedback_text", "").lower()
            hole_num = feedback.get("hole_number", "?")
            truncated = text[:150] + "..." if len(text) > 150 else text
            
            # Simple sentiment detection (can be enhanced)
            if any(word in text for word in ["good", "great", "helped", "useful", "accurate", "correct", "worked"]):
                positive_feedback.append(f"Hole {hole_num}: {truncated}")
            elif any(word in text for word in ["bad", "wrong", "didn't help", "unhelpful", "incorrect", "missed"]):
                negative_feedback.append(f"Hole {hole_num}: {truncated}")
            else:
                neutral_feedback.append(f"Hole {hole_num}: {truncated}")
        
        if positive_feedback:
            summary_parts.append("What worked well:")
            summary_parts.extend(positive_feedback[:3])  # Top 3 positive
        
        if negative_feedback:
            summary_parts.append("\nWhat didn't work:")
            summary_parts.extend(negative_feedback[:3])  # Top 3 negative
        
        if neutral_feedback and len(positive_feedback) + len(negative_feedback) < 3:
            summary_parts.append("\nOther feedback:")
            summary_parts.extend(neutral_feedback[:2])
    
    # Round-level feedback
    round_feedback_texts = [
        r.round_feedback_text for r in recent_rounds
        if r.round_feedback_text and r.round_feedback_text.strip()
    ]
    if round_feedback_texts:
        summary_parts.append("\n=== Overall Round Feedback ===")
        for rf_text in round_feedback_texts[:2]:  # Last 2 rounds
            truncated = rf_text[:200] + "..." if len(rf_text) > 200 else rf_text
            summary_parts.append(f"Round summary: {truncated}")
    
    return "\n".join(summary_parts)

