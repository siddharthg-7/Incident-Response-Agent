# Sentinel Memory

> **Always-On Incident Response & Security Shield powered by Hindsight Persistent Memory.**  
> Detects leaked secrets and runtime outages 24/7, redacts credentials before AI or storage ever sees them, executes reversible containment, and learns from every human-verified post-mortem.

**48-Second 3D Interactive Demo:** [Open Live 3D Walkthrough (`http://localhost:5173/demo.html`)](http://localhost:5173/demo.html) · [Demo Video (`Sentinel_Memory_Demo.mp4`)](Sentinel_Memory_Demo.mp4)

![Sentinel Memory Always-On Pipeline](docs/assets/sentinel-hero-flow.gif)

---

## Core Architecture

```mermaid
flowchart LR
    GH["GitHub Push / PR\n(X-Hub-Signature-256)"] --> WH["FastAPI Webhooks\n(/webhooks/github, /logs)"]
    LOGS["Runtime 5xx Logs\n(Bearer Token)"] --> WH
    WH --> RED["Ingestion-First Redactor\n(Regex + Entropy + Allowlist)"]
    RED -->|"202 Accepted (<200ms)"| BG["Async Worker Pipeline\n(10-Min Deduplication)"]

    BG --> HS_MEM[("Hindsight Memory\nproject-<slug>")]
    BG --> HS_KB[("Hindsight Knowledge\nkb-<slug>")]
    HS_MEM --> GROQ["Groq Triage\n(openai/gpt-oss-120b)"]
    HS_KB --> GROQ

    GROQ --> CONT["Reversible Containment\n(Audit Trail + Override)"]
    CONT --> EMAIL["Resend Alert Email\n(Redacted P0 / P1)"]
    CONT --> UI["Project Dashboard\n(Recharts + Onboarding)"]
    UI -->|"Mark Resolved & Save Lesson"| HS_MEM
```

---

## How Hindsight Memory Works

![Hindsight Learning Curve](docs/assets/learning-curve.gif)

| Dimension | Stateless Chatbot / Basic RAG | Sentinel Memory + Hindsight |
| :--- | :--- | :--- |
| **Memory Scope** | Resets to zero on every prompt | Isolated per project (`project-<slug>` & `kb-<slug>`) |
| **What Is Stored** | Static textbook chunks | Structured Experience Capsules (`root_cause`, `what_worked`, `what_did_not_work`) |
| **Failed Workarounds** | Repeats the same bad advice | Explicitly warns engineers what **not** to try again |
| **Secret Safety** | Risks storing raw diffs/keys | Regex + Shannon entropy redaction runs **before** Groq, DB, Email, or Hindsight |
| **Staff Turnover** | Knowledge leaves with senior devs | Institutional memory stays in the project bank for new-hire onboarding |

### Two-Bank Memory Isolation (Server-Side Only)

| Bank Pattern | Purpose | Operations Used |
| :--- | :--- | :--- |
| **`project-<slug>`** | Dynamic incidents, verified fixes, `what_did_not_work`, and false-positive override lessons | `retain`, `recall`, `reflect` (Suggestion Box) |
| **`kb-<slug>`** | Static architecture blueprints, pool limits, and security runbooks | `retain`, `recall` (Triage + New-Hire Onboarding) |

---

## Safety Guardrails: Contain, Don't Mutate

| Agent CAN Do Autonomously (Reversible) | Human-Only Zone (Never Automated) |
| :--- | :--- |
| Block risky PR checks or pause CI/CD deploys | Edit, commit, or overwrite production source code |
| Flag/quarantine leaked tokens & rate-limit IPs | Bypass tests or deploy unreviewed hotfixes |
| Write immutable `audit_logs` + redacted Resend emails | **Override / Rollback** false positives (`POST /api/incidents/{id}/override`) |

---

## 10-Step Always-On Event Pipeline

```mermaid
sequenceDiagram
    participant Src as GitHub / Log Stream
    participant API as FastAPI (Sync)
    participant Red as Redactor + Allowlist
    participant Bg as Async Worker
    participant HS as Hindsight Cloud
    participant LLM as Groq (gpt-oss-120b)
    participant UI as Project Dashboard

    Src->>API: POST /webhooks/github or /logs
    API->>API: 1. Verify HMAC-SHA256 / Bearer (else 401)
    API->>API: 2. Resolve repo -> project-<slug> (else 404)
    API->>Red: 3. Mask secrets & skip allowlist
    API-->>Src: 4. Return 202 Accepted (<200ms)
    Bg->>Bg: 5. Deduplicate (10m window) & assign P0/P1/P2
    Bg->>HS: 6. Recall project-<slug> + kb-<slug>
    Bg->>LLM: 7. Triage redacted payload + memory context
    Bg->>UI: 8-9. Log reversible containment + persist incident
    Bg-->>UI: 10. Dispatch redacted Resend email (new P0/P1 only)
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Memory Engine** | Hindsight Cloud (`retain`, `recall`, `reflect`) with per-project `bankId` isolation |
| **LLM Inference** | Groq (`openai/gpt-oss-120b`) with retry + deterministic rule fallback |
| **Backend & Workers** | Python 3.10+, FastAPI, Uvicorn, SQLAlchemy 2.0 (Async SQLite/Postgres), Resend |
| **Frontend Dashboard** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons |

---

## Quickstart

### 1. Configure Environment
```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```
Fill in `HINDSIGHT_API_KEY`, `LLM_API_KEY`, `GITHUB_WEBHOOK_SECRET`, `LOG_STREAM_TOKEN`, and (optionally) `EMAIL_API_KEY` + `ALERT_TO_EMAILS` in `.env`. Keep `VITE_USE_MOCK_API=false` in `frontend/.env`.

### 2. Install Dependencies & Seed Projects
```bash
pip install -r backend/requirements.txt
npm --prefix frontend install
python scripts/seed_projects.py
```

### 3. Run Backend & Frontend
```bash
# Terminal 1 — FastAPI Backend
python -m uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000

# Terminal 2 — React Dashboard
npm --prefix frontend run dev
```
Open **http://localhost:5173/** and use the top **Project Selector** to switch between **Payments API**, **Auth Service**, and **Customer Portal**.

### 4. Simulate Live Webhooks (60-Second Demo)
```bash
python scripts/simulate_webhook.py --scenario secret-leak
python scripts/simulate_webhook.py --scenario repeat-leak
python scripts/simulate_webhook.py --scenario log-spike
```

### 5. Run Tests
```bash
pytest backend/tests -v
npm --prefix frontend run build
```
