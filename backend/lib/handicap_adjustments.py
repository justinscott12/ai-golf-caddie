"""Handicap-based strategy adjustment rules for Golf Caddie."""

from typing import Dict, Any


def get_handicap_tier(handicap: int) -> str:
    """Get handicap tier (high, mid, low)."""
    if handicap >= 15:
        return "high"
    elif handicap >= 8:
        return "mid"
    else:
        return "low"


def get_handicap_adjustments(handicap: int) -> Dict[str, Any]:
    """
    Get handicap-based strategy adjustments.
    
    Returns adjustment rules based on handicap level.
    """
    tier = get_handicap_tier(handicap)
    
    adjustments = {
        "tier": tier,
        "target_width": {
            "high": "wide",  # Aim for center of fairway/green
            "mid": "moderate",  # Balanced approach
            "low": "tight",  # Aggressive pin hunting
        }[tier],
        "hazard_avoidance": {
            "high": "maximum",  # Avoid hazards at all costs
            "mid": "moderate",  # Balanced risk/reward
            "low": "calculated",  # Risk/reward calculations favor birdies
        }[tier],
        "club_selection": {
            "high": "conservative",  # Club up for safety
            "mid": "standard",  # Standard based on distance
            "low": "precision",  # Precision club selection
        }[tier],
        "green_approach": {
            "high": "center",  # Always center of green
            "mid": "selective",  # Pin accessible when safe
            "low": "aggressive",  # Aggressive pin hunting
        }[tier],
        "risk_tolerance": {
            "high": "low",  # Focus on avoiding big numbers
            "mid": "moderate",  # Balanced
            "low": "high",  # Favor birdie opportunities
        }[tier],
    }
    
    return adjustments

