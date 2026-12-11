"""Test setup: the API runs against a real Postgres (pgvector) database.

Point DATABASE_URL at a throwaway database before running pytest. Every table is
dropped and recreated at the start of the session.
"""

import os
import uuid

import pytest

os.environ.setdefault("JWT_SECRET_KEY", "test-only-secret")
os.environ.setdefault("OPENAI_API_KEY", "sk-test-not-a-real-key")

if "DATABASE_URL" not in os.environ:
    pytest.exit("Set DATABASE_URL to a throwaway Postgres database (pgvector) to run the tests.", returncode=2)

from fastapi.testclient import TestClient  # noqa: E402

from backend.api.main import app  # noqa: E402
from backend.db.session import drop_db, init_db  # noqa: E402


@pytest.fixture(scope="session")
def client():
    init_db()  # creates the vector extension
    drop_db()
    init_db()
    with TestClient(app) as c:
        yield c


@pytest.fixture
def user(client):
    """Register a fresh user and return (email, password, auth headers)."""
    email = f"golfer-{uuid.uuid4().hex[:8]}@example.com"
    password = "correct horse battery staple"
    r = client.post("/auth/register", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    return email, password, headers
