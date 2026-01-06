"""Logging middleware for Golf Caddie API."""

import time
import uuid
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

from backend.lib.logging import get_logger

logger = get_logger("api.middleware.logging")


class LoggingMiddleware(BaseHTTPMiddleware):
    """Middleware to log all requests and responses."""

    async def dispatch(self, request: Request, call_next):
        """Process request and log details."""
        # Generate correlation ID
        correlation_id = str(uuid.uuid4())
        request.state.correlation_id = correlation_id

        # Log request
        start_time = time.time()
        logger.info(
            "request_started",
            method=request.method,
            path=request.url.path,
            correlation_id=correlation_id,
        )

        # #region agent log
        if request.url.path == "/rounds":
            import json
            try:
                with open('/workspace/.cursor/debug.log', 'a') as f:
                    f.write(json.dumps({"location":"middleware/logging.py:34","message":"Request to /rounds received","data":{"method":request.method,"path":request.url.path,"correlation_id":correlation_id},"timestamp":int(time.time()*1000),"sessionId":"debug-session","runId":"run1","hypothesisId":"ROUTE1"})+'\n')
            except:
                pass
        # #endregion

        # Process request
        try:
            response = await call_next(request)
            process_time = time.time() - start_time

            # Log response
            logger.info(
                "request_completed",
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                process_time=process_time,
                correlation_id=correlation_id,
            )
            
            # #region agent log
            if request.url.path == "/rounds":
                import json
                try:
                    with open('/workspace/.cursor/debug.log', 'a') as f:
                        f.write(json.dumps({"location":"middleware/logging.py:52","message":"Response for /rounds sent","data":{"method":request.method,"path":request.url.path,"status_code":response.status_code,"correlation_id":correlation_id},"timestamp":int(time.time()*1000),"sessionId":"debug-session","runId":"run1","hypothesisId":"ROUTE1"})+'\n')
                except:
                    pass
            # #endregion

            # Add correlation ID to response headers
            response.headers["X-Correlation-ID"] = correlation_id
            return response

        except Exception as e:
            process_time = time.time() - start_time
            logger.error(
                "request_failed",
                method=request.method,
                path=request.url.path,
                error=str(e),
                process_time=process_time,
                correlation_id=correlation_id,
                exc_info=True,
            )
            raise

