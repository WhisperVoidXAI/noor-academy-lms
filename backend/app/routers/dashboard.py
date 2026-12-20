"""Dashboards: the student home page and the teacher analytics page."""

from collections import Counter, defaultdict
from datetime import date, timedelta

from fastapi import APIRouter
from sqlalchemy import func, select

from ..deps import DB, CurrentUser, Teacher
from ..models import Attempt, Course, Enrollment, Lesson, LessonProgress, Quiz, Role, User, utcnow
from ..services import course_progress, quiz_ids_for_courses, student_counts, to_card

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


def _streak(days: set[date], today: date) -> int:
    streak, day = 0, today if today in days else today - timedelta(days=1)
    while day in days:
        streak, day = streak + 1, day - timedelta(days=1)
    return streak


@router.get("/student")
def student_dashboard(db: DB, user: CurrentUser) -> dict:
    today = utcnow().date()
    courses = [e.course for e in user.enrollments]
    counts = student_counts(db, [c.id for c in courses])
    cards = [to_card(c, counts.get(c.id, 0), course_progress(db, user.id, c)) for c in courses]
    in_progress = sorted((c for c in cards if (c.progress or 0) < 100), key=lambda c: -(c.progress or 0))

    activity_rows = db.execute(
        select(LessonProgress.completed_at, Lesson.duration_min)
        .join(Lesson, Lesson.id == LessonProgress.lesson_id)
        .where(LessonProgress.user_id == user.id)
    ).all()
    attempts = list(db.scalars(select(Attempt).where(Attempt.user_id == user.id)))
    active_days = {r.completed_at.date() for r in activity_rows} | {a.submitted_at.date() for a in attempts}
    minutes = defaultdict(int)
    for row in activity_rows:
        minutes[row.completed_at.date()] += row.duration_min
    week = [today - timedelta(days=i) for i in range(6, -1, -1)]

    attempted = {a.quiz_id for a in attempts}
    upcoming = [
        {
            "id": q.id,
            "title": q.title,
            "course": q.course.title,
            "questions": len(q.questions),
            "time_limit_min": q.time_limit_min,
        }
        for q in quiz_ids_for_courses(db, [c.id for c in courses])
        if q.id not in attempted
    ][:4]
    recent = sorted(attempts, key=lambda a: a.submitted_at, reverse=True)[:5]

    return {
        "user": {"name": user.name, "headline": user.headline},
        "stats": {
            "enrolled": len(courses),
            "completed": sum(1 for c in cards if c.progress == 100),
            "lessons_completed": len(activity_rows),
            "hours_learned": round(sum(r.duration_min for r in activity_rows) / 60, 1),
            "average_score": round(sum(a.score for a in attempts) / len(attempts), 1) if attempts else None,
            "streak_days": _streak(active_days, today),
        },
        "continue_learning": [c.model_dump() for c in in_progress[:4]],
        "weekly_activity": [{"date": d.isoformat(), "minutes": minutes.get(d, 0)} for d in week],
        "upcoming_quizzes": upcoming,
        "recent_results": [
            {"quiz": a.quiz.title, "score": a.score, "date": a.submitted_at.isoformat()} for a in recent
        ],
    }


@router.get("/teacher")
def teacher_dashboard(db: DB, user: Teacher) -> dict:
    now = utcnow()
    course_query = select(Course) if user.role == Role.admin else select(Course).where(Course.teacher_id == user.id)
    courses = list(db.scalars(course_query))
    course_ids = [c.id for c in courses]
    enrollments = list(db.scalars(select(Enrollment).where(Enrollment.course_id.in_(course_ids))))
    quizzes = list(db.scalars(select(Quiz).where(Quiz.course_id.in_(course_ids))))
    attempts = list(db.scalars(select(Attempt).where(Attempt.quiz_id.in_([q.id for q in quizzes]))))
    lessons_total = {c.id: len(c.lessons) for c in courses}
    done_rows = db.execute(
        select(LessonProgress.user_id, Lesson.course_id, func.count(), func.max(LessonProgress.completed_at))
        .join(Lesson, Lesson.id == LessonProgress.lesson_id)
        .where(Lesson.course_id.in_(course_ids))
        .group_by(LessonProgress.user_id, Lesson.course_id)
    ).all()
    done = {(u, c): (n, last) for u, c, n, last in done_rows}

    # enrolments per week, last 8 weeks
    week_start = (now - timedelta(days=now.weekday())).date()
    weeks = [week_start - timedelta(weeks=i) for i in range(7, -1, -1)]
    per_week = Counter((e.enrolled_at.date() - timedelta(days=e.enrolled_at.weekday())) for e in enrollments)
    completions = Counter(
        (e.completed_at.date() - timedelta(days=e.completed_at.weekday())) for e in enrollments if e.completed_at
    )

    # per-course performance
    scores_by_course: dict[int, list[float]] = defaultdict(list)
    quiz_course = {q.id: q.course_id for q in quizzes}
    for a in attempts:
        scores_by_course[quiz_course[a.quiz_id]].append(a.score)
    by_course = []
    for c in courses:
        rows = [e for e in enrollments if e.course_id == c.id]
        completed = sum(1 for e in rows if e.completed_at)
        scores = scores_by_course.get(c.id, [])
        by_course.append(
            {
                "id": c.id,
                "slug": c.slug,
                "title": c.title,
                "students": len(rows),
                "completion_rate": round(100 * completed / len(rows), 1) if rows else 0.0,
                "average_score": round(sum(scores) / len(scores), 1) if scores else None,
                "rating": c.rating,
            }
        )

    # at-risk students: low progress and inactive, or low quiz scores
    user_scores: dict[int, list[float]] = defaultdict(list)
    for a in attempts:
        user_scores[a.user_id].append(a.score)
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_({e.user_id for e in enrollments})))}
    at_risk = []
    for e in enrollments:
        if e.completed_at:
            continue
        n, last = done.get((e.user_id, e.course_id), (0, None))
        progress = 100 * n / max(lessons_total[e.course_id], 1)
        last_seen = last or e.enrolled_at
        idle_days = (now - last_seen).days
        avg = sum(user_scores[e.user_id]) / len(user_scores[e.user_id]) if user_scores[e.user_id] else None
        reasons = []
        if idle_days >= 10 and progress < 60:
            reasons.append(f"Inactive for {idle_days} days")
        if avg is not None and avg < 55:
            reasons.append(f"Average quiz score {avg:.0f}%")
        if reasons:
            risk = min(100, idle_days * 2 + (60 - (avg or 60)) + (100 - progress) / 2)
            course = next(c for c in courses if c.id == e.course_id)
            at_risk.append(
                {
                    "student": users[e.user_id].name,
                    "email": users[e.user_id].email,
                    "course": course.title,
                    "progress": round(progress, 1),
                    "average_score": round(avg, 1) if avg else None,
                    "last_active_days": idle_days,
                    "risk": round(risk),
                    "reasons": reasons,
                }
            )
    at_risk.sort(key=lambda r: r["risk"], reverse=True)

    buckets = Counter(min(int(a.score // 20), 4) for a in attempts)
    completed_total = sum(1 for e in enrollments if e.completed_at)
    active_30 = {u for (u, _), (_, last) in done.items() if last and (now - last).days <= 30}
    return {
        "kpis": {
            "courses": len(courses),
            "students": len({e.user_id for e in enrollments}),
            "active_students_30d": len(active_30),
            "enrollments": len(enrollments),
            "completion_rate": round(100 * completed_total / len(enrollments), 1) if enrollments else 0.0,
            "average_score": round(sum(a.score for a in attempts) / len(attempts), 1) if attempts else None,
            "quiz_attempts": len(attempts),
        },
        "enrollments_by_week": [
            {"week": w.isoformat(), "enrollments": per_week.get(w, 0), "completions": completions.get(w, 0)}
            for w in weeks
        ],
        "score_distribution": [{"range": f"{i * 20}-{i * 20 + 20}%", "attempts": buckets.get(i, 0)} for i in range(5)],
        "courses": sorted(by_course, key=lambda c: -c["students"]),
        "at_risk": at_risk[:10],
    }
