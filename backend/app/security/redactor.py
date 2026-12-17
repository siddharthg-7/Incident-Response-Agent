import fnmatch
import math
import re
from typing import Any, Dict, List, Optional, Tuple

SECRET_PATTERNS: List[Tuple[str, re.Pattern]] = [
    ("AWS_ACCESS_KEY", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("GITHUB_TOKEN", re.compile(r"\bgh[pousr]_[A-Za-z0-9_]{20,}\b")),
    ("STRIPE_KEY", re.compile(r"\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b")),
    ("GROQ_KEY", re.compile(r"\bgsk_[A-Za-z0-9]{20,}\b")),
    ("RESEND_KEY", re.compile(r"\bre_[A-Za-z0-9_]{20,}\b")),
    ("HINDSIGHT_KEY", re.compile(r"\bhsk_[A-Za-z0-9_]{20,}\b")),
    ("PRIVATE_KEY", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
    (
        "GENERIC_SECRET",
        re.compile(
            r"(?i)\b(api[_-]?key|secret|token|password|passwd|db_url|database_url)\s*[:=]\s*['\"]?([^\s'\",;]{8,})['\"]?"
        ),
    ),
]

HIGH_ENTROPY_TOKEN = re.compile(r"\b[A-Za-z0-9+/=_-]{24,}\b")


def shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    freq: Dict[str, int] = {}
    for ch in text:
        freq[ch] = freq.get(ch, 0) + 1
    length = len(text)
    return -sum((c / length) * math.log2(c / length) for c in freq.values())


def is_allowlisted(file_path: Optional[str], allowlist_patterns: Optional[List[str]]) -> bool:
    if not file_path or not allowlist_patterns:
        return False
    normalized = file_path.replace("\\", "/").lstrip("./")
    for pattern in allowlist_patterns:
        if fnmatch.fnmatch(normalized, pattern) or fnmatch.fnmatch(normalized.split("/")[-1], pattern):
            return True
    return False


def redact_text(
    text: str,
    file_path: Optional[str] = None,
    allowlist_patterns: Optional[List[str]] = None,
) -> Tuple[str, List[Dict[str, Any]]]:
    """Redact secrets from text at ingestion time before storage, LLM, or email.

    Returns (sanitized_text, findings_without_raw_secrets).
    """
    if not text or is_allowlisted(file_path, allowlist_patterns):
        return text, []

    findings: List[Dict[str, Any]] = []
    # Multi-line PEM private key block redaction first
    pem_pattern = dict(SECRET_PATTERNS)["PRIVATE_KEY"]
    for match in pem_pattern.finditer(text):
        line_no = text[: match.start()].count("\n") + 1
        findings.append({"type": "PRIVATE_KEY", "file_path": file_path or "log_stream", "line_number": line_no})
    text = pem_pattern.sub("***REDACTED_PRIVATE_KEY***", text)

    sanitized_lines: List[str] = []

    for line_num, line in enumerate(text.splitlines(), start=1):
        current = line
        for secret_type, pattern in SECRET_PATTERNS:
            if secret_type == "GENERIC_SECRET":
                def _mask_generic(match: re.Match) -> str:
                    findings.append({
                        "type": secret_type,
                        "file_path": file_path or "log_stream",
                        "line_number": line_num,
                    })
                    return f"{match.group(1)}=***REDACTED_{secret_type}***"

                current = pattern.sub(_mask_generic, current)
            else:
                if pattern.search(current):
                    findings.append({
                        "type": secret_type,
                        "file_path": file_path or "log_stream",
                        "line_number": line_num,
                    })
                    current = pattern.sub(f"***REDACTED_{secret_type}***", current)

        # Shannon entropy check for unmarked high-entropy tokens
        def _mask_entropy(match: re.Match) -> str:
            token = match.group(0)
            if "REDACTED_" in token:
                return token
            if shannon_entropy(token) >= 4.2 and any(c.isdigit() for c in token) and any(c.isalpha() for c in token):
                findings.append({
                    "type": "HIGH_ENTROPY_SECRET",
                    "file_path": file_path or "log_stream",
                    "line_number": line_num,
                })
                return "***REDACTED_HIGH_ENTROPY***"
            return token

        current = HIGH_ENTROPY_TOKEN.sub(_mask_entropy, current)
        sanitized_lines.append(current)

    return "\n".join(sanitized_lines), findings
