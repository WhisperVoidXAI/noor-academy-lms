"""Populate an empty database with a realistic demo academy (deterministic, so screenshots are stable)."""

import random
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from .ai.quiz_generator import generate_quiz, grade_answer
from .models import (
    Attempt,
    Course,
    Enrollment,
    Lesson,
    LessonProgress,
    Level,
    Question,
    QuestionType,
    Quiz,
    Role,
    User,
    utcnow,
)
from .routers.courses import _slugify
from .security import hash_password
from .seed_content import COURSES, STUDENT_NAMES, TEACHERS

DEMO_PASSWORD = "noor12345"  # documented demo credential for local use only


def seed(db: Session, *, rng_seed: int = 42) -> bool:
    if db.scalar(select(User.id).limit(1)):
        return False
    rng = random.Random(rng_seed)
    now = utcnow()
    pw = hash_password(DEMO_PASSWORD)

    admin = User(name="Academy Admin", email="admin@noor.dev", password_hash=pw, role=Role.admin)
    teachers = [User(name=n, email=e, headline=h, password_hash=pw, role=Role.teacher) for n, e, h in TEACHERS]
    demo = User(
        name="Ibrahim Student",
        email="student@noor.dev",
        password_hash=pw,
        role=Role.student,
        headline="Aspiring ML engineer",
    )
    students = [demo] + [
        User(name=n, email=f"{n.split()[0].lower()}.{i}@students.noor.dev", password_hash=pw, role=Role.student)
        for i, n in enumerate(STUDENT_NAMES)
    ]
    db.add_all([admin, *teachers, *students])
    db.flush()

    courses: list[Course] = []
    for i, spec in enumerate(COURSES):
        course = Course(
            slug=_slugify(spec["title"]) if spec.get("language", "en") == "en" else f"data-science-ar-{i}",
            title=spec["title"],
            subtitle=spec["subtitle"],
            description=spec["description"],
            category=spec["category"],
            level=Level(spec["level"]),
            language=spec.get("language", "en"),
            cover=spec["cover"],
            tags=spec["tags"],
            rating=spec["rating"],
            teacher_id=teachers[i % 3].id,
            created_at=now - timedelta(days=90 - i * 9),
        )
        course.lessons = [
            Lesson(position=p + 1, title=t, duration_min=m, content=c, summary=c.split(". ")[0] + ".")
            for p, (t, m, c) in enumerate(spec["lessons"])
        ]
        full_text = "\n".join(lesson.content for lesson in course.lessons)
        generated = generate_quiz(full_text, count=6, seed=i)
        quiz = Quiz(title=spec["quiz"], time_limit_min=8, created_by=course.teacher_id, created_at=course.created_at)
        quiz.questions = [
            Question(
                position=k + 1,
                type=QuestionType(q.type),
                prompt=q.prompt,
                choices=q.choices,
                answer=q.answer,
                explanation=q.explanation,
                difficulty=q.difficulty,
                quality_score=q.quality_score,
            )
            for k, q in enumerate(generated.questions)
        ]
        course.quizzes = [quiz]
        db.add(course)
        courses.append(course)
    db.flush()

    # learner behaviour: engaged, average and struggling students
    for s_index, student in enumerate(students):
        profile = (
            "engaged" if s_index == 0 or rng.random() < 0.35 else "average" if rng.random() < 0.6 else "struggling"
        )
        picks = courses[:3] if s_index == 0 else rng.sample(courses, rng.randint(1, 4))
        for course in picks:
            enrolled_at = now - timedelta(days=rng.randint(3, 55), hours=rng.randint(0, 23))
            enrollment = Enrollment(user_id=student.id, course_id=course.id, enrolled_at=enrolled_at)
            db.add(enrollment)
            share = {
                "engaged": rng.uniform(0.7, 1.0),
                "average": rng.uniform(0.25, 0.8),
                "struggling": rng.uniform(0.0, 0.3),
            }[profile]
            if s_index == 0:
                share = {0: 0.75, 1: 0.5, 2: 0.25}[courses.index(course)]
            n_done = round(share * len(course.lessons))
            elapsed = max((now - enrolled_at).days, 1)
            last = enrolled_at
            for lesson in course.lessons[:n_done]:
                last = min(
                    last + timedelta(days=rng.uniform(0.3, elapsed / max(n_done, 1)), hours=rng.randint(1, 5)),
                    now - timedelta(hours=1),
                )
                if s_index == 0:  # the demo student has a visible streak this week
                    last = now - timedelta(days=lesson.position - 1, hours=2)
                db.add(LessonProgress(user_id=student.id, lesson_id=lesson.id, completed_at=last))
            if n_done == len(course.lessons):
                enrollment.completed_at = last
            quiz = course.quizzes[0]
            if n_done >= 2 and not (s_index == 0 and courses.index(course) > 0):
                skill = {"engaged": 0.85, "average": 0.65, "struggling": 0.35}[profile]
                answers = []
                for q in quiz.questions:
                    given = (
                        q.answer
                        if rng.random() < skill
                        else (next((c for c in q.choices if c != q.answer), "") if q.choices else "unsure")
                    )
                    answers.append(
                        {"question_id": q.id, "answer": given, "correct": grade_answer(q.type.value, q.answer, given)}
                    )
                score = round(100 * sum(a["correct"] for a in answers) / len(answers), 1)
                db.add(
                    Attempt(
                        quiz_id=quiz.id,
                        user_id=student.id,
                        score=score,
                        answers=answers,
                        duration_sec=rng.randint(180, 460),
                        submitted_at=last + timedelta(minutes=30),
                    )
                )
    db.commit()
    return True
