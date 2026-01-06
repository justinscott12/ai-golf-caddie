"""Course service for Golf Caddie."""

import os
from typing import List, Dict, Any, Optional
import httpx
from backend.lib.logging import get_logger

logger = get_logger("services.course_service")


async def search_external_course_api(query: str) -> List[Dict[str, Any]]:
    """
    Search external golf course API.
    
    Free options (no API key required):
    - OpenStreetMap Overpass API (free, open data)
    
    Paid options (requires API key):
    - GolfCourseAPI (golfcourseapi.com) - requires GOLF_COURSE_API_KEY
    - GolfAPI.io - requires GOLF_API_IO_KEY
    
    Returns list of course dictionaries with: name, location, course_data, source
    """
    results = []
    
    # FREE: Try OpenStreetMap Overpass API first (no API key needed!)
    try:
        # Overpass API query to find golf courses matching the search term
        # Escape special characters in query for Overpass QL
        safe_query = query.replace('"', '\\"').replace("'", "\\'")
        
        overpass_query = f"""
        [out:json][timeout:15];
        (
          way["leisure"="golf_course"]["name"~"{safe_query}",i];
          relation["leisure"="golf_course"]["name"~"{safe_query}",i];
          node["leisure"="golf_course"]["name"~"{safe_query}",i];
        );
        out center meta;
        """
        
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                "https://overpass-api.de/api/interpreter",
                content=overpass_query,
                headers={"Content-Type": "text/plain"}
            )
            if response.status_code == 200:
                data = response.json()
                for element in data.get("elements", []):
                    if element.get("type") in ["way", "relation", "node"]:
                        tags = element.get("tags", {})
                        name = tags.get("name", "Unnamed Golf Course")
                        
                        # Skip if name doesn't contain query (case-insensitive)
                        if safe_query.lower() not in name.lower():
                            continue
                        
                        # Build location string
                        location_parts = []
                        if tags.get("addr:city"):
                            location_parts.append(tags.get("addr:city"))
                        if tags.get("addr:state"):
                            location_parts.append(tags.get("addr:state"))
                        elif tags.get("addr:province"):
                            location_parts.append(tags.get("addr:province"))
                        if tags.get("addr:country"):
                            location_parts.append(tags.get("addr:country"))
                        elif tags.get("addr:country_code"):
                            location_parts.append(tags.get("addr:country_code").upper())
                        
                        location = ", ".join(location_parts) if location_parts else tags.get("addr:full", "")
                        
                        # Get center coordinates if available
                        center = element.get("center") or {}
                        lat = center.get("lat") if isinstance(center, dict) else element.get("lat")
                        lon = center.get("lon") if isinstance(center, dict) else element.get("lon")
                        
                        # Get additional info from tags
                        website = tags.get("website") or tags.get("url")
                        phone = tags.get("phone") or tags.get("contact:phone")
                        
                        results.append({
                            "name": name,
                            "location": location or "Unknown Location",
                            "course_data": {
                                "holes": [],  # OSM doesn't have hole details
                                "par": None,
                                "yardage": None,
                                "external_id": f"osm_{element.get('id')}",
                                "coordinates": {"lat": lat, "lon": lon} if lat and lon else None,
                                "website": website,
                                "phone": phone,
                                "osm_tags": {k: v for k, v in tags.items() if k.startswith("addr:") or k in ["website", "phone", "contact:phone", "url"]},  # Store relevant tags
                            },
                            "source": "openstreetmap",
                        })
                
                # Remove duplicates based on name and location
                seen = set()
                unique_results = []
                for course in results:
                    key = (course["name"].lower(), course["location"].lower())
                    if key not in seen:
                        seen.add(key)
                        unique_results.append(course)
                
                results = unique_results[:20]  # Limit to 20 results
                logger.info("openstreetmap_search_success", query=query, count=len(results))
    except Exception as e:
        logger.warning("openstreetmap_search_failed", query=query, error=str(e))
    
    # Try GolfCourseAPI if API key is provided (optional, for more detailed data)
    golf_course_api_key = os.getenv("GOLF_COURSE_API_KEY")
    if golf_course_api_key:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    "https://golf-course-api.com/api/v1/courses",
                    params={"q": query, "limit": 20},
                    headers={"X-API-Key": golf_course_api_key}
                )
                if response.status_code == 200:
                    data = response.json()
                    for course in data.get("courses", []):
                        results.append({
                            "name": course.get("name", ""),
                            "location": f"{course.get('city', '')}, {course.get('state', '')} {course.get('country', '')}".strip(", "),
                            "course_data": {
                                "holes": course.get("holes", []),
                                "par": course.get("par"),
                                "yardage": course.get("yardage"),
                                "external_id": course.get("id"),
                            },
                            "source": "golfcourseapi",
                        })
                    logger.info("golfcourseapi_search_success", query=query, count=len(results))
        except Exception as e:
            logger.warning("golfcourseapi_search_failed", query=query, error=str(e))
    
    # Try GolfAPI.io as fallback (optional)
    golf_api_io_key = os.getenv("GOLF_API_IO_KEY")
    if golf_api_io_key and not results:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    "https://api.golfapi.io/v1/courses/search",
                    params={"query": query, "limit": 20},
                    headers={"Authorization": f"Bearer {golf_api_io_key}"}
                )
                if response.status_code == 200:
                    data = response.json()
                    for course in data.get("data", []):
                        results.append({
                            "name": course.get("name", ""),
                            "location": course.get("location", ""),
                            "course_data": {
                                "holes": course.get("holes", []),
                                "par": course.get("par"),
                                "yardage": course.get("yardage"),
                                "external_id": course.get("id"),
                            },
                            "source": "golfapiio",
                        })
                    logger.info("golfapiio_search_success", query=query, count=len(results))
        except Exception as e:
            logger.warning("golfapiio_search_failed", query=query, error=str(e))
    
    if not results:
        logger.info("no_courses_found", query=query)
    
    return results


async def get_course_data(course_id: int) -> Optional[Dict[str, Any]]:
    """Get course data by ID."""
    # Placeholder - would fetch from database or API
    return None

