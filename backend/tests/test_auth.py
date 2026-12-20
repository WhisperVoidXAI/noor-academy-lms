from app.security import hash_password, verify_password


def test_password_hash_roundtrip():
    stored = hash_password("s3cret-pass")
    assert stored.startswith("pbkdf2_sha256$")
    assert "s3cret-pass" not in stored
    assert verify_password("s3cret-pass", stored)
    assert not verify_password("wrong", stored)
    assert not verify_password("x", "not-a-hash")


def test_register_login_and_me(client):
    body = {"name": "New Learner", "email": "New@Example.com", "password": "password123"}
    created = client.post("/api/auth/register", json=body)
    assert created.status_code == 201
    assert created.json()["user"]["email"] == "new@example.com"
    assert client.post("/api/auth/register", json=body).status_code == 409

    token = client.post("/api/auth/login", json={"email": "new@example.com", "password": "password123"}).json()
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token['access_token']}"})
    assert me.json()["role"] == "student"


def test_rejects_bad_credentials_and_tokens(client):
    assert client.post("/api/auth/login", json={"email": "student@noor.dev", "password": "nope"}).status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_short_password_is_rejected(client):
    response = client.post("/api/auth/register", json={"name": "Al", "email": "a@b.co", "password": "123"})
    assert response.status_code == 422
