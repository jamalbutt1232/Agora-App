"""Global Flask error handling — safe JSON responses and request tracing."""
from __future__ import annotations

import logging
import os
import uuid

import mysql.connector
from flask import Flask, g, jsonify, request
from werkzeug.exceptions import HTTPException

logger = logging.getLogger(__name__)

_HTTP_SAFE_MESSAGES: dict[int, str] = {
    400: "bad request",
    401: "unauthorized",
    403: "forbidden",
    404: "not found",
    405: "method not allowed",
    409: "conflict",
    429: "too many requests",
    500: "internal server error",
    503: "service unavailable",
}


def flask_debug_enabled() -> bool:
    return os.environ.get("FLASK_DEBUG", "0").lower() in (
        "1",
        "true",
        "yes",
        "on",
    )


def _request_id() -> str:
    return getattr(g, "request_id", "")


def _safe_json(message: str, status: int):
    payload: dict[str, str] = {"error": message}
    rid = _request_id()
    if rid:
        payload["requestId"] = rid
    response = jsonify(payload)
    response.status_code = status
    return response


def _http_message(exc: HTTPException) -> str:
    code = exc.code or 500
    if code in _HTTP_SAFE_MESSAGES:
        return _HTTP_SAFE_MESSAGES[code]
    desc = (exc.description or "").strip()
    if desc and "<" not in desc and len(desc) <= 200:
        return desc
    return _HTTP_SAFE_MESSAGES.get(code, "request failed")


def handle_http_exception(exc: HTTPException):
    code = exc.code or 500
    if code >= 500:
        logger.exception(
            "HTTP %s [%s] %s %s",
            code,
            _request_id(),
            request.method,
            request.path,
            exc_info=exc,
        )
    else:
        logger.warning(
            "HTTP %s [%s] %s %s — %s",
            code,
            _request_id(),
            request.method,
            request.path,
            _http_message(exc),
        )
    return _safe_json(_http_message(exc), code)


def handle_mysql_error(exc: mysql.connector.Error):
    logger.exception(
        "MySQL error [%s] %s %s",
        _request_id(),
        request.method,
        request.path,
        exc_info=exc,
    )
    return _safe_json("SQL query fail", 500)


def handle_generic_exception(exc: Exception):
    logger.exception(
        "Unhandled exception [%s] %s %s",
        _request_id(),
        request.method,
        request.path,
        exc_info=exc,
    )
    return _safe_json("internal server error", 500)


def _assign_request_id():
    incoming = (request.headers.get("X-Request-ID") or "").strip()
    g.request_id = incoming or str(uuid.uuid4())


def _attach_request_id(response):
    rid = getattr(g, "request_id", None)
    if rid:
        response.headers["X-Request-ID"] = rid
    return response


def register_error_middleware(app: Flask, api=None) -> None:
    """Register request IDs and global JSON error handlers on the Flask app."""
    app.config["DEBUG"] = flask_debug_enabled()

    app.before_request(_assign_request_id)
    app.after_request(_attach_request_id)

    handlers = (
        (HTTPException, handle_http_exception),
        (mysql.connector.Error, handle_mysql_error),
        (Exception, handle_generic_exception),
    )

    for exc_type, handler in handlers:
        app.register_error_handler(exc_type, handler)

    if api is not None:
        original_handle_error = api.handle_error

        def _restful_handle_error(e):
            for exc_type, handler in handlers:
                if isinstance(e, exc_type):
                    return handler(e)
            return original_handle_error(e)

        api.handle_error = _restful_handle_error
