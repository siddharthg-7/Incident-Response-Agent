import hashlib
import hmac
import json
import logging
from typing import Any, Dict, List

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import get_db
from app.models.incident import ProjectModel
from app.security.redactor import redact_text
from app.services.pipeline_service import process_sanitized_event

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


def _verify_github_signature(raw_body: bytes, signature_header: str, secret: str) -> bool:
    if not secret or not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header)


@router.post("/github", status_code=status.HTTP_202_ACCEPTED)
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_hub_signature_256: str = Header(default=""),
    x_github_event: str = Header(default="push"),
    db: AsyncSession = Depends(get_db),
):
    raw_body = await request.body()
    # Step 1: Verify HMAC-SHA256 signature
    if not _verify_github_signature(raw_body, x_hub_signature_256, settings.GITHUB_WEBHOOK_SECRET or ""):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid GitHub webhook signature")

    payload = json.loads(raw_body.decode("utf-8"))
    repo_full_name = (payload.get("repository") or {}).get("full_name")
    if not repo_full_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing repository.full_name")

    # Step 2: Server-side project resolution
    res = await db.execute(select(ProjectModel).where(ProjectModel.repo_name == repo_full_name))
    project = res.scalars().first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown project repository: {repo_full_name}")

    # Step 3: Ingestion-first redaction + allowlist check BEFORE queuing
    allowlist = project.allowlist_patterns or []
    all_findings: List[Dict[str, Any]] = []
    sanitized_snippets: List[str] = []

    pr = payload.get("pull_request") or {}
    if pr:
        pr_body = pr.get("body") or ""
        clean_body, findings = redact_text(pr_body, file_path=f"PR#{pr.get('number', '?')}", allowlist_patterns=allowlist)
        all_findings.extend(findings)
        if clean_body:
            sanitized_snippets.append(f"PR #{pr.get('number')}: {clean_body}")

    if payload.get("diff"):
        diff_file = payload.get("file_path", "commit_diff")
        clean_diff, findings = redact_text(str(payload["diff"]), file_path=diff_file, allowlist_patterns=allowlist)
        all_findings.extend(findings)
        sanitized_snippets.append(f"[{diff_file}] {clean_diff}")

    for commit in payload.get("commits", []):
        diff_text = commit.get("diff") or commit.get("message") or ""
        files = commit.get("modified", []) + commit.get("added", [])
        file_path = files[0] if files else "commit_diff"
        clean_diff, findings = redact_text(diff_text, file_path=file_path, allowlist_patterns=allowlist)
        all_findings.extend(findings)
        sanitized_snippets.append(f"[{file_path}] {clean_diff}")

    event_type = "secret_leak" if all_findings else f"github_{x_github_event}"
    target = f"PR #{pr['number']}" if pr.get("number") else (payload.get("ref") or project.repo_name)
    title = (
        f"Exposed Secret Detected in {project.name} ({target})"
        if all_findings
        else f"Code Push Security Check on {project.name} ({target})"
    )

    sanitized_event = {
        "project_id": project.id,
        "project_slug": project.slug,
        "project_name": project.name,
        "event_type": event_type,
        "title": title,
        "description": "\n".join(sanitized_snippets) or f"GitHub event on {repo_full_name}",
        "source": (payload.get("sender") or {}).get("login", "github_webhook"),
        "target": target,
        "indicators": [f["type"] for f in all_findings] or [target],
        "redaction_findings": all_findings,
        "normalized_signature": f"{event_type}:{target}",
        "severity_hint": "CRITICAL" if all_findings else "MEDIUM",
    }

    # Step 4: Return 202 Accepted immediately and process async
    background_tasks.add_task(process_sanitized_event, sanitized_event)
    return {
        "accepted": True,
        "project_id": project.id,
        "redactions_applied": len(all_findings),
    }


@router.post("/logs", status_code=status.HTTP_202_ACCEPTED)
async def logs_webhook(
    payload: Dict[str, Any],
    background_tasks: BackgroundTasks,
    authorization: str = Header(default=""),
    db: AsyncSession = Depends(get_db),
):
    # Step 1: Verify Bearer token
    expected_token = settings.LOG_STREAM_TOKEN or ""
    provided_token = authorization.replace("Bearer ", "").strip() if authorization.startswith("Bearer ") else ""
    if not expected_token or not provided_token or not hmac.compare_digest(expected_token, provided_token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid log stream Bearer token")

    project_slug = payload.get("project_slug")
    project_id = payload.get("project_id")
    if not project_slug and not project_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing project_slug or project_id")

    # Step 2: Server-side project resolution
    if project_id:
        res = await db.execute(select(ProjectModel).where(ProjectModel.id == project_id))
    else:
        res = await db.execute(select(ProjectModel).where(ProjectModel.slug == project_slug))
    project = res.scalars().first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Unknown project: {project_id or project_slug}")

    # Step 3: Ingestion-first redaction
    raw_msg = str(payload.get("log_message") or payload.get("message") or "")
    clean_msg, findings = redact_text(raw_msg, file_path=payload.get("service", "runtime_log"), allowlist_patterns=project.allowlist_patterns)

    error_code = str(payload.get("error_code", "500"))
    event_type = payload.get("event_type") or payload.get("error_type") or ("runtime_5xx_spike" if error_code.startswith("5") else "runtime_anomaly")
    service_name = payload.get("service", project.slug)

    sanitized_event = {
        "project_id": project.id,
        "project_slug": project.slug,
        "project_name": project.name,
        "event_type": event_type,
        "title": f"{error_code} Spike on {service_name} ({project.name})",
        "description": clean_msg,
        "source": payload.get("source_ip", "runtime_monitor"),
        "target": service_name,
        "indicators": [error_code, service_name],
        "redaction_findings": findings,
        "normalized_signature": f"{event_type}:{service_name}:{error_code}",
        "severity_hint": str(payload.get("severity", "HIGH")),
    }

    # Step 4: Return 202 Accepted immediately
    background_tasks.add_task(process_sanitized_event, sanitized_event)
    return {
        "accepted": True,
        "project_id": project.id,
        "redactions_applied": len(findings),
    }
