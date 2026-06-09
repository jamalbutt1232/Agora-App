"""Log and format API errors for handlers."""
from __future__ import annotations

import logging

logger = logging.getLogger(__name__)


def log_handler_error(exc: BaseException, *, context: str = "") -> None:
    """Log full traceback server-side; never expose details to clients."""
    if context:
        logger.exception("%s", context, exc_info=exc)
    else:
        logger.exception("handler error", exc_info=exc)


def sql_error_response(exc: BaseException, *, context: str = ""):
    """Return client-safe SQL error payload and log the full traceback."""
    log_handler_error(exc, context=context or "SQL query fail")
    return {"error": "SQL query fail"}, 500


def invalid_post_response(exc: BaseException, *, context: str = ""):
    log_handler_error(exc, context=context or "incorrect post variables")
    return {"error": "incorrect post variables"}, 400


def invalid_request_response(
    exc: BaseException,
    *,
    context: str = "",
    message: str = "invalid request",
    status: int = 400,
):
    log_handler_error(exc, context=context or message)
    return {"error": message}, status
