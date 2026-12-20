from fastapi import APIRouter, HTTPException, status

from ..ai.provider import get_llm
from ..ai.quiz_generator import GenerationResult, generate_quiz
from ..ai.tutor import TutorReply, ask_tutor
from ..config import get_settings
from ..deps import DB, CurrentUser, Teacher
from ..models import Course, Lesson
from ..schemas import GenerateQuizIn, TutorIn

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/status")
def ai_status() -> dict:
    llm = get_llm()
    return {"engine": llm.name if llm else "local", "model": get_settings().openai_model if llm else "noor-local"}


@router.post("/quiz", response_model=GenerationResult)
def generate(body: GenerateQuizIn, _: Teacher) -> GenerationResult:
    result = generate_quiz(body.text, count=body.count, types=body.types, difficulty=body.difficulty, llm=get_llm())
    if not result.questions:
        raise HTTPException(422, "Could not build questions from this text — add a few more complete sentences.")
    return result


@router.post("/tutor", response_model=TutorReply)
def tutor(body: TutorIn, db: DB, _: CurrentUser) -> TutorReply:
    documents: list[tuple[str, str]] = []
    if body.lesson_id is not None:
        lesson = db.get(Lesson, body.lesson_id)
        if lesson is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Lesson not found")
        documents.append((lesson.content, lesson.title))
        course = lesson.course
    else:
        course = db.get(Course, body.course_id) if body.course_id else None
    if course is not None:
        documents += [(lesson.content, lesson.title) for lesson in course.lessons if lesson.id != body.lesson_id]
    return ask_tutor(body.question, documents, history=[t.model_dump() for t in body.history], llm=get_llm())
