from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from .models import Level, Role


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ── Auth ──────────────────────────────────────────────────────────────
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["student", "teacher"] = "student"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: int
    name: str
    email: str
    role: Role
    headline: str | None = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ── Courses & lessons ─────────────────────────────────────────────────
class TeacherOut(ORM):
    id: int
    name: str
    headline: str | None = None


class CourseCard(ORM):
    id: int
    slug: str
    title: str
    subtitle: str
    category: str
    level: Level
    language: str
    cover: str
    tags: list[str]
    rating: float
    teacher: TeacherOut
    lesson_count: int
    duration_min: int
    students: int
    progress: float | None = None  # only for the signed-in student's enrolled courses


class LessonBrief(ORM):
    id: int
    position: int
    title: str
    summary: str
    duration_min: int
    completed: bool = False


class QuizBrief(BaseModel):
    id: int
    title: str
    questions: int
    time_limit_min: int
    best_score: float | None = None


class CourseDetail(CourseCard):
    description: str
    lessons: list[LessonBrief]
    quizzes: list[QuizBrief]
    enrolled: bool = False


class CourseIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    subtitle: str = ""
    description: str = ""
    category: str
    level: Level = Level.beginner
    language: Literal["en", "ar"] = "en"
    cover: str = "indigo"
    tags: list[str] = []


class LessonIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    summary: str = ""
    content: str = Field(min_length=20)
    duration_min: int = Field(default=10, ge=1, le=600)
    video_url: str | None = None


class LessonOut(ORM):
    id: int
    course_id: int
    course_slug: str
    course_title: str
    position: int
    title: str
    summary: str
    content: str
    duration_min: int
    video_url: str | None
    completed: bool
    note: str
    key_points: list[str]
    prev_id: int | None
    next_id: int | None


class NoteIn(BaseModel):
    body: str = Field(max_length=20000)


# ── Quizzes ───────────────────────────────────────────────────────────
class QuestionPublic(BaseModel):
    id: int
    type: str
    prompt: str
    choices: list[str]


class QuestionFull(QuestionPublic):
    answer: str
    explanation: str
    difficulty: str
    quality_score: float


class QuizOut(BaseModel):
    id: int
    title: str
    course_id: int
    course_title: str
    time_limit_min: int
    pass_score: float
    questions: list[QuestionPublic]


class QuestionIn(BaseModel):
    type: Literal["mcq", "true_false", "short"]
    prompt: str = Field(min_length=3)
    choices: list[str] = []
    answer: str = Field(min_length=1)
    explanation: str = ""
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    quality_score: float = 0.0


class QuizIn(BaseModel):
    course_id: int
    lesson_id: int | None = None
    title: str = Field(min_length=3, max_length=200)
    time_limit_min: int = Field(default=10, ge=1, le=180)
    pass_score: float = Field(default=60, ge=0, le=100)
    questions: list[QuestionIn] = Field(min_length=1, max_length=50)


class AnswerIn(BaseModel):
    question_id: int
    answer: str | None = None


class AttemptIn(BaseModel):
    answers: list[AnswerIn]
    duration_sec: int = Field(default=0, ge=0)


class AnswerResult(BaseModel):
    question_id: int
    prompt: str
    given: str | None
    correct_answer: str
    correct: bool
    explanation: str


class AttemptOut(BaseModel):
    id: int
    quiz_id: int
    score: float
    passed: bool
    correct: int
    total: int
    submitted_at: datetime
    results: list[AnswerResult]


# ── AI ────────────────────────────────────────────────────────────────
class GenerateQuizIn(BaseModel):
    text: str = Field(min_length=80, max_length=20000)
    count: int = Field(default=5, ge=1, le=20)
    types: list[Literal["mcq", "true_false", "short"]] = ["mcq", "true_false", "short"]
    difficulty: Literal["easy", "medium", "hard"] = "medium"


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class TutorIn(BaseModel):
    question: str = Field(min_length=2, max_length=1000)
    lesson_id: int | None = None
    course_id: int | None = None
    history: list[ChatTurn] = []
