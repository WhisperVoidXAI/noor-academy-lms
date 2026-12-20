from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from ..ai.quiz_generator import grade_answer
from ..deps import DB, CurrentUser, Teacher
from ..models import Attempt, Course, Enrollment, Question, QuestionType, Quiz, Role
from ..schemas import AnswerResult, AttemptIn, AttemptOut, QuestionFull, QuestionPublic, QuizIn, QuizOut

router = APIRouter(prefix="/api/quizzes", tags=["quizzes"])


def _get_quiz(db, quiz_id: int, user) -> Quiz:
    quiz = db.get(Quiz, quiz_id)
    if quiz is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Quiz not found")
    if user.role == Role.student and not db.scalar(
        select(Enrollment.id).where(Enrollment.user_id == user.id, Enrollment.course_id == quiz.course_id)
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Enroll in the course to take this quiz")
    return quiz


@router.get("/{quiz_id}", response_model=QuizOut)
def get_quiz(quiz_id: int, db: DB, user: CurrentUser) -> QuizOut:
    """Questions without answers — safe to send to students."""
    quiz = _get_quiz(db, quiz_id, user)
    return QuizOut(
        id=quiz.id,
        title=quiz.title,
        course_id=quiz.course_id,
        course_title=quiz.course.title,
        time_limit_min=quiz.time_limit_min,
        pass_score=quiz.pass_score,
        questions=[
            QuestionPublic(id=q.id, type=q.type.value, prompt=q.prompt, choices=q.choices) for q in quiz.questions
        ],
    )


@router.get("/{quiz_id}/answers", response_model=list[QuestionFull])
def quiz_answers(quiz_id: int, db: DB, user: Teacher) -> list[QuestionFull]:
    quiz = _get_quiz(db, quiz_id, user)
    return [
        QuestionFull(
            id=q.id,
            type=q.type.value,
            prompt=q.prompt,
            choices=q.choices,
            answer=q.answer,
            explanation=q.explanation,
            difficulty=q.difficulty,
            quality_score=q.quality_score,
        )
        for q in quiz.questions
    ]


@router.post("", response_model=QuizOut, status_code=status.HTTP_201_CREATED)
def create_quiz(body: QuizIn, db: DB, user: Teacher) -> QuizOut:
    course = db.get(Course, body.course_id)
    if course is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Course not found")
    if user.role != Role.admin and course.teacher_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the course teacher can add quizzes")
    for q in body.questions:
        if q.type == "mcq" and q.answer not in q.choices:
            raise HTTPException(422, f"Answer is not an option: {q.prompt[:60]}")
    quiz = Quiz(
        course_id=course.id,
        lesson_id=body.lesson_id,
        title=body.title,
        time_limit_min=body.time_limit_min,
        pass_score=body.pass_score,
        created_by=user.id,
    )
    quiz.questions = [
        Question(
            position=i + 1,
            type=QuestionType(q.type),
            prompt=q.prompt,
            choices=q.choices,
            answer=q.answer,
            explanation=q.explanation,
            difficulty=q.difficulty,
            quality_score=q.quality_score,
        )
        for i, q in enumerate(body.questions)
    ]
    db.add(quiz)
    db.commit()
    return get_quiz(quiz.id, db, user)


@router.post("/{quiz_id}/attempts", response_model=AttemptOut, status_code=status.HTTP_201_CREATED)
def submit_attempt(quiz_id: int, body: AttemptIn, db: DB, user: CurrentUser) -> AttemptOut:
    quiz = _get_quiz(db, quiz_id, user)
    given = {a.question_id: a.answer for a in body.answers}
    results = [
        AnswerResult(
            question_id=q.id,
            prompt=q.prompt,
            given=given.get(q.id),
            correct_answer=q.answer,
            correct=grade_answer(q.type.value, q.answer, given.get(q.id)),
            explanation=q.explanation,
        )
        for q in quiz.questions
    ]
    correct = sum(r.correct for r in results)
    score = round(100 * correct / max(len(results), 1), 1)
    attempt = Attempt(
        quiz_id=quiz.id,
        user_id=user.id,
        score=score,
        duration_sec=body.duration_sec,
        answers=[{"question_id": r.question_id, "answer": r.given, "correct": r.correct} for r in results],
    )
    db.add(attempt)
    db.commit()
    return AttemptOut(
        id=attempt.id,
        quiz_id=quiz.id,
        score=score,
        passed=score >= quiz.pass_score,
        correct=correct,
        total=len(results),
        submitted_at=attempt.submitted_at,
        results=results,
    )
