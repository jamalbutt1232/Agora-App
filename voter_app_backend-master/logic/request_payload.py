"""Merge form fields and JSON body so routes accept both content types."""
from flask import g, request


def merged_payload() -> dict:
    """
    Request parameters from application/x-www-form-urlencoded, multipart form,
    or JSON. Form fields override JSON keys when both are present.
    Cached on ``g`` for the duration of the request.
    """
    cached = getattr(g, "_merged_payload", None)
    if cached is not None:
        return cached

    data: dict = {}
    json_body = request.get_json(silent=True)
    if isinstance(json_body, dict):
        data.update(json_body)
    if request.form:
        data.update(request.form.to_dict(flat=True))

    g._merged_payload = data
    return data
