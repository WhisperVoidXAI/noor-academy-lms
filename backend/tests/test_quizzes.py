def _quiz_id(client, student, slug):
    return client.get(f"/api/courses/{slug}", headers=student).json()["quizzes"][0]["id"]


def test_quiz_hides_answers_from_students(client, student):
    quiz = client.get(
        f"/api/quizzes/{_quiz_id(client, student, 'modern-web-development-with-react')}", headers=student
    ).json()
    assert quiz["questions"] and all("answer" not in q for q in quiz["questions"])
    assert client.get(f"/api/quizzes/{quiz['id']}/answers", headers=student).status_code == 403


def test_attempt_is_graded(client, student, teacher):
    quiz_id = _quiz_id(client, student, "modern-web-development-with-react")
    key = client.get(f"/api/quizzes/{quiz_id}/answers", headers=teacher).json()
    answers = [{"question_id": q["id"], "answer": q["answer"]} for q in key]
    answers[0]["answer"] = "definitely wrong"
    result = client.post(
        f"/api/quizzes/{quiz_id}/attempts", headers=student, json={"answers": answers, "duration_sec": 120}
    ).json()
    assert result["total"] == len(key) and result["correct"] == len(key) - 1
    assert result["score"] == round(100 * (len(key) - 1) / len(key), 1)
    assert result["results"][0]["correct"] is False and result["results"][0]["correct_answer"] == key[0]["answer"]


def test_teacher_saves_generated_quiz(client, teacher):
    text = (
        "Photosynthesis is the process plants use to convert light energy into chemical energy. "
        "It takes place in the chloroplasts, which contain the green pigment chlorophyll. "
        "The process uses carbon dioxide and water and releases oxygen as a by-product. "
        "Glucose produced by photosynthesis stores energy that the plant uses to grow."
    )
    generated = client.post("/api/ai/quiz", headers=teacher, json={"text": text, "count": 4}).json()
    assert generated["engine"] == "local" and generated["questions"]
    course_id = client.get("/api/me/courses", headers=teacher).json()[0]["id"]
    body = {
        "course_id": course_id,
        "title": "Photosynthesis check",
        "questions": [
            {k: q[k] for k in ("type", "prompt", "choices", "answer", "explanation", "difficulty")}
            for q in generated["questions"]
        ],
    }
    saved = client.post("/api/quizzes", headers=teacher, json=body)
    assert saved.status_code == 201 and len(saved.json()["questions"]) == len(generated["questions"])


def test_quiz_with_answer_outside_choices_is_rejected(client, teacher):
    course_id = client.get("/api/me/courses", headers=teacher).json()[0]["id"]
    body = {
        "course_id": course_id,
        "title": "Broken quiz",
        "questions": [{"type": "mcq", "prompt": "Pick one option", "choices": ["a", "b"], "answer": "c"}],
    }
    assert client.post("/api/quizzes", headers=teacher, json=body).status_code == 422
