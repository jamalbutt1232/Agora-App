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
from werkzeug.exceptions import HTTPException
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed
from werkzeug.exceptions import HTTPException
from logic.userAuth import userAuthBp
from logic.adminCore import adminCoreBp
from logic.media_routes import register_media_routes
from logic.userCore import userCoreBp
from logic.adminAuth import adminAuthBp
from logic.politicianCore import politicianCoreBp
import boto3, botocore
from flask_mail import Mail,  Message
import stripe
from rq import Queue
from rq.job import Job
from worker import conn

app = Flask(__name__)
setup_swagger(app)
_cors_raw = os.environ.get("CORS_ORIGINS", "*").strip()
if _cors_raw == "*":
    CORS(app, resources={r"/*": {"origins": "*"}})
else:
    _cors_list = [o.strip() for o in _cors_raw.split(",") if o.strip()]
    CORS(app, resources={r"/*": {"origins": _cors_list}})
api = Api(app)
q = Queue(connection=conn)

# All secrets and MySQL settings: logic/app_config.py → `.env` (see `.env.example`)
apply_flask_config(app)
mail = Mail(app)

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
        event = ""
        try:
            event = stripe.Webhook.construct_event(
            payload, sig_header, endpoint_secret
            )
        except ValueError as e:
            print(e)
            return {'error': 'empty post  variables'}, 400
        except stripe.SignatureVerificationError as e:
            print(e)
            return {'error': 'empty post  variables'}, 400
        
        if event['type'] == 'checkout.session.completed':
            session_obj = event['data']['object']
            session_id = session_obj['id']
            metadata = session_obj.get('metadata') or {}
            print("calling worker to handle session complete", session_id)

            with app.app_context():
                if metadata.get('payment_type') == 'politician_registration':
                    from logic.politician_stripe import politician_checkout_completed

                    q.enqueue_call(
                        func=politician_checkout_completed,
                        args=(session_id,),
                    )
                else:
                    from logic.webhookFunctions import checkoutSessionCompleted

                    q.enqueue_call(
                        func=checkoutSessionCompleted,
                        args=(session_id,),
                    ) 
       

        return 200








api.add_resource(webhook, '/webhook')

register_media_routes(api)




# if __name__ == "__main__":
#     app.run(debug=True, host='0.0.0.0')

if __name__ == "__main__":
    _debug = os.environ.get("FLASK_DEBUG", "1").lower() in (
        "1",
        "true",
        "yes",
        "on",
    )
    _port = int(os.environ.get("FLASK_PORT", "5000"))
    print(f"Swagger UI:  http://127.0.0.1:{_port}/apidocs/")
    print(f"Health check: http://127.0.0.1:{_port}/health")
    app.run(host="0.0.0.0", port=_port, debug=_debug)