"""Query helpers shared by the routers."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Attempt, Course, Enrollment, Lesson, LessonProgress, Quiz, User
from .schemas import CourseCard, CourseDetail, LessonBrief, QuizBrief, TeacherOut


def student_counts(db: Session, course_ids: list[int]) -> dict[int, int]:
    rows = db.execute(
        select(Enrollment.course_id, func.count())
        .where(Enrollment.course_id.in_(course_ids))
        .group_by(Enrollment.course_id)
    )
    return dict(rows.all())


def completed_lesson_ids(db: Session, user_id: int, course_id: int | None = None) -> set[int]:
    query = select(LessonProgress.lesson_id).where(LessonProgress.user_id == user_id)
    if course_id is not None:
        query = query.join(Lesson, Lesson.id == LessonProgress.lesson_id).where(Lesson.course_id == course_id)
    return set(db.scalars(query))


def course_progress(db: Session, user_id: int, course: Course) -> float:
    if not course.lessons:
        return 0.0
    done = completed_lesson_ids(db, user_id, course.id)
    return round(100 * len(done) / len(course.lessons), 1)


def to_card(course: Course, students: int, progress: float | None = None) -> CourseCard:
    return CourseCard(
        id=course.id,
        slug=course.slug,
        title=course.title,
        subtitle=course.subtitle,
        category=course.category,
        level=course.level,
        language=course.language,
        cover=course.cover,
        tags=course.tags,
        rating=course.rating,
        teacher=TeacherOut.model_validate(course.teacher),
        lesson_count=len(course.lessons),
        duration_min=course.duration_min,
        students=students,
        progress=progress,
    )


def to_detail(db: Session, course: Course, user: User | None) -> CourseDetail:
    students = student_counts(db, [course.id]).get(course.id, 0)
    enrolled = bool(
        user
        and db.scalar(select(Enrollment.id).where(Enrollment.user_id == user.id, Enrollment.course_id == course.id))
    )
    done = completed_lesson_ids(db, user.id, course.id) if user else set()
    quizzes = []
    for quiz in course.quizzes:
        best = (
            db.scalar(select(func.max(Attempt.score)).where(Attempt.quiz_id == quiz.id, Attempt.user_id == user.id))
            if user
            else None
        )
        quizzes.append(
            QuizBrief(
                id=quiz.id,
                title=quiz.title,
                questions=len(quiz.questions),
                time_limit_min=quiz.time_limit_min,
                best_score=best,
            )
        )
    card = to_card(course, students, course_progress(db, user.id, course) if enrolled and user else None)
    return CourseDetail(
        **card.model_dump(),
        description=course.description,
        enrolled=enrolled,
        quizzes=quizzes,
        lessons=[
            LessonBrief(
                id=lesson.id,
                position=lesson.position,
                title=lesson.title,
                summary=lesson.summary,
                duration_min=lesson.duration_min,
                completed=lesson.id in done,
            )
            for lesson in course.lessons
        ],
    )


def quiz_ids_for_courses(db: Session, course_ids: list[int]) -> list[Quiz]:
    return list(db.scalars(select(Quiz).where(Quiz.course_id.in_(course_ids)).order_by(Quiz.id)))
