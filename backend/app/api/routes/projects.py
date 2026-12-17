from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from app.db.session import get_db
from app.hindsight.service import get_hindsight_service
from app.models.incident import AuditLogModel, IncidentModel, ProjectModel

router = APIRouter(tags=["Projects & Governance"])


class OverrideRequest(BaseModel):
    audit_log_id: Optional[str] = None
    overridden_by: Optional[str] = None
    actor: Optional[str] = None
    reason: str
    add_to_allowlist: Optional[str] = None


class OnboardQuestionRequest(BaseModel):
    question: str


@router.get("/api/projects")
async def list_projects(db: AsyncSession = Depends(get_db)) -> List[Dict[str, Any]]:
    res = await db.execute(select(ProjectModel).order_by(ProjectModel.name.asc()))
    projects = res.scalars().all()
    return [
        {
            "id": p.id,
            "slug": p.slug,
            "name": p.name,
            "repo_name": p.repo_name,
            "description": p.description,
            "allowlist_patterns": p.allowlist_patterns or [],
        }
        for p in projects
    ]


@router.get("/api/projects/{project_id}/dashboard")
async def get_project_dashboard(project_id: str, db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    proj_res = await db.execute(select(ProjectModel).where(ProjectModel.id == project_id))
    project = proj_res.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    inc_res = await db.execute(
        select(IncidentModel).where(IncidentModel.project_id == project_id).order_by(IncidentModel.created_at.desc())
    )
    incidents = inc_res.scalars().all()

    aud_res = await db.execute(
        select(AuditLogModel).where(AuditLogModel.project_id == project_id).order_by(AuditLogModel.created_at.desc())
    )
    audits = aud_res.scalars().all()

    open_count = sum(1 for i in incidents if i.status not in {"RESOLVED", "POSTMORTEM_COMPLETE"})
    resolved_count = len(incidents) - open_count
    mttds = [i.mttd_seconds for i in incidents if i.mttd_seconds is not None]
    avg_mttd = int(sum(mttds) / len(mttds)) if mttds else 0
    security_score = max(35, min(100, 100 - (open_count * 12)))

    # Build downfall trend grouped by incident order/date
    trend_map: Dict[str, Dict[str, Any]] = {}
    for inc in reversed(incidents):
        day = (inc.created_at or datetime.now(timezone.utc)).strftime("%Y-%m-%d")
        if day not in trend_map:
            trend_map[day] = {"date": day, "incidents": 0, "mttd_seconds": 0, "_count": 0}
        trend_map[day]["incidents"] += inc.occurrence_count or 1
        if inc.mttd_seconds is not None:
            trend_map[day]["mttd_seconds"] += inc.mttd_seconds
            trend_map[day]["_count"] += 1

    downfall_trend = []
    security_rate_trend = []
    base_score = 74
    for idx, row in enumerate(trend_map.values()):
        cnt = row.pop("_count")
        if cnt:
            row["mttd_seconds"] = int(row["mttd_seconds"] / cnt)
        downfall_trend.append(row)
        security_rate_trend.append({
            "date": row["date"],
            "score": min(100, base_score + (idx + 1) * 6),
        })

    blocked_leaks_count = sum(1 for a in audits if a.status == "ACTIVE")
    memory_patterns_count = sum(1 for i in incidents if i.postmortem is not None)

    return {
        "project": {
            "id": project.id,
            "slug": project.slug,
            "name": project.name,
            "repo_name": project.repo_name,
            "description": project.description,
        },
        "security_health_score": security_score,
        "blocked_leaks_count": blocked_leaks_count,
        "memory_patterns_count": memory_patterns_count,
        "open_incidents": open_count,
        "resolved_incidents": resolved_count,
        "avg_mttd_seconds": avg_mttd,
        "security_rate_trend": security_rate_trend,
        "downfall_trend": downfall_trend,
        "recent_incidents": [
            {
                "id": i.id,
                "title": i.title,
                "description": i.description,
                "source": i.source,
                "tier": i.tier,
                "severity": i.severity,
                "status": i.status,
                "occurrence_count": i.occurrence_count or 1,
                "mttd_seconds": i.mttd_seconds,
                "created_at": i.created_at.isoformat() if i.created_at else None,
                "postmortem": i.postmortem,
            }
            for i in incidents
        ],
        "audit_logs": [
            {
                "id": a.id,
                "incident_id": a.incident_id,
                "action_type": a.action_type,
                "target": a.target,
                "reversible": a.reversible,
                "status": a.status,
                "overridden_by": a.overridden_by,
                "override_reason": a.override_reason,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in audits
        ],
    }


@router.get("/api/projects/{project_id}/suggestions")
async def get_project_suggestions(project_id: str, db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    proj_res = await db.execute(select(ProjectModel).where(ProjectModel.id == project_id))
    project = proj_res.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    hindsight = get_hindsight_service()
    bank_id = f"project-{project.slug}"
    reflected = await hindsight.reflect_on_bank(
        query=f"Summarize top recurring incidents, root causes, and preventive recommendations for {project.name}.",
        bank_id=bank_id,
    )
    text = reflected.get("text") or ""
    suggestions = [s.strip() for s in text.split("|") if s.strip()] if text else []
    if not suggestions:
        suggestions = [f"No recurring patterns yet in {bank_id}. Resolve and retain post-mortems to build suggestions."]
    return {"project_id": project_id, "bank_id": bank_id, "suggestions": suggestions, "source": "hindsight_reflect"}


@router.post("/api/projects/{project_id}/onboard/ask")
@router.post("/api/projects/{project_id}/onboarding/query")
async def ask_onboarding_question(
    project_id: str,
    body: OnboardQuestionRequest,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    proj_res = await db.execute(select(ProjectModel).where(ProjectModel.id == project_id))
    project = proj_res.scalars().first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    hindsight = get_hindsight_service()
    kb_matches = await hindsight.recall_similar_incidents(
        incident_context=body.question, query=body.question, limit=3, bank_id=f"kb-{project.slug}"
    )
    mem_matches = await hindsight.recall_similar_incidents(
        incident_context=body.question, query=body.question, limit=3, bank_id=f"project-{project.slug}"
    )
    sources = [m.model_dump(mode="json") for m in (kb_matches + mem_matches)]
    answer_parts = [
        f"[{m.source_incident_id}] {m.past_root_cause or m.what_happened} — Lesson: {m.lesson_learned or 'N/A'}"
        for m in (kb_matches + mem_matches)
    ]
    return {
        "project_id": project_id,
        "answer": " | ".join(answer_parts) if answer_parts else f"No onboarding records found yet for {project.name}.",
        "sources": sources,
    }


@router.post("/api/incidents/{incident_id}/override")
async def override_containment(
    incident_id: str,
    body: OverrideRequest,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    inc_res = await db.execute(select(IncidentModel).where(IncidentModel.id == incident_id))
    incident = inc_res.scalars().first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    actor_name = body.actor or body.overridden_by or "security_lead"
    audit = None
    if body.audit_log_id:
        aud_res = await db.execute(
            select(AuditLogModel).where(
                AuditLogModel.id == body.audit_log_id,
                AuditLogModel.incident_id == incident_id,
            )
        )
        audit = aud_res.scalars().first()
    else:
        aud_res = await db.execute(
            select(AuditLogModel)
            .where(AuditLogModel.incident_id == incident_id)
            .order_by(AuditLogModel.created_at.desc())
        )
        audit = aud_res.scalars().first()

    if audit:
        audit.status = "OVERRIDDEN"
        audit.overridden_by = actor_name
        audit.override_reason = body.reason
        audit.overridden_at = datetime.now(timezone.utc)

    override_entry = AuditLogModel(
        incident_id=incident_id,
        project_id=incident.project_id,
        action_type="override_rollback",
        target=audit.target if audit else (incident.target or "containment"),
        reversible=False,
        status="OVERRIDDEN",
        overridden_by=actor_name,
        override_reason=body.reason,
        overridden_at=datetime.now(timezone.utc),
    )
    db.add(override_entry)
    incident.status = "OVERRIDDEN"
    await db.commit()

    # Retain false-positive override exception into project memory bank & update allowlist
    if incident.project_id:
        proj_res = await db.execute(select(ProjectModel).where(ProjectModel.id == incident.project_id))
        project = proj_res.scalars().first()
        if project:
            if body.add_to_allowlist:
                patterns = list(project.allowlist_patterns or [])
                if body.add_to_allowlist not in patterns:
                    patterns.append(body.add_to_allowlist)
                    project.allowlist_patterns = patterns
                    flag_modified(project, "allowlist_patterns")
                    await db.commit()
            hindsight = get_hindsight_service()
            await hindsight.retain_incident_experience(
                incident_data={
                    "id": incident_id,
                    "title": f"False Positive Override ({override_entry.action_type})",
                    "incident_type": "false_positive_override",
                    "severity": "LOW",
                    "target": override_entry.target,
                    "description": body.reason,
                    "resolution": {"actions_taken": [f"Overridden by {actor_name}"], "outcome": "Restored / Unblocked"},
                },
                postmortem_data={
                    "root_cause": f"False positive on {override_entry.target}: {body.reason}",
                    "lessons_learned": f"Allowlist {body.add_to_allowlist or override_entry.target} to avoid future false blocks.",
                },
                bank_id=f"project-{project.slug}",
            )

    return {"status": "OVERRIDDEN", "audit_log_id": override_entry.id, "incident_id": incident_id}
