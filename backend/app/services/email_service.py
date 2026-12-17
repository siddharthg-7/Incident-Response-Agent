import asyncio
import logging
from typing import Any, Dict, List, Optional

import resend

from app.core.config import settings

logger = logging.getLogger(__name__)


async def send_incident_alert_email(
    project_name: str,
    project_id: str,
    incident_id: str,
    tier: str,
    title: str,
    containment_action: str,
    matched_past_incident: Optional[str] = None,
    redacted_summary: str = "",
) -> Dict[str, Any]:
    """Send a deduplicated P0/P1 alert email via Resend with redacted details only."""
    api_key = settings.EMAIL_API_KEY
    recipients_raw = settings.ALERT_TO_EMAILS or ""
    recipients: List[str] = [e.strip() for e in recipients_raw.split(",") if e.strip()]

    if not api_key or not recipients:
        logger.info(f"[Email Dry-Run] Would alert {tier} {incident_id} for {project_name}")
        return {"sent": False, "reason": "dry_run_missing_config", "incident_id": incident_id}

    resend.api_key = api_key
    dashboard_url = f"http://localhost:5173/incidents/{incident_id}?project={project_id}"
    match_line = matched_past_incident or "No prior Hindsight match (baseline incident)"

    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; color: #0f172a;">
      <h2 style="color: #b91c1c;">[{tier}] Sentinel Memory Alert — {project_name}</h2>
      <p><strong>Incident:</strong> {incident_id} — {title}</p>
      <p><strong>Autonomous Containment Taken:</strong> {containment_action}</p>
      <p><strong>Matched Past Incident (Hindsight):</strong> {match_line}</p>
      <p><strong>Redacted Summary:</strong><br/><code>{redacted_summary[:500]}</code></p>
      <p style="margin-top: 16px;">
        <a href="{dashboard_url}" style="background:#0f766e;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;">
          Open Project Dashboard
        </a>
      </p>
    </div>
    """

    params: Dict[str, Any] = {
        "from": settings.ALERT_FROM_EMAIL,
        "to": recipients,
        "subject": f"[{tier}] Sentinel Alert ({project_name}): {title[:60]}",
        "html": html_body,
    }
    try:
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Sent {tier} alert email for {incident_id} via Resend")
        return {"sent": True, "id": result.get("id") if isinstance(result, dict) else str(result)}
    except Exception as exc:
        logger.error(f"Resend email failed for {incident_id}: {exc}")
        return {"sent": False, "error": str(exc)}
