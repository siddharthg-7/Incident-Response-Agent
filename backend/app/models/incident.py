from datetime import datetime, timezone
import uuid
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text
from app.db.session import Base


class ProjectModel(Base):
    """Project registry mapping repository names to server-side Hindsight bank IDs."""
    __tablename__ = "projects"

    id = Column(String(64), primary_key=True)
    slug = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(128), nullable=False)
    repo_name = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    allowlist_patterns = Column(JSON, default=lambda: ["tests/fixtures/*", "*.mock.*", "package-lock.json", "*.svg", "*.example"])
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class IncidentModel(Base):
    """SQLAlchemy model for persisting incidents and their complete lifecycle states."""
    __tablename__ = "incidents"

    id = Column(String(64), primary_key=True, default=lambda: f"INC-{uuid.uuid4().hex[:8].upper()}")
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    incident_type = Column(String(64), nullable=False, default="general")
    severity = Column(String(32), nullable=False, default="MEDIUM")
    status = Column(String(32), nullable=False, default="NEW")
    
    source = Column(String(255), nullable=True)
    target = Column(String(255), nullable=True)
    analyst_assigned = Column(String(128), nullable=True, default="soc_lead_analyst")
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=True, index=True)
    tier = Column(String(8), nullable=False, default="P2")
    signature_hash = Column(String(64), nullable=True, index=True)
    occurrence_count = Column(Integer, nullable=False, default=1)
    redaction_summary = Column(JSON, default=list)
    indicators = Column(JSON, default=list)
    evidence = Column(JSON, default=dict)

    
    analysis = Column(JSON, nullable=True)
    recommendation = Column(JSON, nullable=True)
    resolution = Column(JSON, nullable=True)
    postmortem = Column(JSON, nullable=True)
    
    detected_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    mttd_seconds = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class AuditLogModel(Base):
    """Immutable audit log of autonomous containment actions and security-lead overrides."""
    __tablename__ = "audit_logs"

    id = Column(String(64), primary_key=True, default=lambda: f"AUD-{uuid.uuid4().hex[:8].upper()}")
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False, index=True)
    project_id = Column(String(64), ForeignKey("projects.id"), nullable=True, index=True)
    action_type = Column(String(64), nullable=False)
    target = Column(String(255), nullable=False)
    reversible = Column(Boolean, nullable=False, default=True)
    status = Column(String(32), nullable=False, default="ACTIVE")
    overridden_by = Column(String(128), nullable=True)
    override_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    overridden_at = Column(DateTime(timezone=True), nullable=True)
