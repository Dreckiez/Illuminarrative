# Project-Scoped Rules for Gradion Assessment

## 1. Commit and Documentation Protocol
To ensure we adhere to the assessment's requirements for Git history and decision logging:
- **End-of-Turn Reminders**: At the end of EVERY response where we have modified code or completed a logical chunk of work, the agent MUST explicitly remind the user to:
  - Make a small, meaningful git commit (and suggest a commit message).
  - Consider if any architectural decisions, trade-offs, or AI overrides occurred during this step that need to be added to `DECISIONS.md`. (Requires at least 4-6 decisions, with 3 AI overrides).

## 2. Core Pipeline Flow
The app must execute 5 steps in strict order (matching the Google Colab Notebook):
1. **Style**: User-provided or generated art style.
2. **Characters**: Structured list of max 2 main adult characters with image prompts.
3. **Portraits**: One portrait image per character.
4. **Chapters**: Structured list of max 1 chapter illustration prompt.
5. **Illustrations**: One scene illustration per chapter reusing portraits.

## 3. Functional Requirements
- **Identity**: Simple email + name entry to start/resume. No passwords.
- **Projects**: Users can create projects via pasted text or `.txt` upload. Projects are listed with their status.
- **Pipeline Behavior**:
  - **User-driven & Ordered**: Steps require explicit user action and run sequentially.
  - **Resumable**: True state must be recoverable mid-pipeline upon refresh/restart.
  - **Idempotency (No duplicates)**: Double-clicks or refreshes mid-step MUST NOT fire the Gemini API twice. Show existing in-flight state.
  - **Specific State**: Show EXACTLY which step is running, not a generic spinner.
  - **Failure Handling**: Failures must be retryable on that step without losing prior step data. Provide a manual stuck-step recovery mechanism.
  - **Cost Discipline**: Send the full book text to Gemini ONLY ONCE and reuse context across steps. Never auto-retry API calls in a loop.
- **UI/UX**: Must cover all flows present in `app-demo.html`. Match or exceed its visual quality (loading, error, empty states).

## 4. Technical Requirements
- **Storage**: Database or JSON files. If JSON, must implement file-locking for concurrent/overlapping writes.
- **API**: Use Gemini API via REST or SDK. Images/Text must be served from the local filesystem (no S3/CDN).
- **Testing**: Requires both Frontend and Backend tests. Must produce a real test report in `TESTING.md`.
- **Local Dev**: MUST be able to start the app with one command (e.g., `./start.sh`) and test with one command (e.g., `./test.sh`).

## 5. Deliverables Checklist
- `README.md` (Start/test commands, prerequisites, env vars, architecture overview).
- `DECISIONS.md` (4-6 decisions, including >=3 AI overrides, plus the "one-more-day" answer).
- `TESTING.md` (Strategy for FE/BE + real test report).
- AI Artifacts (This `AGENTS.md` file, plans, prompts).
- Start (`./start.sh`) and Test (`./test.sh`) scripts.
- `.env.example` (Required env vars).
- Meaningful Git history (Incremental, atomic commits).

## 6. Evaluation Criteria Focus
- Prove AI collaboration via artifacts and `DECISIONS.md`.
- Strictly follow the spec (Context chaining, caps, JSON structure).
- Ensure concurrency correctness (No data loss, no duplicate calls, resumable).
- Deliver high-quality UI/UX (Responsive, accessible, polished).
- Keep the solution "Right-sized" (No over-engineering).
