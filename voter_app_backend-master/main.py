import os

from logic.app_config import (
    apply_flask_config,
    stripe_secret_key,
    stripe_webhook_secret,
)
from swagger_local import setup_swagger
from flask import Flask, redirect, request, jsonify, Response, json
from flask_restful import Api, Resource
from flask_bcrypt import Bcrypt
from logic.db import DB
from flask_cors import CORS
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed
from logic.error_middleware import register_error_middleware
from logic.userAuth import userAuthBp
from logic.adminCore import adminCoreBp
from logic.media_routes import register_media_routes
from logic.userCore import userCoreBp
from logic.adminAuth import adminAuthBp
from logic.politicianCore import politicianCoreBp
import boto3, botocore
from flask_mail import Mail,  Message
import logging
import stripe

logger = logging.getLogger(__name__)

app = Flask(__name__)
setup_swagger(app)
_cors_raw = os.environ.get("CORS_ORIGINS", "*").strip()
if _cors_raw == "*":
    CORS(app, resources={r"/*": {"origins": "*"}})
else:
    _cors_list = [o.strip() for o in _cors_raw.split(",") if o.strip()]
    CORS(app, resources={r"/*": {"origins": _cors_list}})
api = Api(app)

# All secrets and MySQL settings: logic/app_config.py → `.env` (see `.env.example`)
apply_flask_config(app)
try:
    from logic.app_config import google_web_client_id, mask_google_client_id_for_log

    logger.info(
        "Google Sign-In audience configured: %s",
        mask_google_client_id_for_log(google_web_client_id()),
    )
except RuntimeError:
    logger.warning("GOOGLE_WEB_CLIENT_ID is not set — /auth/google will return 503")

try:
    from logic.email_delivery import is_production_mode, smtp_configured

    if is_production_mode() and not smtp_configured():
        logger.error(
            "FLASK_ENV=production but MAIL_USERNAME/MAIL_PASSWORD are unset — "
            "/auth/signup email delivery will fail"
        )
    elif not smtp_configured():
        logger.warning(
            "SMTP not configured — set EMAIL_DEV_FALLBACK=true for console codes, "
            "or configure MAIL_USERNAME/MAIL_PASSWORD for real SMTP"
        )
except Exception:
    pass
register_error_middleware(app, api)
mail = Mail(app)
try:
    from logic.email_delivery import log_mail_config_snapshot

    log_mail_config_snapshot(app, reason="startup_after_Mail_init")
except Exception:
    logger.exception("Failed to log mail configuration snapshot at startup")

app.register_blueprint(userAuthBp)
app.register_blueprint(adminCoreBp)
app.register_blueprint(userCoreBp)
app.register_blueprint(adminAuthBp)
app.register_blueprint(politicianCoreBp)


@app.route("/")
def index():
    return jsonify(
        {
            "status": "ok",
            "swagger_ui": "/apidocs/",
            "swagger_spec": "/apispec.json",
        }
    )


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/apidocs")
def apidocs_redirect():
    return redirect("/apidocs/", code=302)


bcrypt = Bcrypt(app)

_sk = stripe_secret_key()
if _sk:
    stripe.api_key = _sk

class webhook(Resource):
    def post(self):
        payload = request.get_data()
        sig_header = request.headers.get('Stripe-Signature')
        endpoint_secret = stripe_webhook_secret()
        if not endpoint_secret:
            return {'error': 'webhook not configured'}, 503
        try:
            event = stripe.Webhook.construct_event(
                payload, sig_header, endpoint_secret
            )
        except ValueError:
            return {'error': 'invalid payload'}, 400
        except stripe.SignatureVerificationError:
            return {'error': 'invalid signature'}, 400

        event_type = event.get('type')
        obj = event.get('data', {}).get('object') or {}

        with app.app_context():
            try:
                if event_type == 'checkout.session.completed':
                    session_id = obj.get('id')
                    metadata = obj.get('metadata') or {}
                    payment_type = metadata.get('payment_type')
                    if payment_type == 'politician_registration':
                        from logic.politician_stripe import politician_checkout_completed

                        result = politician_checkout_completed(session_id)
                    elif payment_type == 'politician_premium':
                        from logic.politician_premium_stripe import politician_premium_checkout_completed

                        result = politician_premium_checkout_completed(session_id)
                    else:
                        from logic.citizen_stripe import citizen_checkout_completed

                        result = citizen_checkout_completed(session_id)
                elif event_type in ('customer.subscription.updated', 'customer.subscription.created'):
                    from logic.politician_premium_stripe import politician_premium_subscription_updated

                    result = politician_premium_subscription_updated(obj)
                elif event_type == 'customer.subscription.deleted':
                    from logic.politician_premium_stripe import politician_premium_subscription_deleted

                    result = politician_premium_subscription_deleted(obj)
                elif event_type == 'payment_intent.succeeded':
                    from logic.politician_stripe import politician_payment_intent_succeeded

                    result = politician_payment_intent_succeeded(obj.get('id'))
                elif event_type == 'payment_intent.payment_failed':
                    from logic.politician_stripe import politician_payment_intent_failed

                    result = politician_payment_intent_failed(obj.get('id'))
                else:
                    return {'received': True}, 200
            except Exception:
                logger.exception(
                    "Stripe webhook processing failed for event %s", event_type
                )
                return {'error': 'webhook processing failed'}, 500

            if not result.get('ok'):
                logger.error(
                    "Stripe webhook handler rejected event %s: %s",
                    event_type,
                    result.get('error'),
                )
                return {'error': 'webhook processing failed'}, 500

        return {'received': True}, 200








api.add_resource(webhook, '/webhook')

register_media_routes(api)




# if __name__ == "__main__":
#     app.run(debug=True, host='0.0.0.0')

if __name__ == "__main__":
    _debug = os.environ.get("FLASK_DEBUG", "0").lower() in (
        "1",
        "true",
        "yes",
        "on",
    )
    _port = int(os.environ.get("FLASK_PORT", "5000"))
    print(f"Swagger UI:  http://127.0.0.1:{_port}/apidocs/")
    print(f"Health check: http://127.0.0.1:{_port}/health")
    app.run(host="0.0.0.0", port=_port, debug=_debug)