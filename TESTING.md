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
