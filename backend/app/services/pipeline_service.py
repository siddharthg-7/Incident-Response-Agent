import hashlib
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.llm_client import call_groq_json
from app.db.session import AsyncSessionLocal
from app.hindsight.service import get_hindsight_service
from app.models.incident import AuditLogModel, IncidentModel, ProjectModel
from app.services.email_service import send_incident_alert_email

logger = logging.getLogger(__name__)


def compute_signature_hash(project_id: str, event_type: str, normalized_sig: str) -> str:
    raw = f"{project_id}|{event_type}|{normalized_sig.strip().lower()}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]


def determine_tier(event_type: str, redaction_findings: List[Dict[str, Any]], severity_hint: str = "") -> str:
    if redaction_findings or event_type in {"secret_leak", "data_exfiltration"}:
        return "P0"
    if severity_hint.upper() in {"CRITICAL", "HIGH"} or event_type in {"runtime_5xx_spike", "ssh_brute_force", "db_timeout"}:
        return "P1"
    return "P2"


async def process_sanitized_event(event_payload: Dict[str, Any], db_session: Optional[AsyncSession] = None) -> Dict[str, Any]:
    """Steps 5-10 of the Always-On Event Pipeline (runs in BackgroundTasks or tests)."""
    own_session = db_session is None
    session = db_session or AsyncSessionLocal()
    try:
        project_id: str = event_payload["project_id"]
        project_slug: str = event_payload["project_slug"]
        project_name: str = event_payload["project_name"]
        event_type: str = event_payload["event_type"]
        title: str = event_payload["title"]
        description: str = event_payload["description"]
        source: str = event_payload.get("source", "webhook")
        target: str = event_payload.get("target", project_slug)
        indicators: List[str] = event_payload.get("indicators", [])
        redaction_findings: List[Dict[str, Any]] = event_payload.get("redaction_findings", [])
        normalized_sig: str = event_payload.get("normalized_signature", title)
        severity_hint: str = event_payload.get("severity_hint", "HIGH")

        # Step 5: Deduplicate within 10-minute sliding window & assign tier
        sig_hash = compute_signature_hash(project_id, event_type, normalized_sig)
        cutoff = datetime.now(timezone.utc) - timedelta(minutes=10)
        stmt = (
            select(IncidentModel)
            .where(IncidentModel.signature_hash == sig_hash)
            .where(IncidentModel.status.notin_(["RESOLVED", "POSTMORTEM_COMPLETE"]))
            .order_by(IncidentModel.created_at.desc())
        )
        res = await session.execute(stmt)
        existing = res.scalars().first()

        if existing and existing.created_at:
            created = existing.created_at if existing.created_at.tzinfo else existing.created_at.replace(tzinfo=timezone.utc)
            if created >= cutoff:
                existing.occurrence_count = (existing.occurrence_count or 1) + 1
                evidence = dict(existing.evidence or {})
                timestamps = list(evidence.get("occurrence_timestamps", []))
                timestamps.append(datetime.now(timezone.utc).isoformat())
                evidence["occurrence_timestamps"] = timestamps[-20:]
                existing.evidence = evidence
                await session.commit()
                logger.info(f"Deduplicated event into {existing.id} (count={existing.occurrence_count})")
                return {"deduplicated": True, "incident_id": existing.id, "occurrence_count": existing.occurrence_count}

        tier = determine_tier(event_type, redaction_findings, severity_hint)
        sev_map = {"P0": "CRITICAL", "P1": "HIGH", "P2": "MEDIUM"}

        # Step 6: Hindsight Recall (Project Memory Bank + Knowledge Bank)
        hindsight = get_hindsight_service()
        project_bank = f"project-{project_slug}"
        kb_bank = f"kb-{project_slug}"
        query = f"{title} {description} {' '.join(indicators)}".strip()

        recalled_memories = await hindsight.recall_similar_incidents(
            incident_context=description, query=query, limit=3, bank_id=project_bank
        )
        kb_matches = await hindsight.recall_similar_incidents(
            incident_context=description, query=query, limit=2, bank_id=kb_bank
        )

        # Step 7: Groq Triage & Diagnosis (with fallback)
        groq_result = await call_groq_json(
            system_prompt=(
                "You are an autonomous security triage agent. Never suggest modifying production source code directly. "
                "Return ONLY JSON with keys: probable_root_cause (str), confidence (float 0..1), "
                "recommended_action (str), past_incident_refs (list[str]), what_to_avoid (list[str])."
            ),
            user_prompt=json.dumps(
                {
                    "project": project_name,
                    "tier": tier,
                    "title": title,
                    "description": description,
                    "redactions": redaction_findings,
                    "recalled_memories": [
                        {
                            "id": m.source_incident_id,
                            "root_cause": m.past_root_cause,
                            "lesson": m.lesson_learned,
                            "what_did_not_work": m.what_did_not_work,
                        }
                        for m in recalled_memories
                    ],
                    "knowledge_bank": [k.lesson_learned or k.what_happened for k in kb_matches],
                },
                default=str,
            ),
        )

        if groq_result:
            root_cause = groq_result.get("probable_root_cause") or "Automated triage flagged anomaly."
            confidence = float(groq_result.get("confidence", 0.88 if recalled_memories else 0.72))
            rec_action = groq_result.get("recommended_action") or "Review containment report and verify fix."
            what_to_avoid = [str(x) for x in groq_result.get("what_to_avoid", [])]
        else:
            top = recalled_memories[0] if recalled_memories else None
            root_cause = (
                f"Matches prior {top.source_incident_id}: {top.past_root_cause}"
                if top and top.past_root_cause
                else f"Rule-based {tier} triage for {event_type}"
            )
            confidence = 0.92 if recalled_memories else 0.75
            rec_action = top.lesson_learned if (top and top.lesson_learned) else "Inspect redacted diff/logs and apply manual patch."
            what_to_avoid = [m.what_did_not_work for m in recalled_memories if m.what_did_not_work]

        # Step 8 & 9: Create Incident + Reversible Containment Audit Log
        incident = IncidentModel(
            project_id=project_id,
            title=title,
            description=description,
            incident_type=event_type,
            severity=sev_map[tier],
            tier=tier,
            status="RECOMMENDATION_READY",
            source=source,
            target=target,
            signature_hash=sig_hash,
            occurrence_count=1,
            redaction_summary=redaction_findings,
            indicators=indicators,
            evidence={
                "redaction_count": len(redaction_findings),
                "kb_refs": [k.source_incident_id for k in kb_matches],
            },
            analysis={
                "classification": f"{tier} / {event_type}",
                "suspected_root_cause": root_cause,
                "summary": description[:300],
                "assessed_severity": sev_map[tier],
                "confidence": confidence,
                "tactics": ["Automated Webhook Triage"],
                "extracted_iocs": indicators,
            },
            recommendation={
                "recommended_response": rec_action,
                "why_this_response": f"Synthesized from {'Hindsight match ' + recalled_memories[0].source_incident_id if recalled_memories else 'baseline security policy'}.",
                "recommended_actions": [rec_action],
                "what_to_avoid": what_to_avoid,
                "rationale": root_cause,
                "confidence": confidence,
                "recalled_experiences": [m.model_dump(mode="json") for m in recalled_memories],
            },
        )
        session.add(incident)
        await session.flush()

        containment_desc = "Logged P2 warning (no containment block needed)"
        if tier in {"P0", "P1"}:
            action_type = "BLOCK_PR" if event_type == "secret_leak" else "PAUSE_DEPLOY"
            containment_desc = f"{action_type} on {target} (reversible)"
            audit = AuditLogModel(
                incident_id=incident.id,
                project_id=project_id,
                action_type=action_type,
                target=target,
                reversible=True,
                status="ACTIVE",
            )
            session.add(audit)

        await session.commit()

        # Step 10: Deduplicated Email Alert for new P0/P1
        if tier in {"P0", "P1"}:
            matched_ref = recalled_memories[0].source_incident_id if recalled_memories else None
            await send_incident_alert_email(
                project_name=project_name,
                project_id=project_id,
                incident_id=incident.id,
                tier=tier,
                title=title,
                containment_action=containment_desc,
                matched_past_incident=matched_ref,
                redacted_summary=description,
            )

        return {"deduplicated": False, "incident_id": incident.id, "tier": tier, "containment": containment_desc}
    finally:
        if own_session:
            await session.close()
