def test_student_dashboard(client, student):
    data = client.get("/api/dashboard/student", headers=student).json()
    assert data["stats"]["enrolled"] >= 3
    assert data["stats"]["streak_days"] >= 1
    assert len(data["weekly_activity"]) == 7
    assert data["upcoming_quizzes"]
    assert all((c["progress"] or 0) < 100 for c in data["continue_learning"])


def test_teacher_analytics(client, teacher, student):
    data = client.get("/api/dashboard/teacher", headers=teacher).json()
    kpis = data["kpis"]
    assert kpis["courses"] >= 2 and kpis["students"] > 5 and 0 <= kpis["completion_rate"] <= 100
    assert len(data["enrollments_by_week"]) == 8
    assert sum(b["attempts"] for b in data["score_distribution"]) == kpis["quiz_attempts"]
    assert data["at_risk"] == sorted(data["at_risk"], key=lambda r: -r["risk"])
    assert client.get("/api/dashboard/teacher", headers=student).status_code == 403


def test_health_and_request_id(client):
    response = client.get("/api/health", headers={"x-request-id": "abc123"})
    assert response.json()["status"] == "ok" and response.headers["x-request-id"] == "abc123"
