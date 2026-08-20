# Testing Strategy

This project uses **Vitest** for both Frontend and Backend testing to maintain a unified testing framework. 

## Backend Testing
- **Framework**: Vitest + Supertest
- **Database**: We intercept the `better-sqlite3` instance when `NODE_ENV === 'test'` to use an in-memory database (`:memory:`). This ensures test data is entirely isolated from the user's local development library.
- **Coverage**: 
  - `auth.test.js`: Verifies user registration, display name constraints, and missing field errors.
  - `projects.test.js`: Verifies `authGuard` middleware headers and project creation constraints.

## Frontend Testing
- **Framework**: Vitest + React Testing Library + JSDOM
- **Coverage**:
  - `AuthScreen.test.tsx`: Validates UI rendering, Zod form validation messages, and verifies `onSignIn` callbacks.
  - `studio-store.test.ts`: Verifies `useSyncExternalStore` logic, `localStorage` hydration behavior, and that global `fetch` API calls are correctly formatted and dispatched.

## Execution
To run all test suites simultaneously in the CI or locally, execute the following script from the root directory:
```bash
./test.bat
```
*(As we build out Phase 3 with the Gemini API, we will expand this suite to mock the AI generation endpoints.)*

## Test Report (2026-08-20)

```
Running full-stack tests...
--- Backend Tests ---

 RUN  v4.1.11 D:/Repo/Illuminarrative/backend

stdout | tests/auth.test.js
◇ injected env (0) from .env // tip: ◈ secrets for agents [www.dotenvx.com]

stdout | tests/projects.test.js
◇ injected env (0) from .env // tip: ⌘ custom filepath { path: '/custom/path/.env' }

 ✓ tests/auth.test.js (4 tests) 42ms
 ✓ tests/projects.test.js (6 tests) 125ms

 Test Files  2 passed (2)
      Tests  10 passed (10)
   Start at  20:42:03
   Duration  915ms (transform 136ms, setup 0ms, import 1.28s, tests 168ms, environment 0ms)

--- Frontend Tests ---

 RUN  v4.1.11 D:/Repo/Illuminarrative/frontend

 ✓ src/tests/studio-store.test.ts (3 tests) 13ms
 ✓ src/tests/AuthScreen.test.tsx (3 tests) 184ms
 ✓ src/tests/ProjectDetail.test.tsx (1 test) 79ms

 Test Files  3 passed (3)
      Tests  7 passed (7)
   Start at  20:42:05
   Duration  1.76s (transform 260ms, setup 722ms, import 578ms, tests 276ms, environment 2.79s)
```
