"""Week 5 — GDPR consent, notifications, consultation editorial workflow."""
from __future__ import annotations

import json
from unittest.mock import patch

import pytest

from logic.notifications import notify_consultation_published
from logic.user_privacy import parse_gdpr_consent
from tests.conftest import (
    db_fetch_one,
    form_post,
    json_post,
    signup_and_verify_user,
)

VALID_EXPO_TOKEN = "ExponentPushToken[pytest-week5-token]"


def _ensure_consultation_schema(app) -> None:
    """Apply ballot editorial columns + history table if Week 5 migration was partial."""
    row = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'ballot'
          AND COLUMN_NAME = 'editorialStatus'
        """,
    )
    if row and int(row["c"]) > 0:
        return

    from logic.db import DB

    with app.app_context():
        conn = DB.connection.get_connection()
        cur = conn.cursor()
        for ddl in (
            "ALTER TABLE ballot ADD COLUMN editorialStatus VARCHAR(32) NOT NULL DEFAULT 'approved'",
            "ALTER TABLE ballot ADD COLUMN rejectionReason TEXT NULL",
            "ALTER TABLE ballot ADD COLUMN internalNotes TEXT NULL",
            "ALTER TABLE ballot ADD COLUMN startDate TIMESTAMP NULL",
            "ALTER TABLE ballot ADD COLUMN reviewedAt TIMESTAMP NULL",
            "ALTER TABLE ballot ADD COLUMN reviewedByAdminID INT NULL",
            "ALTER TABLE ballot ADD COLUMN submittedByPoliticianID INT NULL",
        ):
            try:
                cur.execute(ddl)
            except Exception:
                pass
        try:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS consultationStatusHistory (
                    historyID BIGINT AUTO_INCREMENT PRIMARY KEY,
                    ballotID INT NOT NULL,
                    status VARCHAR(32) NOT NULL,
                    note TEXT NULL,
                    changedByAdminID INT NULL,
                    changedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    KEY idx_consult_hist_ballot (ballotID)
                )
                """
            )
        except Exception:
            pass
        conn.commit()
        conn.close()


@pytest.fixture(scope="session")
def week5_consultation_schema(app, db_available):
    if not db_available:
        return
    _ensure_consultation_schema(app)


@pytest.fixture
def admin_token(client, require_db):
    r = form_post(client, "/admin/login", {"email": "admin@test.com", "pass": "admin123"})
    assert r.status_code == 200, r.get_json()
    return r.get_json()["token"]


@pytest.fixture
def politician_tables(require_db, app):
    row = db_fetch_one(
        app,
        """
        SELECT COUNT(*) AS c FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'politicianAccount'
        """,
    )
    if not row or int(row["c"]) == 0:
        pytest.skip("Run sql/migrations/005_politician_milestone4.sql first")
    return True


def _consent_fields(**overrides) -> dict:
    base = {
        "privacyAccepted": "1",
        "dataProcessingConsent": "1",
        "termsAccepted": "1",
        "notificationsConsent": "0",
    }
    base.update(overrides)
    return base


class TestGdprConsentParsing:
    def test_requires_privacy_data_processing_and_terms(self):
        consent, err = parse_gdpr_consent({"privacyAccepted": "1", "dataProcessingConsent": "1"})
        assert consent is None
        assert err == "consent required"

    def test_accepts_full_consent(self):
        consent, err = parse_gdpr_consent(_consent_fields())
        assert err is None
        assert consent["privacyAccepted"] == 1
        assert consent["termsAccepted"] == 1
        assert consent["notificationsConsent"] == 0


class TestSignupConsent:
    def test_signup_without_consent_rejected(
        self, client, require_db, unique_email, sample_geo
    ):
        r = form_post(
            client,
            "/auth/signup",
            {
                "uName": "No Consent",
                "email": unique_email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                "gender": "m",
            },
        )
        assert r.status_code == 400
        assert r.get_json().get("error") == "consent required"

    def test_signup_with_consent_succeeds(
        self, app, client, require_db, unique_email, sample_geo
    ):
        email = unique_email
        r = form_post(
            client,
            "/auth/signup",
            {
                "uName": "Consent User",
                "email": email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                "gender": "m",
                **_consent_fields(),
            },
        )
        assert r.status_code == 200, r.get_json()

    def test_consent_timestamp_saved(
        self, app, client, require_db, unique_email, sample_geo
    ):
        email = unique_email
        form_post(
            client,
            "/auth/signup",
            {
                "uName": "Timestamp User",
                "email": email,
                "cID": sample_geo["cityID"],
                "provinceID": sample_geo["provinceID"],
                "age": "25",
                "dob": "2000-01-15",
                "pass": "TestPass123!",
                "gender": "m",
                **_consent_fields(notificationsConsent="1"),
            },
        )
        row = db_fetch_one(
            app,
            """
            SELECT privacyAccepted, dataProcessingConsent, termsAccepted,
                   notificationsConsent, consentAt
            FROM users WHERE email = %(email)s
            """,
            {"email": email},
        )
        assert row is not None
        assert int(row["privacyAccepted"]) == 1
        assert int(row["dataProcessingConsent"]) == 1
        assert int(row["termsAccepted"]) == 1
        assert int(row["notificationsConsent"]) == 1
        assert row["consentAt"] is not None


class TestPrivacyExport:
    def test_export_requires_auth(self, client):
        r = form_post(client, "/user/exportMyData", {})
        assert r.status_code in (401, 403)

    def test_normal_citizen_export_forbidden(
        self, client, require_db, politician_tables, verified_test_user
    ):
        r = form_post(
            client,
            "/user/exportMyData",
            {},
            token=verified_test_user["token"],
        )
        assert r.status_code == 403
        assert "verified politicians" in r.get_json().get("error", "").lower()

    def test_export_excludes_secrets(
        self,
        app,
        client,
        require_db,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        from logic.politician_service import EXPORT_POLITICIAN_ONLY_ERROR
        from tests.test_politician_submissions import _approve_verified_politician

        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )
        r = form_post(
            client,
            "/user/exportMyData",
            {},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
        raw = json.dumps(r.get_json()).lower()
        assert "passwordhash" not in raw
        assert "vcode" not in raw
        assert "googleid" not in raw
        assert "expopushtoken" not in raw
        assert EXPORT_POLITICIAN_ONLY_ERROR not in r.get_json().get("error", "")

    def test_verified_politician_export_returns_friendly_payload(
        self,
        client,
        require_db,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        from tests.test_politician_submissions import _approve_verified_politician

        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )
        r = form_post(
            client,
            "/user/exportMyData",
            {},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
        body = r.get_json()
        assert body.get("exportType") == "verified_politician"
        assert "account" in body
        assert "politicianProfile" in body
        assert "activitySummary" in body
        assert body["account"]["email"] == verified_test_user["email"]

    def test_verified_politician_export_pdf(
        self,
        client,
        require_db,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        from tests.test_politician_submissions import _approve_verified_politician

        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )
        r = form_post(
            client,
            "/user/exportMyData",
            {"format": "pdf"},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.data[:200]
        assert r.content_type.startswith("application/pdf")
        assert r.data[:4] == b"%PDF"

    def test_deleted_user_cannot_export(
        self,
        app,
        client,
        require_db,
        politician_tables,
        verified_test_user,
        admin_token,
        monkeypatch,
    ):
        from tests.test_politician_submissions import _approve_verified_politician
        from logic.db import DB

        monkeypatch.setenv("POLITICIAN_BLOCKED_EMAIL_DOMAINS", "")
        _approve_verified_politician(
            client,
            admin_token,
            citizen_token=verified_test_user["token"],
        )
        with app.app_context():
            conn = DB.connection.get_connection()
            cur = conn.cursor()
            cur.execute(
                "UPDATE users SET accountDeletedAt = NOW() WHERE userID = %(id)s",
                {"id": int(verified_test_user["userID"])},
            )
            conn.commit()
            conn.close()

        r = form_post(
            client,
            "/user/exportMyData",
            {},
            token=verified_test_user["token"],
        )
        assert r.status_code == 403


class TestDeleteAccount:
    def test_delete_fails_without_password(
        self, client, require_db, verified_test_user
    ):
        r = form_post(
            client,
            "/user/deleteAccount",
            {},
            token=verified_test_user["token"],
        )
        assert r.status_code == 400
        assert r.get_json().get("error") == "password required"

    def test_delete_fails_wrong_password(
        self, client, require_db, verified_test_user
    ):
        r = form_post(
            client,
            "/user/deleteAccount",
            {"pass": "WrongPass999!"},
            token=verified_test_user["token"],
        )
        assert r.status_code == 401
        assert r.get_json().get("error") == "invalid password"

    def test_delete_succeeds_with_correct_password(
        self, app, client, require_db, sample_geo, unique_email
    ):
        password = "TestPass123!"
        user = signup_and_verify_user(
            app,
            client,
            email=unique_email,
            password=password,
            sample_geo=sample_geo,
        )
        r = form_post(
            client,
            "/user/deleteAccount",
            {"pass": password},
            token=user["token"],
        )
        assert r.status_code == 200, r.get_json()
        row = db_fetch_one(
            app,
            "SELECT userID FROM users WHERE email = %(email)s",
            {"email": unique_email},
        )
        assert row is None

    def test_deleted_user_cannot_login(
        self, app, client, require_db, sample_geo, unique_email
    ):
        password = "TestPass123!"
        user = signup_and_verify_user(
            app,
            client,
            email=unique_email,
            password=password,
            sample_geo=sample_geo,
        )
        form_post(
            client,
            "/user/deleteAccount",
            {"pass": password},
            token=user["token"],
        )
        r = form_post(
            client,
            "/auth/login",
            {"email": unique_email, "pass": password},
        )
        assert r.status_code == 401


class TestNotifications:
    def test_push_token_registration(
        self, client, require_db, verified_test_user
    ):
        r = form_post(
            client,
            "/user/registerPushToken",
            {"expoPushToken": VALID_EXPO_TOKEN, "platform": "android"},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()

    def test_notification_preferences_update(
        self, client, require_db, verified_test_user
    ):
        r = form_post(
            client,
            "/user/notificationPreferences",
            {"pushEnabled": "0", "voteRenewalReminders": "0"},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
        body = r.get_json()
        assert body["pushEnabled"] is False
        assert body["voteRenewalReminders"] is False

    def test_opted_out_users_do_not_receive_push(
        self, app, require_db, verified_test_user
    ):
        uid = int(verified_test_user["userID"])
        from logic.db import DB

        with app.app_context():
            conn = DB.connection.get_connection()
            cursor = conn.cursor(dictionary=True)
            try:
                cursor.execute(
                    "UPDATE users SET notificationsConsent = 0 WHERE userID = %(uid)s",
                    {"uid": uid},
                )
                cursor.execute(
                    """
                    INSERT INTO userDeviceToken (userID, platform, expoPushToken)
                    VALUES (%(uid)s, 'android', %(token)s)
                    ON DUPLICATE KEY UPDATE updatedAt = CURRENT_TIMESTAMP
                    """,
                    {"uid": uid, "token": VALID_EXPO_TOKEN},
                )
                cursor.execute(
                    "INSERT IGNORE INTO userNotificationPreference (userID) VALUES (%(uid)s)",
                    {"uid": uid},
                )
                conn.commit()
                with patch("logic.notifications.send_expo_push") as mock_send:
                    mock_send.return_value = {"sent": 0, "invalidTokens": []}
                    result = notify_consultation_published(
                        cursor,
                        ballot_id=99999,
                        title="Test consultation",
                        city_ids=[int(verified_test_user["cityID"])],
                    )
                assert result.get("sent", 0) == 0
                if mock_send.called:
                    assert mock_send.call_args[0][0] == []
            finally:
                conn.close()

    def test_cron_fails_without_valid_secret(self, client, require_db, monkeypatch):
        monkeypatch.setenv("CRON_SECRET", "test-cron-secret-week5")
        r = client.post("/internal/cron/vote-renewal-reminders")
        assert r.status_code == 401

    def test_cron_works_with_valid_secret(self, client, require_db, monkeypatch):
        monkeypatch.setenv("CRON_SECRET", "test-cron-secret-week5")
        r = client.post(
            "/internal/cron/vote-renewal-reminders",
            headers={"Authorization": "Bearer test-cron-secret-week5"},
        )
        assert r.status_code == 200, r.get_json()


class TestConsultationEditorial:
    @pytest.fixture(autouse=True)
    def _consultation_schema(self, app, week5_consultation_schema):
        return week5_consultation_schema

    def test_admin_list_requires_token(self, client):
        r = client.get("/admin/consultation-requests")
        assert r.status_code in (401, 403)

    def _create_pending_consultation(
        self, app, client, admin_token, sample_geo, title: str
    ) -> int:
        _ensure_consultation_schema(app)
        from logic.db import DB

        with app.app_context():
            conn = DB.connection.get_connection()
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO ballot (
                    ballotKind, titleText, responseType, endDate,
                    resultsPublic, seeResultsBeforeVoting, isActive, details,
                    editorialStatus
                )
                VALUES (
                    'CONSULTATION', %(title)s, 'BINARY_NULLABLE', '2030-12-31 23:59:59',
                    1, 1, 0, 'Test details', 'pending_review'
                )
                """,
                {"title": title},
            )
            cid = cursor.lastrowid
            cursor.execute(
                "INSERT INTO ballotLocation (ballotID, cityID) VALUES (%s, %s)",
                (cid, int(sample_geo["cityID"])),
            )
            cursor.execute(
                """
                INSERT INTO consultationStatusHistory (ballotID, status, note)
                VALUES (%s, 'pending_review', 'Submitted for editorial review')
                """,
                (cid,),
            )
            conn.commit()
            conn.close()
        return int(cid)

    def test_submit_and_approve_consultation(
        self,
        app,
        client,
        require_db,
        admin_token,
        sample_geo,
    ):
        cid = self._create_pending_consultation(
            app, client, admin_token, sample_geo, "Week5 editorial test consultation"
        )
        row = db_fetch_one(
            app,
            "SELECT editorialStatus, isActive FROM ballot WHERE ballotID = %(id)s",
            {"id": cid},
        )
        assert row["editorialStatus"] == "pending_review"
        assert int(row["isActive"] or 0) == 0

        approve = json_post(
            client,
            f"/admin/consultation-requests/{cid}/approve",
            {"internalNotes": "Approved in test"},
            token=admin_token,
        )
        assert approve.status_code == 200, approve.get_json()
        body = approve.get_json()
        assert body["status"] == "approved"
        assert body["isActive"] is True

    def test_citizen_cannot_see_pending_consultation(
        self,
        app,
        client,
        require_db,
        admin_token,
        sample_geo,
        verified_test_user,
    ):
        title = "Week5 hidden pending consultation"
        cid = self._create_pending_consultation(app, client, admin_token, sample_geo, title)
        r = form_post(
            client,
            "/user/getQuestionByCity",
            {"cityID": sample_geo["cityID"]},
            token=verified_test_user["token"],
        )
        assert r.status_code == 200, r.get_json()
        ids = {q.get("questionPollID") for q in (r.get_json() or [])}
        assert cid not in ids

    def test_admin_can_reject(
        self, app, client, require_db, admin_token, sample_geo
    ):
        cid = self._create_pending_consultation(
            app, client, admin_token, sample_geo, "Week5 reject test"
        )
        reject = json_post(
            client,
            f"/admin/consultation-requests/{cid}/reject",
            {"rejectionReason": "Not suitable"},
            token=admin_token,
        )
        assert reject.status_code == 200, reject.get_json()
        row = db_fetch_one(
            app,
            "SELECT editorialStatus, isActive FROM ballot WHERE ballotID = %(id)s",
            {"id": cid},
        )
        assert row["editorialStatus"] == "rejected"
        assert int(row["isActive"] or 0) == 0

    def test_admin_can_request_changes(
        self, app, client, require_db, admin_token, sample_geo
    ):
        cid = self._create_pending_consultation(
            app, client, admin_token, sample_geo, "Week5 changes requested"
        )
        resp = json_post(
            client,
            f"/admin/consultation-requests/{cid}/request-changes",
            {"rejectionReason": "Please clarify scope"},
            token=admin_token,
        )
        assert resp.status_code == 200, resp.get_json()
        row = db_fetch_one(
            app,
            "SELECT editorialStatus FROM ballot WHERE ballotID = %(id)s",
            {"id": cid},
        )
        assert row["editorialStatus"] == "changes_requested"

    def test_moderation_history_stored(
        self, app, client, require_db, admin_token, sample_geo
    ):
        cid = self._create_pending_consultation(
            app, client, admin_token, sample_geo, "Week5 history test"
        )
        json_post(
            client,
            f"/admin/consultation-requests/{cid}/approve",
            {"internalNotes": "History note"},
            token=admin_token,
        )
        history = db_fetch_one(
            app,
            """
            SELECT status, note FROM consultationStatusHistory
            WHERE ballotID = %(id)s ORDER BY historyID DESC LIMIT 1
            """,
            {"id": cid},
        )
        assert history is not None
        assert history["status"] == "approved"
