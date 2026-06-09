"""Citizen API — premium subscriptions (Stripe)."""
import stripe
from flask_restful import Resource

from logic.app_config import stripe_secret_key
from logic.db import DB
from logic.jwt_auth import token_required, verify_ownership
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error

_sk = stripe_secret_key()
if _sk:
    stripe.api_key = _sk


class getSubscriptions(Resource):
    method_decorators = [token_required]

    def post(self):
        try:
            userID = merged_payload()["userID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not userID:
            return {"error": "empty post  variables"}, 400
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                (select * from premiumSubscription
                 where userID = %(userID)s and subscriptionStatus <> "canceled")
                """,
                {"userID": userID},
            )
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        for idx, row in enumerate(ret):
            ret[idx]["subscriptionStart"] = str(ret[idx]["subscriptionStart"])
            ret[idx]["subscriptionEnd"] = str(ret[idx]["subscriptionEnd"])
        if len(ret) > 0:
            return ret[0], 200
        return {"message": "No subscriptions found"}, 200


class cancelSubscription(Resource):
    method_decorators = [token_required, verify_ownership]

    def post(self):
        try:
            userID = merged_payload()["userID"]
            subscriptionID = merged_payload()["subscriptionID"]
        except Exception as e:
            log_handler_error(e)
            return {"error": "incorrect post variables"}, 400
        if not userID:
            return {"error": "empty post  variables"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                (select * from premiumSubscription
                 where userID = %(userID)s and subscriptionID = %(subscriptionID)s
                   and subscriptionStatus <> "canceled")
                """,
                {"userID": userID, "subscriptionID": subscriptionID},
            )
            ret = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        if len(ret) != 1:
            return {"error": "subscription not found"}

        try:
            stripe.Subscription.delete(subscriptionID)
        except Exception:
            conn.close()
            return {"error": "subscription not found"}

        try:
            ret = cursor.execute(
                """
                update premiumSubscription set subscriptionStatus = "canceled"
                where userID = %(userID)s and subscriptionID = %(subscriptionID)s
                """,
                {"userID": userID, "subscriptionID": subscriptionID},
            )
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        return {"message": "Deleted subscription", "rowseffected": ret}, 200


def register_user_subscription_routes(api):
    api.add_resource(getSubscriptions, "/user/getSubscriptions")
    api.add_resource(cancelSubscription, "/user/cancelSubscription")
