"""Drop-in MySQLPool compatible with Flask 2.3+ / 3.x (no _app_ctx_stack)."""
import mysql.connector.pooling
from flask import current_app

__version__ = "1.0.5-compat"


class MySQLPool:
    def __init__(self, app=None):
        self.cnx = None
        self.app = app
        if app is not None:
            self.init_app(app)

    def init_app(self, app):
        # All MySQL settings come from logic.app_config (.env). No literals here.
        from logic.app_config import apply_mysql_config

        if "MYSQL_HOST" not in app.config:
            apply_mysql_config(app)

    def connect(self):
        cfg = current_app.config
        # Keys are always set by apply_mysql_config (from .env); no in-file defaults.
        connection = {
            "pool_name": cfg["MYSQL_POOL_NAME"],
            "pool_size": int(cfg["MYSQL_POOL_SIZE"]),
            "autocommit": bool(cfg["MYSQL_AUTOCOMMIT"]),
            "host": cfg["MYSQL_HOST"],
            "port": int(cfg["MYSQL_PORT"]),
            "user": cfg["MYSQL_USER"],
            "password": cfg["MYSQL_PASS"],
            "database": cfg["MYSQL_DB"],
            "charset": cfg["MYSQL_CHARSET"],
            "collation": cfg["MYSQL_COLLATION"],
            "pool_reset_session": bool(cfg["MYSQL_POOL_RESET_SESSION"]),
        }
        self.cnx = mysql.connector.pooling.MySQLConnectionPool(**connection)
        return self.cnx

    @property
    def connection(self):
        app = current_app._get_current_object()
        if not hasattr(app, "_mysql_connector_pool"):
            app._mysql_connector_pool = self.connect()
        return app._mysql_connector_pool
