<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="Noor Academy logo" />

# Noor Academy · أكاديمية نور

**An AI-powered learning management system with a grounded AI tutor, an AI quiz studio and learning analytics, in English and Arabic.**

[![CI](https://github.com/WhisperVoidXAI/noor-academy-lms/actions/workflows/ci.yml/badge.svg)](https://github.com/WhisperVoidXAI/noor-academy-lms/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

[English](#overview) · [العربية](#نظرة-عامة)

<img src="docs/screenshots/landing.jpg" alt="Noor Academy landing page" width="900" />

</div>

---

## Overview

Noor Academy is a full-stack LMS where students learn through courses, lessons and timed quizzes, and teachers build content and track their classes. Three AI features sit at its core:

| | |
|---|---|
| 🤖 **AI tutor** | Answers questions about the lesson the student is reading. Answers are grounded in the course material through a BM25 retriever and cite the lessons they come from. Works in English and Arabic. |
| ✨ **AI quiz studio** | Turns any lesson text into multiple-choice, true/false and short-answer questions at a chosen difficulty. Every question gets an automatic quality score (0–100) and a list of issues before the teacher publishes it. |
| 📈 **Learning analytics** | Teacher dashboards with enrolment trends, score distributions and an **at-risk student score** that combines inactivity, quiz results and progress, with the reasons spelled out. |

The AI runs **offline by default** with a built-in local engine, so the whole app works without any API key. Set `OPENAI_API_KEY` to use any OpenAI-compatible model instead.

## Screenshots

| Student dashboard | AI tutor (Arabic, RTL) |
|---|---|
| <img src="docs/screenshots/student-dashboard.jpg" alt="Student dashboard" /> | <img src="docs/screenshots/ai-tutor-arabic.jpg" alt="AI tutor answering in Arabic" /> |
| **Teacher analytics** | **AI quiz studio** |
| <img src="docs/screenshots/teacher-analytics.jpg" alt="Teacher analytics" /> | <img src="docs/screenshots/ai-quiz-studio.jpg" alt="AI quiz studio" /> |
| **Timed quiz (dark mode)** | **Landing page** |
| <img src="docs/screenshots/quiz-dark.jpg" alt="Quiz in dark mode" /> | <img src="docs/screenshots/landing.jpg" alt="Landing page" /> |

## Features

**For students**
- Course catalogue with search and filters (category, level, language) and sorting
- Lesson player with progress tracking, personal notes and the AI tutor side panel
- Timed quizzes with instant scoring and an answer review
- Personal dashboard: learning streak, hours learned, weekly activity, continue-learning and upcoming quizzes

**For teachers**
- Course and lesson authoring through the REST API
- AI quiz studio with quality scoring and one-click publishing
- Analytics: enrolments by week, completion rate, score distribution, at-risk students with reasons

**Platform**
- Full **Arabic / English** interface with right-to-left layout, plus **dark mode**
- JWT authentication with student, teacher and admin roles
- Request IDs, timing headers and structured error responses in the API
- Six seeded demo courses (one in Arabic), demo students, enrolments and quiz attempts

## Architecture

```mermaid
flowchart LR
    subgraph Web["Next.js 15 · React 19 · Tailwind 4"]
        UI[App Router pages] --> Ctx[Locale · Theme · Auth providers]
    end
    subgraph API["FastAPI"]
        R[Routers: auth · courses · quizzes · ai · dashboard] --> S[Services]
        S --> DB[(SQLAlchemy 2 · SQLite / any SQL database)]
        R --> AI[AI layer]
        AI --> BM25[BM25 retrieval]
        AI --> QG[Quiz generator + quality checks]
        AI --> P{Provider}
        P -->|no key| Local[Offline local engine]
        P -->|OPENAI_API_KEY| LLM[OpenAI-compatible LLM]
    end
    UI -- "REST + JWT" --> R
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Recharts, lucide-react |
| Backend | FastAPI, SQLAlchemy 2, Pydantic 2, PyJWT, httpx |
| AI | BM25 retrieval, rule-based question quality scoring, offline generator, optional OpenAI-compatible LLM |
| Quality | pytest (27 tests), Ruff, Vitest, `tsc --noEmit`, GitHub Actions, Docker |

## Quick start

### With Docker

```bash
docker compose up --build
```

Open **http://localhost:3000**. The API runs on http://localhost:8000 (interactive docs at `/docs`).

### Local development

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000

# Frontend (second terminal)
cd frontend
npm install
npm run dev
```

The database is created and filled with demo data on first start.

### Demo accounts

All demo accounts use the password `noor12345`.

| Role | Email |
|---|---|
| Student | `student@noor.dev` |
| Teacher | `teacher@noor.dev` |
| Admin | `admin@noor.dev` |

## Configuration

Settings are read from environment variables or `backend/.env` (see [`backend/.env.example`](backend/.env.example)).

| Variable | Default | Purpose |
|---|---|---|
| `NOOR_DATABASE_URL` | `sqlite:///./noor.db` | SQLAlchemy database URL |
| `NOOR_SECRET_KEY` | dev value | JWT signing key: **change it in production** |
| `NOOR_CORS_ORIGINS` | `["http://localhost:3000"]` | Allowed web origins |
| `NOOR_SEED_DEMO_DATA` | `true` | Seed demo content on first start |
| `NOOR_AI_PROVIDER` | `auto` | `auto`, `openai` or `mock` (offline engine) |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` | – | Any OpenAI-compatible endpoint |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | API URL used by the web app |

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` |
| Courses | `GET /api/courses` · `GET /api/courses/{slug}` · `POST /api/courses` · `POST /api/courses/{slug}/lessons` · `POST /api/courses/{slug}/enroll` · `GET /api/me/courses` |
| Lessons | `GET /api/lessons/{id}` · `POST /api/lessons/{id}/complete` · `PUT /api/lessons/{id}/note` |
| Quizzes | `GET /api/quizzes/{id}` · `POST /api/quizzes` · `POST /api/quizzes/{id}/attempts` |
| AI | `GET /api/ai/status` · `POST /api/ai/quiz` · `POST /api/ai/tutor` |
| Analytics | `GET /api/dashboard/student` · `GET /api/dashboard/teacher` |

Full interactive documentation is served at **`/docs`** (Swagger UI).

## Project structure

```
noor-academy-lms/
├── backend/
│   ├── app/
│   │   ├── ai/            # retrieval, tutor, quiz generator, quality checks, LLM provider
│   │   ├── routers/       # auth, courses, quizzes, ai, dashboard
│   │   ├── models.py      # SQLAlchemy models
│   │   ├── schemas.py     # Pydantic schemas
│   │   └── seed*.py       # demo academy
│   └── tests/             # pytest suite
├── frontend/
│   └── src/
│       ├── app/           # landing, login, /app/* pages
│       ├── components/    # UI kit, shell, charts, course cards
│       └── lib/           # API client, i18n dictionaries, providers
├── docs/screenshots/
└── docker-compose.yml
```

## Testing

```bash
cd backend && ruff check . && pytest -q
cd frontend && npm run typecheck && npm test && npm run build
```

CI runs all of the above on every push, on Python 3.11 and 3.12, and builds both Docker images.

---

<div dir="rtl">

## نظرة عامة

**أكاديمية نور** نظام متكامل لإدارة التعلّم مدعوم بالذكاء الاصطناعي. يتعلّم فيه الطلاب من خلال الدورات والدروس والاختبارات الموقوتة، ويبني المعلّمون المحتوى ويتابعون أداء طلابهم.

### أبرز المزايا

- 🤖 **مدرّس ذكي**: يجيب عن أسئلة الطالب اعتمادًا على محتوى الدرس نفسه، ويذكر الدروس التي استند إليها. يعمل بالعربية والإنجليزية.
- ✨ **استوديو الاختبارات الذكي**: يحوّل أي نص إلى أسئلة اختيار من متعدد وصح/خطأ وإجابة قصيرة، مع تقييم تلقائي لجودة كل سؤال قبل نشره.
- 📈 **تحليلات التعلّم**: لوحات للمعلّم تعرض نمو التسجيل وتوزيع الدرجات، مع **مؤشر للطلاب المعرّضين للتعثّر** يوضّح الأسباب.
- 🌍 **واجهة عربية وإنجليزية كاملة** مع دعم الاتجاه من اليمين إلى اليسار، و**وضع داكن**.
- 🔐 **صلاحيات** للطالب والمعلّم والمدير، مع مصادقة JWT.
- يعمل الذكاء الاصطناعي **دون اتصال** افتراضيًا، ويمكن ربطه بأي نموذج متوافق مع OpenAI عبر `OPENAI_API_KEY`.

### التشغيل السريع

</div>

```bash
docker compose up --build
```

<div dir="rtl">

ثم افتح **http://localhost:3000** وسجّل الدخول بأحد الحسابات التجريبية أعلاه. كلمة المرور لجميعها: `noor12345`.

### التقنيات

الواجهة: Next.js 15 وReact 19 وTypeScript وTailwind CSS 4. الخادم: FastAPI وSQLAlchemy 2 وPydantic 2. الجودة: 27 اختبارًا آليًا، وفحص Ruff وTypeScript، وتكامل مستمر عبر GitHub Actions، وملفات Docker جاهزة.

</div>

## License

[MIT](LICENSE)
