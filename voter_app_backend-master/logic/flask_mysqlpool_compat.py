"""Drop-in MySQLPool compatible with Flask 2.3+ / 3.x (no _app_ctx_stack)."""
import mysql.connector.pooling
from flask import current_app

__version__ = "1.0.5-compat"


def _as_int(value, default):
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _as_bool(value, default=True):
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    s = str(value).lower()
    if s in ('1', 'true', 'yes', 'on'):
        return True
    if s in ('0', 'false', 'no', 'off'):
        return False
    return default


class MySQLPool:
    def __init__(self, app=None):
        self.cnx = None
        self.app = app
        if app is not None:
            self.init_app(app)

    def init_app(self, app):
        app.config.setdefault("MYSQL_HOST", "localhost")
        app.config.setdefault("MYSQL_PORT", 3306)
        app.config.setdefault("MYSQL_USER", "root")
        app.config.setdefault("MYSQL_PASS", "")
        app.config.setdefault("MYSQL_DB", "tmp")
        app.config.setdefault("MYSQL_POOL_NAME", "mysql_pool")
        app.config.setdefault("MYSQL_POOL_SIZE", 5)
        app.config.setdefault("MYSQL_AUTOCOMMIT", True)
        app.config.setdefault("MYSQL_CHARSET", "utf8mb4")
        app.config.setdefault("MYSQL_COLLATION", "utf8mb4_0900_ai_ci")
        app.config.setdefault("MYSQL_POOL_RESET_SESSION", False)

    def connect(self):
        cfg = current_app.config
        connection = {
            "pool_name": cfg["MYSQL_POOL_NAME"],
            "pool_size": _as_int(cfg.get("MYSQL_POOL_SIZE"), 5),
            "autocommit": _as_bool(cfg.get("MYSQL_AUTOCOMMIT"), True),
            "host": cfg["MYSQL_HOST"],
            "port": _as_int(cfg.get("MYSQL_PORT"), 3306),
            "user": cfg["MYSQL_USER"],
            "password": cfg.get("MYSQL_PASS", "") or "",
            "database": cfg["MYSQL_DB"],
            "charset": cfg["MYSQL_CHARSET"],
            "collation": cfg["MYSQL_COLLATION"],
            "pool_reset_session": _as_bool(
                cfg.get("MYSQL_POOL_RESET_SESSION"), False
            ),
        }
        self.cnx = mysql.connector.pooling.MySQLConnectionPool(**connection)
        return self.cnx

    @property
    def connection(self):
        app = current_app._get_current_object()
        if not hasattr(app, "_mysql_connector_pool"):
            app._mysql_connector_pool = self.connect()
        return app._mysql_connector_pool
