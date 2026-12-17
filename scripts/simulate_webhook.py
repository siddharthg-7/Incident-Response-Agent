import argparse
import hashlib
import hmac
import json
import os
import time
import urllib.request
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

BASE_URL = os.getenv("VITE_API_URL", "http://127.0.0.1:8000").rstrip("/")
GITHUB_SECRET = os.getenv("GITHUB_WEBHOOK_SECRET", "")
LOG_TOKEN = os.getenv("LOG_STREAM_TOKEN", "")


def post_github(payload: dict):
    body = json.dumps(payload).encode("utf-8")
    sig = "sha256=" + hmac.new(GITHUB_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()
    req = urllib.request.Request(
        f"{BASE_URL}/webhooks/github",
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-Hub-Signature-256": sig,
            "X-GitHub-Event": "pull_request",
        },
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=10) as resp:
        ms = (time.perf_counter() - t0) * 1000
        print(f"POST /webhooks/github -> {resp.status} ({ms:.1f}ms): {resp.read().decode()}")


def post_logs(payload: dict):
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}/webhooks/logs",
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {LOG_TOKEN}",
        },
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=10) as resp:
        ms = (time.perf_counter() - t0) * 1000
        print(f"POST /webhooks/logs -> {resp.status} ({ms:.1f}ms): {resp.read().decode()}")


def main():
    parser = argparse.ArgumentParser(description="Simulate signed webhooks for Sentinel Memory 60-second demo.")
    parser.add_argument("--scenario", choices=["secret-leak", "repeat-leak", "log-spike"], required=True)
    args = parser.parse_args()

    if args.scenario == "secret-leak":
        post_github({
            "repository": {"full_name": "acme/payments-api"},
            "sender": {"login": "dev-rahul"},
            "pull_request": {"number": 42, "body": "Add checkout retry worker"},
            "file_path": "checkout_worker.py",
            "diff": "+ STRIPE_API_KEY = '" + "sk_" + "live_51NxDemoSecretKey998877665544'",
        })
    elif args.scenario == "repeat-leak":
        post_github({
            "repository": {"full_name": "acme/payments-api"},
            "sender": {"login": "dev-ananya"},
            "pull_request": {"number": 58, "body": "Hotfix billing retry"},
            "file_path": "billing_worker.py",
            "diff": "+ STRIPE_KEY = '" + "sk_" + "live_51NxRepeatSecretKey1122334455'",
        })
    elif args.scenario == "log-spike":
        post_logs({
            "project_id": "proj-payments",
            "service": "checkout-api",
            "error_code": "504",
            "error_type": "db_timeout",
            "log_message": "ERROR 504: PostgreSQL connection pool exhausted in db_config.py",
        })


if __name__ == "__main__":
    main()
