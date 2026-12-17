from datetime import datetime, timezone
import json
import logging
from typing import Any, Dict, List, Optional
from app.core.config import settings
from app.hindsight.base import BaseHindsightAdapter
from app.hindsight.mock_adapter import MockHindsightAdapter
from app.hindsight.client_adapter import HindsightClientAdapter
from app.schemas.incident import RecalledExperience

logger = logging.getLogger(__name__)


class HindsightService:
    """Core memory service providing outcome-oriented recall and retain for Sentinel Agent."""

    def __init__(self, adapter: Optional[BaseHindsightAdapter] = None):
        if adapter is not None:
            self.adapter = adapter
        elif settings.HINDSIGHT_MODE == "client":
            self.adapter = HindsightClientAdapter(
                base_url=settings.HINDSIGHT_BASE_URL,
                api_key=settings.HINDSIGHT_API_KEY
            )
        else:
            self.adapter = MockHindsightAdapter()

        self.bank_id = settings.HINDSIGHT_BANK_ID

    def format_experience_capsule(
        self,
        incident_data: Dict[str, Any],
        postmortem_data: Optional[Dict[str, Any]] = None
    ) -> str:
        """Construct a structured, outcome-oriented experience text for Hindsight retention."""
        resolution = incident_data.get("resolution") or {}
        postmortem = postmortem_data or incident_data.get("postmortem") or {}
        analysis = incident_data.get("analysis") or {}

        actions = resolution.get("actions_taken", [])
        if isinstance(actions, list):
            actions_str = "; ".join(str(a) for a in actions)
        else:
            actions_str = str(actions)

        capsule = (
            f"INCIDENT: {incident_data.get('id', 'UNKNOWN')} - {incident_data.get('title', '')}\n"
            f"TYPE: {incident_data.get('incident_type', 'general')} | SEVERITY: {incident_data.get('severity', 'UNKNOWN')}\n"
            f"SOURCE: {incident_data.get('source', 'N/A')} -> TARGET: {incident_data.get('target', 'N/A')}\n"
            f"INDICATORS: {', '.join(incident_data.get('indicators', []))}\n"
            f"ANALYSIS SUMMARY: {analysis.get('summary', incident_data.get('description', ''))}\n"
            f"ROOT CAUSE: {postmortem.get('root_cause', 'Under investigation')}\n"
            f"RESPONSE ACTIONS TAKEN: {actions_str}\n"
            f"WHAT WORKED: {postmortem.get('what_worked', 'N/A')}\n"
            f"WHAT DID NOT WORK (AVOID): {postmortem.get('what_did_not_work', 'None recorded')}\n"
            f"OUTCOME: {resolution.get('outcome', 'Resolved')}\n"
            f"LESSONS LEARNED: {postmortem.get('lessons_learned', 'Standard runbook applied')}\n"
        )
        return capsule

    async def retain_incident_experience(
        self,
        incident_data: Dict[str, Any],
        postmortem_data: Optional[Dict[str, Any]] = None,
        bank_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Retain an incident experience into Hindsight memory."""
        target_bank = bank_id or self.bank_id
        capsule_text = self.format_experience_capsule(incident_data, postmortem_data)
        
        resolution = incident_data.get("resolution") or {}
        postmortem = postmortem_data or incident_data.get("postmortem") or {}
        
        metadata = {
            "incident_id": incident_data.get("id"),
            "title": incident_data.get("title"),
            "incident_type": incident_data.get("incident_type"),
            "severity": incident_data.get("severity"),
            "root_cause": postmortem.get("root_cause"),
            "actions_taken": resolution.get("actions_taken", []),
            "what_worked": postmortem.get("what_worked"),
            "what_did_not_work": postmortem.get("what_did_not_work"),
            "outcome": resolution.get("outcome"),
            "lessons_learned": postmortem.get("lessons_learned"),
            "incident_pattern": postmortem.get("incident_pattern") or incident_data.get("incident_type"),
            "what_happened": postmortem.get("what_happened") or incident_data.get("description"),
            "relevance_label": f"Historical Retained Capsule ({incident_data.get('id')})",
            "timestamp": incident_data.get("updated_at") or incident_data.get("created_at") or datetime.now(timezone.utc).isoformat(),
        }

        result = await self.adapter.retain(
            bank_id=target_bank,
            content=capsule_text,
            metadata=metadata
        )
        logger.info(f"Retained incident {incident_data.get('id')} to Hindsight bank {target_bank}")
        return result

    async def recall_similar_incidents(
        self,
        incident_context: str,
        query: str,
        limit: int = 3,
        bank_id: Optional[str] = None,
    ) -> List[RecalledExperience]:
        """Recall relevant past experiences given current incident context and search terms."""
        target_bank = bank_id or self.bank_id
        combined_query = f"{query} {incident_context}".strip()
        raw_matches = await self.adapter.recall(
            bank_id=target_bank,
            query=combined_query,
            limit=limit
        )

        recalled = []
        for match in raw_matches:
            meta = match.get("metadata") or {}
            content = match.get("content") or ""
            
            # Extract root cause and lessons from metadata or text
            root_cause = meta.get("root_cause")
            outcome = meta.get("outcome")
            lessons = meta.get("lessons_learned")
            actions = meta.get("actions_taken", [])
            incident_id = meta.get("incident_id") or match.get("id", "HISTORICAL")
            title = meta.get("title") or "Historical Incident"

            score = float(match.get("score", 0.8))
            relevance_label = meta.get("relevance_label") or f"Relevant past experience ({int(score * 100)}% Match)"
            pattern = meta.get("incident_pattern") or f"{meta.get('incident_type', 'Security Incident')} pattern"
            what_happened = meta.get("what_happened") or (content.split("\n")[0] if content else "Historical incident documented.")
            
            ts_val = meta.get("timestamp")
            if isinstance(ts_val, str):
                try:
                    ts = datetime.fromisoformat(ts_val.replace("Z", "+00:00"))
                except Exception:
                    ts = datetime.now(timezone.utc)
            elif isinstance(ts_val, datetime):
                ts = ts_val
            else:
                ts = datetime.now(timezone.utc)

            recalled.append(RecalledExperience(
                source_incident_id=incident_id,
                title=title,
                similarity_score=score,
                past_root_cause=root_cause,
                past_actions_taken=actions if isinstance(actions, list) else [str(actions)],
                past_outcome=outcome,
                lesson_learned=lessons,
                what_did_not_work=meta.get("what_did_not_work"),
                incident_pattern=pattern,
                relevance_label=relevance_label,
                what_happened=what_happened,
                timestamp=ts
            ))

        return recalled

    async def reflect_on_bank(
        self,
        query: str,
        bank_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Synthesize patterns and proactive suggestions via Hindsight reflect."""
        target_bank = bank_id or self.bank_id
        return await self.adapter.reflect(bank_id=target_bank, query=query)

    async def health_check(self) -> Dict[str, Any]:
        """Check memory engine connectivity."""
        return await self.adapter.health_check()


# Global singleton instance for service access
_default_hindsight_service: Optional[HindsightService] = None


def get_hindsight_service() -> HindsightService:
    global _default_hindsight_service
    if _default_hindsight_service is None:
        _default_hindsight_service = HindsightService()
    return _default_hindsight_service
