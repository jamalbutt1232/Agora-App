"""Citizen API blueprint — registers focused route modules."""
from flask import Blueprint
from flask_restful import Api

from logic.user_engagement import register_user_engagement_routes
from logic.user_figures import register_user_figure_routes
from logic.user_profile import register_user_profile_routes
from logic.user_questions import register_question_routes
from logic.user_subscriptions import register_user_subscription_routes
from logic.user_surveys import register_user_survey_routes

userCoreBp = Blueprint("user_core", __name__)
api = Api(userCoreBp)

register_question_routes(api)
register_user_figure_routes(api)
register_user_engagement_routes(api)
register_user_profile_routes(api)
register_user_survey_routes(api)
register_user_subscription_routes(api)
