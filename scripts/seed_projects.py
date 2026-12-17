import asyncio
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "backend"))

from sqlalchemy import select
from app.db.session import AsyncSessionLocal, init_db
from app.models.incident import AuditLogModel, IncidentModel, ProjectModel
from app.hindsight.service import get_hindsight_service


PROJECTS = [
    {
        "id": "proj-payments",
        "slug": "payments-api",
        "name": "Payments API",
        "repo_name": "acme/payments-api",
        "description": "Stripe webhook flow, DB connection pool limits (max=20), secret rotation policy.",
        "allowlist_patterns": ["tests/fixtures/*", "*.mock.*", "package-lock.json", "*.svg"],
        "kb_doc": "Payments API uses PostgreSQL via db_config.py (max_pool=20) and requires all Stripe/Razorpay keys in Vault, never in checkout_worker.py.",
        "incidents": [
            {
                "id": "INC-PAY-001",
                "title": "504 Gateway Timeout on Checkout DB Pool",
                "description": "Database connection pool exhausted during flash sale traffic.",
                "type": "db_timeout",
                "tier": "P1",
                "mttd": 420,
                "days_ago": 6,
                "root_cause": "db_config.py lacked connection pool max_overflow circuit breaker.",
                "what_worked": "Added pool_size=20, max_overflow=10 and PgBouncer limits.",
                "what_did_not_work": "Restarting Redis cache did not help.",
            },
            {
                "id": "INC-PAY-002",
                "title": "Webhook Signature Mismatch on Stripe Callback",
                "description": "Checkout webhook returned 400 after proxy body re-serialization.",
                "type": "webhook_error",
                "tier": "P1",
                "mttd": 95,
                "days_ago": 2,
                "root_cause": "Middleware parsed JSON before verifying raw Stripe-Signature header.",
                "what_worked": "Verified HMAC against raw request bytes before JSON parsing.",
                "what_did_not_work": "Increasing webhook timeout did not resolve 400s.",
            },
        ],
    },
    {
        "id": "proj-auth",
        "slug": "auth-service",
        "name": "Auth Service",
        "repo_name": "acme/auth-service",
        "description": "JWT signing key rotation rules, Redis session TTLs, SSH bastion access.",
        "allowlist_patterns": ["tests/fixtures/*", "*.mock.*", "package-lock.json", "*.svg"],
        "kb_doc": "Auth Service enforces key-only SSH on bastion nodes, 15m JWT rotation overlap, and Redis session TTL=3600s.",
        "incidents": [
            {
                "id": "INC-AUTH-001",
                "title": "Redis Session Eviction Spike on Login",
                "description": "Users logged out mid-checkout due to Redis maxmemory-policy.",
                "type": "session_eviction",
                "tier": "P1",
                "mttd": 360,
                "days_ago": 5,
                "root_cause": "Redis configured with allkeys-lru instead of volatile-lru.",
                "what_worked": "Switched Redis policy to volatile-lru and increased memory.",
                "what_did_not_work": "Clearing browser cookies did not stop evictions.",
            },
            {
                "id": "INC-AUTH-002",
                "title": "JWT Key Rotation 401 Burst",
                "description": "Token validation failed for 4 minutes after key rotation.",
                "type": "auth_failure",
                "tier": "P1",
                "mttd": 120,
                "days_ago": 3,
                "root_cause": "JWKS cache TTL exceeded new key propagation window.",
                "what_worked": "Dual-key grace window of 15 minutes during rotation.",
                "what_did_not_work": "Restarting API pods without JWKS refresh.",
            },
            {
                "id": "INC-AUTH-003",
                "title": "SSH Brute Force on Bastion-02",
                "description": "8,400 failed SSH login attempts from external scanner.",
                "type": "ssh_brute_force",
                "tier": "P1",
                "mttd": 45,
                "days_ago": 1,
                "root_cause": "Security group temporarily exposed port 22 to 0.0.0.0/0.",
                "what_worked": "Restricted port 22 to corporate VPN CIDR + fail2ban.",
                "what_did_not_work": "Single-IP block alone (attacker rotated IPs).",
            },
        ],
    },
    {
        "id": "proj-portal",
        "slug": "customer-portal",
        "name": "Customer Portal",
        "repo_name": "acme/customer-portal",
        "description": "Rate-limiting rules, PII egress restrictions, React BFF.",
        "allowlist_patterns": ["tests/fixtures/*", "*.mock.*", "package-lock.json", "*.svg"],
        "kb_doc": "Customer Portal BFF enforces 100 req/min rate limit per IP and strips PII fields before logging.",
        "incidents": [
            {
                "id": "INC-PORTAL-001",
                "title": "Bulk Order Export Rate-Limit Bypass",
                "description": "Automated scraper queried /api/orders without pagination cap.",
                "type": "data_egress",
                "tier": "P1",
                "mttd": 180,
                "days_ago": 4,
                "root_cause": "Missing per-user rate limit on /api/orders/export.",
                "what_worked": "Added token-bucket rate limit + max page_size=50.",
                "what_did_not_work": "Blocking User-Agent header only.",
            },
        ],
    },
]


async def seed_projects():
    await init_db()
    hindsight = get_hindsight_service()

    async with AsyncSessionLocal() as db:
        for p in PROJECTS:
            res = await db.execute(select(ProjectModel).where(ProjectModel.id == p["id"]))
            existing = res.scalars().first()
            if not existing:
                db.add(
                    ProjectModel(
                        id=p["id"],
                        slug=p["slug"],
                        name=p["name"],
                        repo_name=p["repo_name"],
                        description=p["description"],
                        allowlist_patterns=p["allowlist_patterns"],
                    )
                )
            else:
                existing.repo_name = p["repo_name"]
                existing.description = p["description"]

            await hindsight.retain_incident_experience(
                incident_data={
                    "id": f"KB-{p['slug'].upper()}",
                    "title": f"{p['name']} Architecture Baseline",
                    "incident_type": "architecture_baseline",
                    "severity": "LOW",
                    "description": p["kb_doc"],
                    "resolution": {"actions_taken": ["Documented in Knowledge Bank"], "outcome": "Active"},
                },
                postmortem_data={"root_cause": p["kb_doc"], "lessons_learned": p["kb_doc"]},
                bank_id=f"kb-{p['slug']}",
            )

            for inc_cfg in p["incidents"]:
                inc_res = await db.execute(select(IncidentModel).where(IncidentModel.id == inc_cfg["id"]))
                if not inc_res.scalars().first():
                    ts = datetime.now(timezone.utc) - timedelta(days=inc_cfg["days_ago"])
                    pm = {
                        "what_happened": inc_cfg["description"],
                        "root_cause": inc_cfg["root_cause"],
                        "what_was_done": inc_cfg["what_worked"],
                        "what_worked": inc_cfg["what_worked"],
                        "what_did_not_work": inc_cfg["what_did_not_work"],
                        "final_outcome": "Resolved with zero customer data loss.",
                        "lessons_learned": f"{inc_cfg['what_worked']} (Avoid: {inc_cfg['what_did_not_work']})",
                    }
                    db.add(
                        IncidentModel(
                            id=inc_cfg["id"],
                            project_id=p["id"],
                            title=inc_cfg["title"],
                            description=inc_cfg["description"],
                            incident_type=inc_cfg["type"],
                            severity="HIGH",
                            tier=inc_cfg["tier"],
                            status="POSTMORTEM_COMPLETE",
                            source="runtime_monitor",
                            target=p["slug"],
                            occurrence_count=1,
                            mttd_seconds=inc_cfg["mttd"],
                            detected_at=ts,
                            created_at=ts,
                            resolved_at=ts + timedelta(seconds=inc_cfg["mttd"]),
                            postmortem=pm,
                        )
                    )
                    db.add(
                        AuditLogModel(
                            id=f"AUD-{inc_cfg['id']}",
                            incident_id=inc_cfg["id"],
                            project_id=p["id"],
                            action_type="PAUSE_DEPLOY",
                            target=f"deploy/{p['slug']}",
                            reversible=True,
                            status="ACTIVE",
                            created_at=ts,
                        )
                    )
                    await hindsight.retain_incident_experience(
                        incident_data={
                            "id": inc_cfg["id"],
                            "title": inc_cfg["title"],
                            "incident_type": inc_cfg["type"],
                            "severity": "HIGH",
                            "description": inc_cfg["description"],
                            "resolution": {"actions_taken": [inc_cfg["what_worked"]], "outcome": "Resolved"},
                        },
                        postmortem_data=pm,
                        bank_id=f"project-{p['slug']}",
                    )

        await db.commit()
    print("Seeded 3 projects (Payments API: 2, Auth Service: 3, Customer Portal: 1) + Knowledge Banks.")


if __name__ == "__main__":
    asyncio.run(seed_projects())
