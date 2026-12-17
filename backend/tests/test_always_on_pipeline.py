import hashlib
import hmac
import json
import pytest
from sqlalchemy import select

from app.core.config import settings
from app.hindsight.service import get_hindsight_service
from app.models.incident import AuditLogModel, IncidentModel, ProjectModel
from app.security.redactor import redact_text
from app.services.pipeline_service import process_sanitized_event
from tests.conftest import TestingSessionLocal


def test_redactor_masks_secrets_and_respects_allowlist():
    raw = (
        "AWS_KEY=AKIAIOSFODNN7EXAMPLE\n"
        "GROQ=gsk_AbCdEfGhIjKlMnOpQrStUvWxYz123456\n"
        "STRIPE=" + "sk_" + "live_AbCdEfGhIjKlMnOpQrSt\n"
        "-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEAsecretbody\n-----END RSA PRIVATE KEY-----"
    )
    clean, findings = redact_text(raw, file_path="src/config.py", allowlist_patterns=["tests/fixtures/*"])
    assert "AKIAIOSFODNN7EXAMPLE" not in clean
    assert "gsk_AbCdEfGhIjKlMnOpQrStUvWxYz123456" not in clean
    assert "sk_live_AbCdEfGhIjKlMnOpQrSt" not in clean
    assert "MIIEowIBAAKCAQEAsecretbody" not in clean
    assert "***REDACTED_AWS_ACCESS_KEY***" in clean
    assert "***REDACTED_STRIPE_KEY***" in clean
    assert "***REDACTED_PRIVATE_KEY***" in clean
    assert len(findings) >= 4

    # Allowlisted fixture file should be skipped
    clean_test, findings_test = redact_text(raw, file_path="tests/fixtures/sample.py", allowlist_patterns=["tests/fixtures/*"])
    assert clean_test == raw
    assert findings_test == []


@pytest.mark.asyncio
async def test_webhooks_auth_and_project_dashboard(client, monkeypatch):
    monkeypatch.setattr(settings, "GITHUB_WEBHOOK_SECRET", "test-gh-secret")
    monkeypatch.setattr(settings, "LOG_STREAM_TOKEN", "test-log-token")

    async with TestingSessionLocal() as db_session:
        proj = ProjectModel(
            id="proj-test",
            slug="test-app",
            name="Test App",
            repo_name="org/test-app",
            allowlist_patterns=["tests/fixtures/*"],
        )
        db_session.add(proj)
        await db_session.commit()

    # 1. Invalid GitHub signature -> 401
    bad_res = await client.post("/webhooks/github", json={"repository": {"full_name": "org/test-app"}})
    assert bad_res.status_code == 401

    # 2. Valid GitHub signature with secret leak -> 202 and redacted
    body = json.dumps({
        "repository": {"full_name": "org/test-app"},
        "pull_request": {"number": 7, "body": "Testing"},
        "commits": [{"modified": ["app/settings.py"], "diff": "AWS=AKIAIOSFODNN7EXAMPLE"}],
    }).encode("utf-8")
    sig = "sha256=" + hmac.new(b"test-gh-secret", body, hashlib.sha256).hexdigest()
    ok_res = await client.post(
        "/webhooks/github",
        content=body,
        headers={"Content-Type": "application/json", "X-Hub-Signature-256": sig},
    )
    assert ok_res.status_code == 202
    assert ok_res.json()["redactions_applied"] >= 1

    # 3. Invalid log token -> 401
    bad_log = await client.post("/webhooks/logs", json={"project_slug": "test-app", "message": "504 timeout"})
    assert bad_log.status_code == 401

    # 4. Valid log token (using project_id + log_message) -> 202
    ok_log = await client.post(
        "/webhooks/logs",
        json={"project_id": "proj-test", "service": "api", "error_code": "504", "log_message": "DB timeout"},
        headers={"Authorization": "Bearer test-log-token"},
    )
    assert ok_log.status_code == 202

    # 5. Projects list & dashboard
    projs = await client.get("/api/projects")
    assert projs.status_code == 200
    assert any(p["id"] == "proj-test" for p in projs.json())

    dash = await client.get("/api/projects/proj-test/dashboard")
    assert dash.status_code == 200
    assert dash.json()["project"]["slug"] == "test-app"


@pytest.mark.asyncio
async def test_phase4_dedup_containment_and_override(client, monkeypatch):
    email_calls = []

    async def fake_send_email(**kwargs):
        email_calls.append(kwargs)
        return {"sent": True, "id": "mock-email"}

    monkeypatch.setattr("app.services.pipeline_service.send_incident_alert_email", fake_send_email)

    async with TestingSessionLocal() as db_session:
        proj = ProjectModel(
            id="proj-dedup",
            slug="dedup-app",
            name="Dedup App",
            repo_name="org/dedup-app",
            allowlist_patterns=["tests/fixtures/*"],
        )
        db_session.add(proj)
        await db_session.commit()

        # Fire same log event 5 times -> must create 1 incident (occurrence_count=5) and 1 email
        clean_msg, findings = redact_text("504 timeout AWS=AKIAIOSFODNN7EXAMPLE", file_path="runtime_log")
        assert "AKIAIOSFODNN7EXAMPLE" not in clean_msg

        payload = {
            "project_id": "proj-dedup",
            "project_slug": "dedup-app",
            "project_name": "Dedup App",
            "event_type": "runtime_5xx_spike",
            "title": "504 Spike on api",
            "description": clean_msg,
            "source": "runtime_monitor",
            "target": "api",
            "indicators": ["504", "api"],
            "redaction_findings": findings,
            "normalized_signature": "runtime_5xx_spike:api:504",
            "severity_hint": "HIGH",
        }

        first_res = await process_sanitized_event(payload, db_session=db_session)
        inc_id = first_res["incident_id"]
        for _ in range(4):
            dup_res = await process_sanitized_event(payload, db_session=db_session)
            assert dup_res["deduplicated"] is True

        inc_row = (await db_session.execute(select(IncidentModel).where(IncidentModel.id == inc_id))).scalars().first()
        assert inc_row.occurrence_count == 5
        assert "AKIAIOSFODNN7EXAMPLE" not in inc_row.description
        assert len(email_calls) == 1

    # Override endpoint: appends audit_logs row, updates allowlist, retains lesson in Hindsight
    ov_res = await client.post(
        f"/api/incidents/{inc_id}/override",
        json={
            "actor": "sec-lead@company.com",
            "reason": "False positive: mock key in tests/fixtures/auth.json",
            "add_to_allowlist": "tests/fixtures/auth.json",
        },
    )
    assert ov_res.status_code == 200
    assert ov_res.json()["status"] == "OVERRIDDEN"

    async with TestingSessionLocal() as db_session:
        auds = (await db_session.execute(select(AuditLogModel).where(AuditLogModel.incident_id == inc_id))).scalars().all()
        assert any(a.action_type == "override_rollback" for a in auds)
        proj_updated = (await db_session.execute(select(ProjectModel).where(ProjectModel.id == "proj-dedup"))).scalars().first()
        assert "tests/fixtures/auth.json" in proj_updated.allowlist_patterns

    hindsight = get_hindsight_service()
    recalled = await hindsight.recall_similar_incidents("tests/fixtures/auth.json", "False positive", bank_id="project-dedup-app")
    assert len(recalled) >= 1
