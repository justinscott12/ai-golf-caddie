"""Image analysis utilities for Golf Caddie."""

import os
import base64
from typing import Dict, Any, Optional

from openai import AsyncOpenAI
from backend.lib.logging import get_logger

logger = get_logger("lib.image_analysis")


async def analyze_golf_photo(
    photo_base64: str,
    shot_type: str = "teebox"
) -> Dict[str, Any]:
    """
    Analyze golf course photo using vision model.
    
    Args:
        photo_base64: Base64 encoded image data
        shot_type: Type of shot (teebox, fairway, chip, course_hole)
    
    Returns:
        Dictionary with analysis results
    """
    client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    analysis_prompts = {
        "teebox": "Analyze this teebox photo. Identify: green position, bunker locations, water hazards, fairway shape, landing zones.",
        "fairway": "Analyze this fairway shot photo. Identify: pin position, green contours, hazards around green, approach angles.",
        "chip": "Analyze this chip shot photo. Identify: green slope, pin location, fringe conditions, landing spots.",
        "course_hole": """Analyze this golf hole photo from the tee box or course overview. Extract the following information:
1. Par (3, 4, or 5) - look for signage or estimate from hole length
2. Yardage/distance to the green - look for yardage markers, signs, or estimate from visual cues
3. Distances to hazards:
   - Distance to pin/green
   - Distance to water hazards
   - Distance to bunkers
4. Hole layout: fairway shape, green position, hazard locations
5. Any visible course features: trees, rough, out of bounds markers

Provide the information in a structured format that can be parsed. If you see yardage markers or signs, use those exact numbers. If estimating, indicate it's an estimate.""",
    }
    
    prompt = analysis_prompts.get(shot_type, "Analyze this golf course photo and identify relevant features.")
    
    try:
        # Remove data URL prefix if present
        if photo_base64.startswith("data:image"):
            photo_base64 = photo_base64.split(",")[1]
        
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{photo_base64}"},
                        },
                    ],
                }
            ],
            max_tokens=500,
        )
        
        analysis_text = response.choices[0].message.content
        
        return {
            "analysis": analysis_text,
            "shot_type": shot_type,
            "success": True,
        }
    except Exception as e:
        logger.error("photo_analysis_failed", error=str(e), exc_info=True)
        return {
            "analysis": None,
            "shot_type": shot_type,
            "success": False,
            "error": str(e),
        }

