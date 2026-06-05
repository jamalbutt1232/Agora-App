"""Politician portal API blueprint."""
from flask import Blueprint
from flask_restful import Api

from logic.politician_admin_routes import register_politician_admin_routes
from logic.politician_routes import register_politician_routes

politicianCoreBp = Blueprint("politician_core", __name__)
api = Api(politicianCoreBp)

register_politician_routes(api)
register_politician_admin_routes(api)
