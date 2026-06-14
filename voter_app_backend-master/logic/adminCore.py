"""Admin API blueprint — registers focused route modules."""
from flask import Blueprint
from flask_restful import Api

from logic.admin_consultation_requests import register_admin_consultation_routes
from logic.admin_poll_requests import register_admin_poll_routes
from logic.admin_figures import register_admin_figure_routes
from logic.admin_moderation import register_admin_moderation_routes
from logic.admin_questions import register_admin_question_routes
from logic.admin_surveys import register_admin_survey_routes

adminCoreBp = Blueprint("admin_core", __name__)
api = Api(adminCoreBp)

register_admin_figure_routes(api)
register_admin_question_routes(api)
register_admin_moderation_routes(api)
register_admin_survey_routes(api)
register_admin_consultation_routes(api)
register_admin_poll_routes(api)
