"""LangGraph state schema for Golf Caddie strategy workflow."""

from typing import TypedDict, Optional, Dict, Any


class StrategyState(TypedDict):
    """State schema for the Golf Caddie strategy graph."""
    
    # User profile
    user_profile: Dict[str, Any]  # Handicap, club ranges, playstyle preferences
    
    # Course data
    course_data: Dict[str, Any]  # Course name, hole details, par, yardage
    
    # Pre-round strategy
    pre_round_strategy: Optional[Dict[str, Any]]  # Initial hole-by-hole strategies (18 holes)
    
    # Current hole/shot context
    current_hole: Optional[int]  # Active hole number during round
    current_shot_type: Optional[str]  # "teebox", "fairway", "chip", or "putt"
    
    # Shot inputs
    shot_location_photo: Optional[str]  # Base64 image data from user
    distance_estimates: Optional[Dict[str, Any]]  # Distances to pin, hazards, etc.
    lie_conditions: Optional[Dict[str, Any]]  # Ball lie (fairway, rough, sand) and quality
    weather_conditions: Optional[Dict[str, Any]]  # Wind speed/direction, temperature, precipitation
    
    # Strategy outputs
    updated_strategy: Optional[Dict[str, Any]]  # Revised strategy after in-round inputs
    handicap_adjusted_standards: Optional[Dict[str, Any]]  # Strategy adjustments based on handicap
    
    # Execution tracking
    thread_id: str  # LangGraph thread identifier
    execution_plan: Optional[str]  # Agent reasoning trace
    current_node: Optional[str]  # Current node name for tracing
    iteration_count: int  # Track self-correction iterations

