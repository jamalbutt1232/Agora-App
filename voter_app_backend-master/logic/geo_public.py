"""Public geography endpoints for signup / profile (no JWT)."""
from flask import jsonify
from flask_restful import Resource

from logic.db import DB
from logic.request_payload import merged_payload
from logic.sql_errors import log_handler_error


class listProvinces(Resource):
    """Public: all provinces for signup / profile pickers (`province` table)."""

    def post(self):
        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                "SELECT provinceID, provinceName AS name FROM province ORDER BY provinceName"
            )
            rows = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        return jsonify(rows)


class listCities(Resource):
    """Public: cities in one province (`city` table). Form: `provinceID`."""

    def post(self):
        province_raw = (
            merged_payload().get("provinceID")
            or merged_payload().get("provinceId")
            or ""
        ).strip()
        if not province_raw:
            return {"error": "provinceID required"}, 400
        try:
            pid = int(province_raw)
        except Exception:
            return {"error": "invalid provinceID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT cityID, provinceID, cityName AS name
                FROM city
                WHERE provinceID = %(pid)s
                ORDER BY cityName
                """,
                {"pid": pid},
            )
            rows = cursor.fetchall()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        return jsonify(rows)


class getCityById(Resource):
    """Public: one city + province name (profile display). Form: `cityID`."""

    def post(self):
        city_raw = (
            merged_payload().get("cityID") or merged_payload().get("cityId") or ""
        ).strip()
        if not city_raw:
            return {"error": "cityID required"}, 400
        try:
            cid = int(city_raw)
        except Exception:
            return {"error": "invalid cityID"}, 400

        conn = DB.connection.get_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT c.cityID, c.provinceID, c.cityName AS name, p.provinceName AS provinceName
                FROM city c
                JOIN province p ON p.provinceID = c.provinceID
                WHERE c.cityID = %(cid)s
                """,
                {"cid": cid},
            )
            row = cursor.fetchone()
        except Exception as e:
            conn.close()
            log_handler_error(e)
            return {"error": "SQL query fail"}, 500
        conn.close()
        if not row:
            return {"error": "city not found"}, 404
        return jsonify(row)


def register_geo_public_routes(api):
    api.add_resource(listProvinces, "/auth/provinces")
    api.add_resource(listCities, "/auth/cities")
    api.add_resource(getCityById, "/auth/cityById")
