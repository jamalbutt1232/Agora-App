"""Shared MySQL connection pool for all logic blueprints (config from `.env`)."""
from flask import Flask

from logic.app_config import apply_mysql_config
from logic.flask_mysqlpool_compat import MySQLPool

_pool_app = Flask(__name__)
apply_mysql_config(_pool_app)
DB = MySQLPool(_pool_app)
