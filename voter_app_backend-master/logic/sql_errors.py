"""Log and format MySQL errors for API handlers."""
import logging

logger = logging.getLogger(__name__)


def log_sql_error(exc: BaseException, *, context: str = "") -> None:
    prefix = f"{context}: " if context else ""
    logger.exception("%sSQL error: %s", prefix, exc)


def sql_error_response(exc: BaseException, *, context: str = ""):
    """Return stable `{ error, exception }` payload and log the full traceback."""
    log_sql_error(exc, context=context)
    return {"error": "SQL query fail", "exception": str(exc)}, 500
