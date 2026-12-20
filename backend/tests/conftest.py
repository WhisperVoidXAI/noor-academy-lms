import os
import tempfile
from pathlib import Path

import pytest

_DB = Path(tempfile.mkdtemp()) / "test.db"
os.environ["NOOR_DATABASE_URL"] = f"sqlite:///{_DB.as_posix()}"
os.environ["NOOR_AI_PROVIDER"] = "mock"
os.environ.pop("OPENAI_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


def _login(client, email: str) -> dict:
    response = client.post("/api/auth/login", json={"email": email, "password": "noor12345"})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture(scope="session")
def student(client):
    return _login(client, "student@noor.dev")


@pytest.fixture(scope="session")
def teacher(client):
    return _login(client, "teacher@noor.dev")
