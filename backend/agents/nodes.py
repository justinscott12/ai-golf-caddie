"""LangGraph nodes for Golf Caddie strategy workflow."""

import os
import base64
from typing import Literal, Optional, Dict, Any
from dotenv import load_dotenv

# Load environment variables before initializing LLMs
load_dotenv()

from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from backend.agents.state import StrategyState
from backend.lib.logging import get_logger
from backend.lib.handicap_adjustments import get_handicap_adjustments

logger = get_logger("agents.nodes")

# Pydantic models for strategy generation
class ShotStrategy(BaseModel):
    """Model for shot-specific strategy."""
    club: str = Field(..., description="Recommended club")
    target: str = Field(..., description="Target area description")
    reasoning: str = Field(..., description="Reasoning for this strategy")
    adjustments: Optional[str] = Field(None, description="Handicap-based adjustments applied")


class HoleStrategy(BaseModel):
    """Model for complete hole strategy."""
    hole_number: int
    teebox_strategy: ShotStrategy
    fairway_strategy: Optional[ShotStrategy] = None
    chip_strategy: Optional[ShotStrategy] = None


class SimpleHoleStrategy(BaseModel):
    """Model for simplified single hole strategy (no hole_number)."""
    teebox_strategy: ShotStrategy
    fairway_strategy: Optional[ShotStrategy] = None
    chip_strategy: Optional[ShotStrategy] = None


class PreRoundStrategy(BaseModel):
    """Model for pre-round strategy (all 18 holes)."""
    holes: list[HoleStrategy] = Field(..., description="Strategies for all 18 holes")


class UpdatedShotStrategy(BaseModel):
    """Model for updated shot strategy after in-round inputs."""
    club: str = Field(..., description="Updated club recommendation")
    target: str = Field(..., description="Updated target area")
    reasoning: str = Field(..., description="Reasoning including photo/conditions analysis")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score")


# Initialize LLMs
main_llm = ChatOpenAI(
    model=os.getenv("OPENAI_MODEL", "gpt-4o"),
    temperature=0,
    timeout=60.0,
    max_retries=2,
)

vision_llm = ChatOpenAI(
    model=os.getenv("OPENAI_VISION_MODEL", "gpt-4o"),
    temperature=0,
    timeout=60.0,
    max_retries=2,
)


async def analyze_user_profile_node(state: StrategyState) -> StrategyState:
    """Extract playing style, strengths, weaknesses from profile and determine handicap adjustments."""
    from langchain_core.prompts import ChatPromptTemplate
    
    profile = state.get("user_profile", {})
    handicap = profile.get("handicap", 18)
    
    # Get handicap adjustments
    adjustments = get_handicap_adjustments(handicap)
    state["handicap_adjusted_standards"] = adjustments
    
    logger.info("profile_analyzed", handicap=handicap, tier=adjustments["tier"])
    
    state["current_node"] = "analyze_user_profile"
    return state


async def fetch_course_data_node(state: StrategyState) -> StrategyState:
    """Retrieve course information (API or DB)."""
    # Course data should already be in state from API call
    # This node validates and enriches it if needed
    
    course_data = state.get("course_data", {})
    if not course_data:
        logger.warning("no_course_data")
    
    state["current_node"] = "fetch_course_data"
    return state


async def generate_hole_strategy_simple(
    profile: Any,
    hole_description: Any,
    effective_handicap: Optional[int] = None,
    feedback_summary: Optional[str] = None,
) -> Dict[str, Any]:
    """Generate strategy for a single hole based on user profile and hole description."""
    from langchain_core.prompts import ChatPromptTemplate
    from backend.lib.handicap_adjustments import get_handicap_adjustments
    
    # Use effective handicap if provided, otherwise use base handicap
    base_handicap = profile.handicap or 18
    handicap = effective_handicap if effective_handicap is not None else base_handicap
    club_ranges_raw = profile.club_ranges or {}
    club_confidence_raw = getattr(profile, 'club_confidence', None) or {}
    # Filter out clubs with confidence 0 (don't have) and only include clubs with confidence 1-5
    club_confidence = {k: v for k, v in club_confidence_raw.items() if v >= 1 and v <= 5}
    # Filter club_ranges to only include clubs with confidence > 0 (even if distance is 0)
    club_ranges = {k: v for k, v in club_ranges_raw.items() if club_confidence_raw.get(k, 3) > 0}
    adjustments = get_handicap_adjustments(handicap)
    
    # Build hole description string
    hole_desc_parts = [f"Par {hole_description.par}", f"{hole_description.yardage} yards"]
    if hole_description.hazards:
        hazard_desc = ", ".join([f"{h.type} on {h.location}" for h in hole_description.hazards])
        hole_desc_parts.append(f"Hazards: {hazard_desc}")
    if hole_description.wind:
        hole_desc_parts.append(f"Wind: {hole_description.wind}")
    if hole_description.lie_conditions:
        hole_desc_parts.append(f"Lie conditions: {hole_description.lie_conditions}")
    
    hole_description_text = ". ".join(hole_desc_parts)
    
    # Build feedback context for prompt
    feedback_section = ""
    if feedback_summary:
        feedback_section = f"""

LEARNING FROM USER FEEDBACK:
The following feedback from recent holes shows what has worked well and what hasn't. Use this to improve your recommendations:
{feedback_summary}

IMPORTANT: Adjust your strategy based on this feedback. If previous strategies were too aggressive, be more conservative. If they were too conservative and the player succeeded, consider being slightly more aggressive. Learn from what the player found helpful or unhelpful.
"""
    
    # Check if hazards are actually specified
    has_hazards = hole_description.hazards is not None and len(hole_description.hazards) > 0
    
    system_message = f"""You are an expert golf caddie AI. Generate a personalized strategy for a single golf hole.

Consider:
- Handicap: {{handicap}}
- Club ranges: {{club_ranges}}
- Club confidence levels: {{club_confidence}} (1-5 scale where 5 = very high confidence, 4 = HIGH confidence, 3 = medium confidence, 2 = low confidence, 1 = very low confidence. IMPORTANT: A confidence of 4 is HIGH confidence, NOT low. ALWAYS prefer clubs with confidence 4 or 5 over lower confidence clubs when distances are similar.)
- Handicap adjustments: {{adjustments}}
- Hole description: {{hole_description}}
{feedback_section}

CRITICAL RULES FOR TEEBOX STRATEGY:
- For par 4 holes over 350 yards, ALWAYS recommend the driver if the player has confidence 4 or 5 in the driver, regardless of handicap. The driver is essential for reaching long par 4s in regulation.
- For par 5 holes, ALWAYS recommend the driver if confidence is 4 or 5, as distance is crucial.
- Only avoid the driver if confidence is 3 or lower{f", OR if there are severe hazards specified in the hole description that make accuracy more important than distance" if has_hazards else ""}.
- Do NOT say "low confidence" if the confidence level is 4 or 5 - these are HIGH confidence levels.
- IMPORTANT: Do NOT mention or assume hazards exist unless they are explicitly listed in the hole description. Only reference hazards if they are provided in the hole description.

Provide strategies for:
1. Teebox strategy: Club selection, target area{f", hazard avoidance" if has_hazards else " (considering fairway shape)"}
2. Fairway approach strategy (if applicable): Expected landing zones, club selection
3. Chip/green approach strategy (if applicable): When to go for pin vs. center of green

Apply handicap-based adjustments:
- High handicap (15+): Wider targets{f", avoid hazards" if has_hazards else ""}, conservative play, center of green
- Mid handicap (8-14): Balanced risk/reward, pin accessible when safe
- Low handicap (0-7): Aggressive pin hunting, tighter targets, precision

Return a strategy for this single hole. DO NOT mention hazards in your reasoning unless they are explicitly provided in the hole description."""
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", system_message),
        ("user", "Generate strategy for this hole: {hole_description}"),
    ])
    
    chain = prompt | main_llm.with_structured_output(SimpleHoleStrategy)
    
    try:
        result = await chain.ainvoke({
            "handicap": handicap,
            "club_ranges": club_ranges,
            "club_confidence": club_confidence,
            "adjustments": adjustments,
            "hole_description": hole_description_text,
        })
        
        # Convert to dict format
        strategy_dict = {
            "teebox_strategy": result.teebox_strategy.model_dump(),
        }
        if result.fairway_strategy:
            strategy_dict["fairway_strategy"] = result.fairway_strategy.model_dump()
        if result.chip_strategy:
            strategy_dict["chip_strategy"] = result.chip_strategy.model_dump()
        
        logger.info("hole_strategy_generated", handicap=handicap)
        return strategy_dict
    except Exception as e:
        logger.error("strategy_generation_failed", error=str(e), exc_info=True)
        # Fallback: create basic strategy
        return {
            "teebox_strategy": {
                "club": "Unknown",
                "target": "Unknown",
                "reasoning": "Strategy generation failed",
            }
        }


async def generate_pre_round_strategy_node(state: StrategyState) -> StrategyState:
    """Create personalized strategy for all 18 holes including teebox, fairway, and chip strategies."""
    from langchain_core.prompts import ChatPromptTemplate
    
    profile = state.get("user_profile", {})
    course_data = state.get("course_data", {})
    adjustments = state.get("handicap_adjusted_standards", {})
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are an expert golf caddie AI. Generate personalized hole-by-hole strategies for a golfer.

Consider:
- Handicap: {handicap}
- Club ranges: {club_ranges}
- Playstyle: {playstyle}
- Handicap adjustments: {adjustments}
- Course data: {course_data}

For each hole, provide:
1. Teebox strategy: Club selection, target area, hazard avoidance
2. Fairway approach strategy: Expected landing zones, club selection
3. Chip/green approach strategy: When to go for pin vs. center of green

Apply handicap-based adjustments:
- High handicap (15+): Wider targets, avoid hazards, conservative play, center of green
- Mid handicap (8-14): Balanced risk/reward, pin accessible when safe
- Low handicap (0-7): Aggressive pin hunting, tighter targets, precision

Return strategies for all 18 holes."""),
        ("user", "Generate pre-round strategy for all 18 holes."),
    ])
    
    chain = prompt | main_llm.with_structured_output(PreRoundStrategy)
    
    try:
        result = await chain.ainvoke({
            "handicap": profile.get("handicap", 18),
            "club_ranges": profile.get("club_ranges", {}),
            "playstyle": profile.get("playstyle_preferences", {}),
            "adjustments": adjustments,
            "course_data": course_data,
        })
        
        state["pre_round_strategy"] = {
            "holes": [hole.model_dump() for hole in result.holes]
        }
        logger.info("pre_round_strategy_generated", holes_count=len(result.holes))
    except Exception as e:
        logger.error("strategy_generation_failed", error=str(e), exc_info=True)
        # Fallback: create basic strategy structure
        state["pre_round_strategy"] = {"holes": []}
    
    state["current_node"] = "generate_pre_round_strategy"
    return state


async def analyze_shot_photo_node(state: StrategyState) -> StrategyState:
    """Use vision model to identify hazards, green position, pin location (works for all shot types)."""
    photo_base64 = state.get("shot_location_photo")
    shot_type = state.get("current_shot_type", "teebox")
    
    if not photo_base64:
        logger.info("no_photo_provided", shot_type=shot_type)
        state["current_node"] = "analyze_shot_photo"
        return state
    
    # Decode base64 if needed
    try:
        if photo_base64.startswith("data:image"):
            # Remove data URL prefix
            photo_base64 = photo_base64.split(",")[1]
        
        image_data = base64.b64decode(photo_base64)
        
        # Use vision model to analyze
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        
        analysis_prompt = {
            "teebox": "Analyze this teebox photo. Identify: green position, bunker locations, water hazards, fairway shape, landing zones.",
            "fairway": "Analyze this fairway shot photo. Identify: pin position, green contours, hazards around green, approach angles.",
            "chip": "Analyze this chip shot photo. Identify: green slope, pin location, fringe conditions, landing spots.",
        }.get(shot_type, "Analyze this golf course photo and identify relevant features.")
        
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": analysis_prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{photo_base64}"},
                        },
                    ],
                }
            ],
            max_tokens=500,
        )
        
        photo_analysis = response.choices[0].message.content
        state["execution_plan"] = f"Photo analysis: {photo_analysis}"
        logger.info("photo_analyzed", shot_type=shot_type)
        
    except Exception as e:
        logger.error("photo_analysis_failed", error=str(e), exc_info=True)
        state["execution_plan"] = "Photo analysis failed, proceeding without visual data"
    
    state["current_node"] = "analyze_shot_photo"
    return state


async def adjust_for_handicap_node(state: StrategyState) -> StrategyState:
    """Apply handicap-based standards before final strategy generation."""
    # Handicap adjustments already applied in analyze_user_profile_node
    # This node ensures they're properly incorporated
    
    adjustments = state.get("handicap_adjusted_standards", {})
    if not adjustments:
        profile = state.get("user_profile", {})
        handicap = profile.get("handicap", 18)
        adjustments = get_handicap_adjustments(handicap)
        state["handicap_adjusted_standards"] = adjustments
    
    state["current_node"] = "adjust_for_handicap"
    return state


async def incorporate_conditions_node(state: StrategyState) -> StrategyState:
    """Factor in weather, distances, photo analysis, lie conditions."""
    # This node synthesizes all conditions into a summary for strategy generation
    conditions_summary = {
        "distances": state.get("distance_estimates", {}),
        "weather": state.get("weather_conditions", {}),
        "lie": state.get("lie_conditions", {}),
        "photo_analysis": state.get("execution_plan", ""),
    }
    
    state["execution_plan"] = f"Conditions: {conditions_summary}"
    state["current_node"] = "incorporate_conditions"
    return state


async def update_shot_strategy_node(state: StrategyState) -> StrategyState:
    """Revise strategy for current shot type with new context (teebox/fairway/chip specific)."""
    from langchain_core.prompts import ChatPromptTemplate
    
    profile = state.get("user_profile", {})
    adjustments = state.get("handicap_adjusted_standards", {})
    shot_type = state.get("current_shot_type", "teebox")
    conditions = state.get("execution_plan", "")
    
    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are an expert golf caddie AI. Update the strategy for a {shot_type} shot based on current conditions.

Handicap: {handicap}
Handicap adjustments: {adjustments}
Current conditions: {conditions}

Provide updated strategy with:
- Club recommendation
- Target area
- Reasoning (including how conditions affect the decision)
- Confidence score (0.0 to 1.0)

Apply handicap-based adjustments:
- High handicap: Conservative, wider targets, avoid hazards
- Mid handicap: Balanced approach
- Low handicap: Aggressive when conditions allow"""),
        ("user", "Update strategy for {shot_type} shot."),
    ])
    
    chain = prompt | main_llm.with_structured_output(UpdatedShotStrategy)
    
    try:
        result = await chain.ainvoke({
            "shot_type": shot_type,
            "handicap": profile.get("handicap", 18),
            "adjustments": adjustments,
            "conditions": conditions,
        })
        
        state["updated_strategy"] = result.model_dump()
        logger.info("shot_strategy_updated", shot_type=shot_type, confidence=result.confidence)
    except Exception as e:
        logger.error("strategy_update_failed", error=str(e), exc_info=True)
        state["updated_strategy"] = {"club": "Unknown", "target": "Unknown", "reasoning": "Strategy update failed", "confidence": 0.0}
    
    state["current_node"] = "update_shot_strategy"
    return state


async def validate_strategy_node(state: StrategyState) -> StrategyState:
    """Self-critique to ensure strategy is actionable and appropriate for handicap level."""
    strategy = state.get("updated_strategy", {})
    confidence = strategy.get("confidence", 0.0)
    
    # Basic validation: check confidence score
    if confidence < 0.5:
        logger.warning("low_confidence_strategy", confidence=confidence)
    
    state["current_node"] = "validate_strategy"
    return state


def should_continue_after_validation(state: StrategyState) -> Literal["end", "retry"]:
    """Determine if strategy validation passed or needs retry."""
    strategy = state.get("updated_strategy", {})
    confidence = strategy.get("confidence", 0.0)
    iteration = state.get("iteration_count", 0)
    
    # Retry if low confidence and haven't exceeded max iterations
    if confidence < 0.5 and iteration < 3:
        return "retry"
    return "end"

