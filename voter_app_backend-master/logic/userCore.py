"""Citizen API blueprint — registers focused route modules."""
from flask import Blueprint
from flask_restful import Api

from logic.notifications import register_notification_routes
from logic.user_engagement import register_user_engagement_routes
from logic.user_figures import register_user_figure_routes
from logic.user_privacy import register_user_privacy_routes
from logic.user_profile import register_user_profile_routes
from logic.user_questions import register_question_routes
from logic.user_subscriptions import register_user_subscription_routes
from logic.user_surveys import register_user_survey_routes
from logic.politician_submissions import register_citizen_submission_blocks

userCoreBp = Blueprint("user_core", __name__)
api = Api(userCoreBp)

register_question_routes(api)
register_user_figure_routes(api)
register_user_engagement_routes(api)
register_user_profile_routes(api)
register_user_survey_routes(api)
register_user_subscription_routes(api)
register_user_privacy_routes(api)
register_notification_routes(api)
register_citizen_submission_blocks(api)
