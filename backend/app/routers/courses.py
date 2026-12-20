import re
import unicodedata
from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select

from ..ai.tutor import summarize
from ..deps import DB, CurrentUser, Teacher
from ..models import Course, Enrollment, Lesson, LessonProgress, Level, Note, Role, utcnow
from ..schemas import CourseCard, CourseDetail, CourseIn, LessonIn, LessonOut, NoteIn
from ..services import course_progress, student_counts, to_card, to_detail

router = APIRouter(prefix="/api", tags=["courses"])


def _slugify(text: str) -> str:
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-") or "course"


@router.get("/categories")
def categories(db: DB) -> list[dict]:
    rows = db.execute(select(Course.category, func.count()).where(Course.published).group_by(Course.category))
    return [{"name": name, "courses": n} for name, n in sorted(rows.all())]


@router.get("/courses", response_model=list[CourseCard])
def list_courses(
    db: DB,
    q: str | None = Query(default=None, max_length=100),
    category: str | None = None,
    level: Level | None = None,
    language: Literal["en", "ar"] | None = None,
    sort: Literal["popular", "rating", "newest", "title"] = "popular",
) -> list[CourseCard]:
    query = select(Course).where(Course.published)
    if q:
        like = f"%{q.strip()}%"
        query = query.where(or_(Course.title.ilike(like), Course.subtitle.ilike(like), Course.category.ilike(like)))
    if category:
        query = query.where(Course.category == category)
    if level:
        query = query.where(Course.level == level)
    if language:
        query = query.where(Course.language == language)
    courses = list(db.scalars(query))
    counts = student_counts(db, [c.id for c in courses])
    keys = {
        "popular": lambda c: -counts.get(c.id, 0),
        "rating": lambda c: -c.rating,
        "newest": lambda c: -c.created_at.timestamp(),
        "title": lambda c: c.title.lower(),
    }
    courses.sort(key=keys[sort])
    return [to_card(c, counts.get(c.id, 0)) for c in courses]


def _get_course(db, slug_or_id: str) -> Course:
    cond = Course.id == int(slug_or_id) if slug_or_id.isdigit() else Course.slug == slug_or_id
    course = db.scalar(select(Course).where(cond))
    if course is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Course not found")
    return course


@router.get("/courses/{slug}", response_model=CourseDetail)
def course_detail(slug: str, db: DB, user: CurrentUser) -> CourseDetail:
    return to_detail(db, _get_course(db, slug), user)


@router.post("/courses", response_model=CourseDetail, status_code=status.HTTP_201_CREATED)
def create_course(body: CourseIn, db: DB, user: Teacher) -> CourseDetail:
    slug, base, n = _slugify(body.title), _slugify(body.title), 2
    while db.scalar(select(Course.id).where(Course.slug == slug)):
        slug, n = f"{base}-{n}", n + 1
    course = Course(**body.model_dump(), slug=slug, teacher_id=user.id)
    db.add(course)
    db.commit()
    return to_detail(db, course, user)


def _owned(course: Course, user) -> None:
    if user.role != Role.admin and course.teacher_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the course teacher can change this course")


@router.post("/courses/{slug}/lessons", response_model=CourseDetail, status_code=status.HTTP_201_CREATED)
def add_lesson(slug: str, body: LessonIn, db: DB, user: Teacher) -> CourseDetail:
    course = _get_course(db, slug)
    _owned(course, user)
    db.add(Lesson(course_id=course.id, position=len(course.lessons) + 1, **body.model_dump()))
    db.commit()
    db.refresh(course)
    return to_detail(db, course, user)


@router.post("/courses/{slug}/enroll", response_model=CourseDetail)
def enroll(slug: str, db: DB, user: CurrentUser) -> CourseDetail:
    course = _get_course(db, slug)
    if not db.scalar(select(Enrollment.id).where(Enrollment.user_id == user.id, Enrollment.course_id == course.id)):
        db.add(Enrollment(user_id=user.id, course_id=course.id))
        db.commit()
    return to_detail(db, course, user)


@router.get("/me/courses", response_model=list[CourseCard])
def my_courses(db: DB, user: CurrentUser) -> list[CourseCard]:
    if user.role == Role.student:
        courses = [e.course for e in user.enrollments]
    else:
        courses = list(db.scalars(select(Course).where(Course.teacher_id == user.id)))
    counts = student_counts(db, [c.id for c in courses])
    cards = [
        to_card(c, counts.get(c.id, 0), course_progress(db, user.id, c) if user.role == Role.student else None)
        for c in courses
    ]
    return sorted(cards, key=lambda c: (c.progress == 100, -(c.progress or 0)))


def _lesson_out(db, lesson: Lesson, user) -> LessonOut:
    course = lesson.course
    ids = [item.id for item in course.lessons]
    i = ids.index(lesson.id)
    note = db.scalar(select(Note.body).where(Note.user_id == user.id, Note.lesson_id == lesson.id)) or ""
    done = db.scalar(
        select(LessonProgress.id).where(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id)
    )
    return LessonOut(
        id=lesson.id,
        course_id=course.id,
        course_slug=course.slug,
        course_title=course.title,
        position=lesson.position,
        title=lesson.title,
        summary=lesson.summary,
        content=lesson.content,
        duration_min=lesson.duration_min,
        video_url=lesson.video_url,
        completed=bool(done),
        note=note,
        key_points=summarize(lesson.content),
        prev_id=ids[i - 1] if i > 0 else None,
        next_id=ids[i + 1] if i + 1 < len(ids) else None,
    )


def _get_lesson(db, lesson_id: int, user) -> Lesson:
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Lesson not found")
    if user.role == Role.student and not db.scalar(
        select(Enrollment.id).where(Enrollment.user_id == user.id, Enrollment.course_id == lesson.course_id)
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Enroll in the course to open its lessons")
    return lesson


@router.get("/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(lesson_id: int, db: DB, user: CurrentUser) -> LessonOut:
    return _lesson_out(db, _get_lesson(db, lesson_id, user), user)


@router.post("/lessons/{lesson_id}/complete", response_model=LessonOut)
def complete_lesson(lesson_id: int, db: DB, user: CurrentUser) -> LessonOut:
    lesson = _get_lesson(db, lesson_id, user)
    if not db.scalar(
        select(LessonProgress.id).where(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id)
    ):
        db.add(LessonProgress(user_id=user.id, lesson_id=lesson.id))
        db.flush()
        if course_progress(db, user.id, lesson.course) == 100:
            enrollment = db.scalar(
                select(Enrollment).where(Enrollment.user_id == user.id, Enrollment.course_id == lesson.course_id)
            )
            if enrollment and enrollment.completed_at is None:
                enrollment.completed_at = utcnow()
        db.commit()
    return _lesson_out(db, lesson, user)


@router.put("/lessons/{lesson_id}/note", response_model=LessonOut)
def save_note(lesson_id: int, body: NoteIn, db: DB, user: CurrentUser) -> LessonOut:
    lesson = _get_lesson(db, lesson_id, user)
    note = db.scalar(select(Note).where(Note.user_id == user.id, Note.lesson_id == lesson.id))
    if note is None:
        db.add(Note(user_id=user.id, lesson_id=lesson.id, body=body.body))
    else:
        note.body = body.body
    db.commit()
    return _lesson_out(db, lesson, user)
