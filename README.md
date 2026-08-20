# IllumiNarrative

IllumiNarrative is a full-stack AI web application that transforms a book's text into rich character portraits and chapter illustrations. By leveraging the Google Gemini API, it runs a 5-step generative pipeline that extracts styles, identifies characters, and visualizes the story through connected prompts.

This project was built as part of the Gradion Intern Software Engineer Assessment.

## 🛠 Tech Stack

- **Frontend**: React (with Vite), TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express.js
- **Database**: SQLite (via `better-sqlite3`) managed by Drizzle ORM
- **AI Integration**: Google Gemini SDK (`@google/generative-ai`)
- **Testing**: Vitest, React Testing Library, Supertest

## 🏗 Architecture Overview

The application is structured as a monorepo containing a separate React frontend and Express backend.
- **Client-Side**: The UI is a single-page application built with React. State is managed by a lightweight custom `useSyncExternalStore` implementation for global UI states and optimistic updates.
- **Server-Side**: The backend serves a RESTful API. The pipeline state for each project is modeled as a state machine (`currentStep`, `executionStatus`) stored in a local SQLite database. 
- **AI Pipeline**: The backend runs the heavy AI requests asynchronously. Instead of passing the entire book content inside a chat session (which wastes tokens), the text is uploaded once via the Gemini File API and chained across generation steps.
- **Concurrency & Resiliency**: The Express routes lock the database state (`executionStatus: 'RUNNING'`) before dispatching generation tasks to prevent duplicate API executions if a user rapid-fires clicks. Failed states can be safely recovered and retried via a `/reset` endpoint.

## 📋 Prerequisites

- **Node.js** (v18+)
- **NPM** (v9+)
- A **Google Gemini API Key**

## 🔐 Environment Variables

Before starting, you must provide your Gemini API key. There is a `.env.example` file in the `backend/` directory.

Create a `.env` file inside `backend/` and add your API key:
```env
GEMINI_API_KEY=your_api_key_here
```

## 🚀 Running Locally

You can start the entire stack (both frontend and backend) with a single command. From the root of the project, run:

**On Windows:**
```bash
./start.bat
```

**On macOS/Linux:**
```bash
./start.sh
```
*(This will automatically install dependencies for both the frontend and backend if they are missing, and start the development servers concurrently).*

- Frontend will be available at: `http://localhost:5173`
- Backend API will be available at: `http://localhost:3000`

## 🧪 Testing

Both the frontend and backend are thoroughly tested using Vitest. You can run the entire test suite with a single command:

**On Windows:**
```bash
./test.bat
```

**On macOS/Linux:**
```bash
./test.sh
```

A final test report log is also available in `TESTING.md`.

## 📜 Project Documentation

- **[DECISIONS.md](./DECISIONS.md)**: Contains engineering trade-offs, architecture decisions, and instances where the AI copilot was explicitly overridden.
- **[TESTING.md](./TESTING.md)**: Details the testing strategy and contains a generated execution report.
