# Implementation Plan: Gradion Book Illustration Studio

We are building a React + Vite frontend and an Express + SQLite backend. This document outlines the architecture, database schema, and exact steps we will take to initialize the project.

> [!WARNING]
> **AI Override Documented:** By choosing this stack, we are establishing our first major entry for `DECISIONS.md`: We selected SQLite and Express over a heavyweight DB like Postgres or a full-stack framework like Next.js to strictly adhere to the "Right-sized solution" and "One command start" requirements.

## Decisions & Answers
1. **Tailwind v4 & Vitest**: We will proceed with Tailwind v4 and Vitest.
2. **Folder Names**: `frontend` and `backend` are confirmed.

## Architecture & Directory Structure

```text
/
├── frontend/               # React + Vite App
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── tailwind.config.js
├── backend/                # Express + SQLite API
│   ├── src/
│   │   ├── db/
│   │   │   ├── schema.js   # Drizzle schema
│   │   │   └── index.js
│   │   ├── routes/
│   │   └── index.js        # Express entry point
│   ├── package.json
│   ├── drizzle.config.js
│   └── .env
└── .agents/
    └── AGENTS.md
```

## Proposed Changes

### Phase 1: Backend Setup
We will initialize the `backend` folder and install the required dependencies:
- **Core:** `express`, `cors`, `dotenv`
- **Database:** `better-sqlite3`, `drizzle-orm`
- **Dev:** `nodemon`, `drizzle-kit`

**Database Schema (Drizzle):**
- `users`: `email` (PK), `name`, `created_at`
- `projects`:
  - `id` (PK)
  - `user_email` (FK)
  - `title`, `book_text`, `style_prompt`
  - `current_step` (Enum) — *Renamed from status for clarity (Tracks the pipeline step: e.g. CREATED, STYLE_SET)*
  - `execution_status` (Enum) — *Renamed from step_state (Tracks execution: IDLE, RUNNING, FAILED)*
  - `step_started_at` (Timestamp) — *To detect if a step is looping indefinitely or the server died mid-call (e.g. if RUNNING for > 2 mins).*
  - `last_error` (Text) — *Stores error messages to consistently display them.*
  - `gemini_file_uri` (String) — *Stores the Gemini File API URI to avoid sending the raw book text repeatedly.*
  - `characters` (JSON) — *Array of objects containing `[id, name, prompt, portrait_path, portrait_ready]`*
  - `chapters` (JSON) — *Array of objects containing `[id, name, prompt, illustration_path, illustration_ready]`*

### Phase 2: Frontend Setup
We will initialize the `frontend` folder using the React Vite template and install Tailwind CSS.
- **Core:** `react`, `react-dom`
- **Styling:** `tailwindcss`, `postcss`, `autoprefixer`
- **Routing:** `react-router-dom` (for managing the hash routing or history)

### Phase 3: Gemini Integration & API Routes
We will build the REST endpoints that the frontend will call to execute the pipeline steps. 
**Auth Guard Middleware**: All routes (except `/auth`) will require the user's identity to prevent unauthorized access.
- `POST /auth`: Upsert user and return identity.
- `GET /projects`: Fetch all projects for the authenticated user.
- `POST /projects`: Create a new project from text.
- `GET /projects/:id`: Fetch project state.
- `POST /projects/:id/step`: Trigger the next Gemini step. This route will strictly enforce the "Max 2 characters, Max 1 chapter" caps and implement a lock using `execution_status = 'RUNNING'` to prevent duplicate calls.

## Verification Plan

### Automated Tests
- Once the foundation is built, we will write unit tests for the backend pipeline logic (testing idempotency and caps) using `vitest` or `jest`.

### Manual Verification
- We will start both servers using a root `./start.sh` script and verify we can click through the entire UI flow mimicking `app-demo.html`.
