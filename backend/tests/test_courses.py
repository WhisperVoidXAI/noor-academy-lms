def test_catalogue_filters_and_sorting(client):
    courses = client.get("/api/courses").json()
    assert len(courses) == 6
    assert courses == sorted(courses, key=lambda c: -c["students"])
    assert all(c["category"] == "Design" for c in client.get("/api/courses", params={"category": "Design"}).json())
    assert [c["language"] for c in client.get("/api/courses", params={"language": "ar"}).json()] == ["ar"]
    assert client.get("/api/courses", params={"q": "react"}).json()[0]["title"].startswith("Modern Web")
    names = {c["name"] for c in client.get("/api/categories").json()}
    assert {"Data & AI", "Design"} <= names


def test_course_detail_shows_progress_for_enrolled_student(client, student):
    detail = client.get("/api/courses/machine-learning-foundations", headers=student).json()
    assert detail["enrolled"] is True
    assert detail["progress"] == 75.0
    assert [lesson["completed"] for lesson in detail["lessons"]] == [True, True, True, False]


def test_lessons_require_enrolment(client, student):
    cloud = client.get("/api/courses/cloud-computing-essentials", headers=student).json()
    lesson_id = cloud["lessons"][0]["id"]
    assert client.get(f"/api/lessons/{lesson_id}", headers=student).status_code == 403
    enrolled = client.post("/api/courses/cloud-computing-essentials/enroll", headers=student).json()
    assert enrolled["enrolled"] and enrolled["progress"] == 0
    lesson = client.get(f"/api/lessons/{lesson_id}", headers=student).json()
    assert lesson["key_points"] and lesson["next_id"] is not None and lesson["prev_id"] is None


def test_complete_lessons_finishes_course(client, student):
    detail = client.get("/api/courses/machine-learning-foundations", headers=student).json()
    last = detail["lessons"][-1]["id"]
    assert client.post(f"/api/lessons/{last}/complete", headers=student).json()["completed"]
    assert client.get("/api/courses/machine-learning-foundations", headers=student).json()["progress"] == 100


def test_notes_are_saved_per_lesson(client, student):
    lesson_id = client.get("/api/courses/machine-learning-foundations", headers=student).json()["lessons"][0]["id"]
    saved = client.put(f"/api/lessons/{lesson_id}/note", headers=student, json={"body": "Remember: labels!"})
    assert saved.json()["note"] == "Remember: labels!"


def test_only_teachers_create_courses(client, student, teacher):
    body = {"title": "Deep Learning with PyTorch", "category": "Data & AI", "level": "advanced"}
    assert client.post("/api/courses", json=body, headers=student).status_code == 403
    created = client.post("/api/courses", json=body, headers=teacher)
    assert created.status_code == 201 and created.json()["slug"] == "deep-learning-with-pytorch"
    lesson = {"title": "Tensors", "content": "Tensors are multi-dimensional arrays used by PyTorch for all data."}
    updated = client.post("/api/courses/deep-learning-with-pytorch/lessons", json=lesson, headers=teacher).json()
    assert updated["lesson_count"] == 1
