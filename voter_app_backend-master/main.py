import os
from swagger_local import setup_swagger
from flask import Flask, request, jsonify, Response, json
from flask_restful import Api, Resource
from logic.flask_mysqlpool_compat import MySQLPool
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
import jwt
from datetime import datetime
from functools import wraps
from random import randint, seed
from werkzeug.exceptions import HTTPException
from logic.userAuth import userAuthBp
from logic.adminCore import adminCoreBp
from logic.userCore import userCoreBp
from logic.adminAuth import adminAuthBp
import boto3, botocore
from flask_mail import Mail,  Message
import stripe
from rq import Queue
from rq.job import Job
from worker import conn

app = Flask(__name__)
setup_swagger(app)
# CORS(app)
CORS(app, resources={r"/*": {"origins": "*"}})
api = Api(app)
q = Queue(connection=conn)

app.config['SECRET_KEY_JWT'] = 'secret'
# MySQL: override with env vars for local dev (defaults target localhost).
# Example PowerShell before `python main.py`:
#   $env:MYSQL_HOST="127.0.0.1"; $env:MYSQL_USER="root"; $env:MYSQL_PASS="yourpass"; $env:MYSQL_DB="voterApp"
app.config['MYSQL_HOST'] = os.getenv('MYSQL_HOST', '127.0.0.1')
app.config['MYSQL_USER'] = os.getenv('MYSQL_USER', 'root')
app.config['MYSQL_PASS'] = os.getenv('MYSQL_PASS', 'sql112345')
app.config['MYSQL_DB'] = os.getenv('MYSQL_DB', 'voterApp')
app.config['MYSQL_POOL_NAME'] = os.getenv('MYSQL_POOL_NAME', 'mysql_pool')
app.config['MYSQL_POOL_SIZE'] = int(os.getenv('MYSQL_POOL_SIZE', '8'))
app.config['MYSQL_AUTOCOMMIT'] = os.getenv('MYSQL_AUTOCOMMIT', 'true').lower() in (
    '1',
    'true',
    'yes',
)
app.config['MYSQL_PORT'] = int(os.getenv('MYSQL_PORT', '3306'))
app.config['S3_BUCKET'] = "voterapp-pictures"
app.config['S3_KEY'] = "AKIA3EUVFP64AXFDHZSJ"
app.config['S3_SECRET'] = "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"
app.config['S3_LOCATION'] = "http://voterapp-pictures.s3.amazonaws.com/"

app.config.update(
    MAIL_SERVER='smtp.gmail.com',
    MAIL_PORT=465,
    MAIL_USE_SSL=True,
    MAIL_USE_TLS = False,
    MAIL_USERNAME = 'appagora7@gmail.com',
    MAIL_PASSWORD = 'devpassword1'
)

mail = Mail(app)

app.register_blueprint(userAuthBp)
app.register_blueprint(adminCoreBp)
app.register_blueprint(userCoreBp)
app.register_blueprint(adminAuthBp)


DB = MySQLPool(app)
bcrypt = Bcrypt(app)

stripe.api_key = 'pk_live_51JyE9fJIcXErNGOZVw00P5jEE9p69vHQoUOYQI3aPOiNZVktsc4uXT07IWCFqNHErywQsO8p1Isu4FbsGxQueuIZ00af2kqVHw'

class webhook(Resource):
    def post(self):
        payload = request.get_data()
        sig_header = request.headers.get('Stripe-Signature')
        endpoint_secret = 'whsec_62qgc98dGCDpUwLVb9PdWXCpQZThxLs4'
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
            print("calling worker to handle session complete")
            
            from logic.webhookFunctions import checkoutSessionCompleted 
            with app.app_context():
                job = q.enqueue_call(func=checkoutSessionCompleted, args=(event['data']['object']['id'],) ) 
       

        return 200








api.add_resource(webhook, '/webhook')




# if __name__ == "__main__":
#     app.run(debug=True, host='0.0.0.0')

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)