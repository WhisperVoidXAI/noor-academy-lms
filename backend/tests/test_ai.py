from app.ai.provider import extract_json
from app.ai.quality import assess
from app.ai.quiz_generator import generate_quiz, grade_answer
from app.ai.retrieval import BM25Index
from app.ai.text import is_arabic, normalize, stem, tokenize
from app.ai.tutor import ask_tutor, summarize
from app.seed_content import COURSES

ML_TEXT = "\n".join(c for _, _, c in COURSES[0]["lessons"])
AR_TEXT = "\n".join(c for _, _, c in COURSES[2]["lessons"])


def test_arabic_normalisation_and_stemming():
    assert normalize("أحمد إلى آمال مدرسة") == "احمد الي امال مدرسه"
    assert stem("والوسيط") == stem("الوسيط") == "وسيط"
    assert tokenize("ما هو الوسيط؟") == ["وسيط"]
    assert is_arabic("مرحبا بالعالم") and not is_arabic("hello world")


def test_generated_questions_are_valid_and_well_formed():
    result = generate_quiz(ML_TEXT, count=6)
    assert result.engine == "local" and result.language == "en" and len(result.questions) == 6
    for q in result.questions:
        if q.type == "mcq":
            assert q.answer in q.choices and len(set(q.choices)) == 4
            assert "_____" in q.prompt
        if q.type == "true_false":
            assert q.answer in {"True", "False"}
        assert q.quality_score >= 70


def test_arabic_quiz_uses_arabic_labels():
    result = generate_quiz(AR_TEXT, count=4, types=["true_false", "mcq"])
    assert result.language == "ar"
    assert all(q.prompt.startswith(("صح أم خطأ", "اختر")) for q in result.questions)


def test_quality_flags_broken_questions():
    good = assess(
        {
            "type": "mcq",
            "prompt": "Which metric balances precision and recall?",
            "choices": ["F1 score", "Accuracy", "Recall", "Loss"],
            "answer": "F1 score",
        }
    )
    bad = assess({"type": "mcq", "prompt": "Pick", "choices": ["A", "A"], "answer": "C"})
    assert good.score == 100 and good.verdict == "excellent"
    assert bad.score < 40 and "Duplicate options" in bad.issues and bad.verdict == "needs_review"


def test_grading_is_tolerant_for_short_answers():
    assert grade_answer("short", "harmonic mean", "the harmonic mean")
    assert not grade_answer("short", "harmonic mean", "average")
    assert grade_answer("true_false", "خطأ", "خطا")
    assert not grade_answer("mcq", "F1", None)


def test_bm25_ranks_the_relevant_passage_first():
    index = BM25Index.from_documents([(c, t) for t, _, c in COURSES[0]["lessons"]])
    assert index.search("what is overfitting", top_k=1)[0].source == "Training, validation and test sets"


def test_tutor_answers_from_lesson_in_both_languages():
    en = ask_tutor("What does recall measure?", [(c, t) for t, _, c in COURSES[0]["lessons"]])
    assert "recall" in en.answer.lower() and en.sources[0].lesson == "Evaluating classifiers"
    ar = ask_tutor("ما هو الوسيط؟", [(c, t) for t, _, c in COURSES[2]["lessons"]])
    assert "الوسيط" in ar.answer and ar.engine == "local"
    unknown = ask_tutor("quantum chromodynamics", [(c, t) for t, _, c in COURSES[0]["lessons"]])
    assert unknown.sources == []


def test_summary_keeps_reading_order():
    points = summarize(COURSES[0]["lessons"][3][2], max_points=3)
    assert len(points) == 3
    text = COURSES[0]["lessons"][3][2]
    assert [text.index(p) for p in points] == sorted(text.index(p) for p in points)


def test_extract_json_handles_fenced_replies():
    assert extract_json('Sure!\n```json\n{"questions": []}\n```') == {"questions": []}


def test_ai_endpoints(client, student, teacher):
    assert client.get("/api/ai/status").json()["engine"] == "local"
    assert client.post("/api/ai/quiz", headers=student, json={"text": ML_TEXT}).status_code == 403
    reply = client.post(
        "/api/ai/tutor", headers=student, json={"question": "What is a confusion matrix?", "course_id": 1}
    ).json()
    assert reply["sources"] and reply["follow_ups"]
