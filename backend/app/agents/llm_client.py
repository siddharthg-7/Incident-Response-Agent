import asyncio
import json
import logging
from typing import Any, Dict, Optional

from groq import AsyncGroq

from app.core.config import settings

logger = logging.getLogger(__name__)


async def call_groq_json(
    system_prompt: str,
    user_prompt: str,
    provider: Optional[str] = None,
    timeout_seconds: float = 15.0,
) -> Optional[Dict[str, Any]]:
    """Call Groq LLM and parse a JSON response, with one retry and safe fallback.

    Returns None when provider is 'mock', API key is missing, or all attempts fail.
    """
    active_provider = (provider or settings.LLM_PROVIDER or "mock").lower()
    api_key = settings.LLM_API_KEY or settings.GROQ_API_KEY
    if active_provider == "mock" or not api_key:
        return None

    client = AsyncGroq(api_key=api_key, timeout=timeout_seconds)
    model_name = settings.LLM_MODEL or "openai/gpt-oss-120b"

    for attempt in range(2):
        try:
            response = await client.chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=settings.LLM_TEMPERATURE,
                response_format={"type": "json_object"},
            )
            content = (response.choices[0].message.content or "").strip()
            if not content:
                raise ValueError("Empty LLM response")
            if content.startswith("```"):
                content = content.strip("`")
                if content.startswith("json"):
                    content = content[4:].strip()
            return json.loads(content)
        except Exception as exc:
            logger.warning(f"Groq JSON call attempt {attempt + 1} failed: {exc}")
            if attempt == 0:
                await asyncio.sleep(1.0)
    return None
