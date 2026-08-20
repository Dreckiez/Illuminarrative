# Phase 3: Gemini Pipeline Implementation Plan

This document outlines the strategy for implementing the 5-step Gemini generation pipeline based on the logic extracted from the `Book_illustration.ipynb` notebook, strictly adhering to the `AGENTS.md` constraints.

## Open Questions

> [!IMPORTANT]
> **Nano Banana API Access:** As you rightly pointed out, Imagen is deprecated and the notebook specifically targets **Nano Banana**. The currently installed `@google/generative-ai` SDK is excellent for text generation, but we will need to use standard HTTP `fetch()` requests directly to the Gemini REST API to call Nano Banana for the image generation steps (Portraits & Illustrations). Are you okay with this approach?

## Architecture & Concurrency Rules

- **Asynchronous Execution**: When the frontend hits `POST /projects/:id/step`, the backend will immediately lock the step (`executionStatus = 'RUNNING'`) and return a `200 OK`. The actual Gemini API calls will run in an unawaited asynchronous background promise. The frontend will poll `GET /projects/:id` to detect when it finishes.
- **Idempotency**: If `POST /projects/:id/step` is called while the status is `RUNNING`, the server will reject it with a `429 Too Many Requests` (unless the lock is older than 2 minutes, indicating a crash, in which case it allows a retry).
- **Cost Discipline**: We will use the `GoogleAIFileManager` (part of the SDK) to upload the book text exactly once as a `.txt` file, store the `fileUri` in SQLite, and pass that URI into all subsequent Text Generation prompts to save tokens. We will *not* upload the text repeatedly.
- **State Hydration**: Each step will reconstruct the exact conversation history up to that point by reading the previously generated outputs (Style, Characters, Chapters) from the SQLite database.

## Proposed Pipeline Steps

The pipeline will be executed inside a switch statement in the background worker depending on the `currentStep` of the project.

### 1. Step: STYLE_SET
- **Goal**: Generate the base art style.
- **Logic**: If the user did not provide a manual style prompt during creation, we pass the uploaded File URI to Gemini (`gemini-2.5-flash` or `gemini-1.5-flash`) and prompt: *"Define a family-friendly, uplifting art style that fits this story. Return only the prompt string."*
- **Save**: Update `stylePrompt` in DB. Set `currentStep = 'STYLE_SET'`, `executionStatus = 'IDLE'`.

### 2. Step: CHARACTERS_GENERATED
- **Goal**: Generate descriptions for max 2 main adult characters.
- **Logic**: Pass the File URI + the previous style + History context. Prompt: *"Extract max 2 main adult characters. Provide highly detailed visual descriptions for portrait generation. Return strictly as JSON array of objects with 'name' and 'prompt'."*
- **Save**: Update `characters` JSON in DB. Set `currentStep = 'CHARACTERS_GENERATED'`.

### 3. Step: PORTRAITS_GENERATED
- **Goal**: Generate 1 portrait per character.
- **Logic**: Loop through the saved `characters`. For each, combine the character prompt + `stylePrompt` + system instructions (no text, full illustration, simple image). Call the Nano Banana REST API.
- **File Storage**: Decode the base64 image from Nano Banana, save it to `frontend/public/assets/portraits/{projectId}_{charId}.png`.
- **Save**: Update character objects in DB with `portrait_ready: true` and `portrait_path: "/assets/portraits/..."`. Set `currentStep = 'PORTRAITS_GENERATED'`.

### 4. Step: CHAPTERS_GENERATED
- **Goal**: Generate 1 chapter scene prompt.
- **Logic**: Pass the File URI + History. Prompt: *"Summarize the first major chapter/scene into exactly 1 illustration prompt. Refer to the character descriptions previously generated. Return strictly as JSON array of 1 object with 'name' and 'prompt'."*
- **Save**: Update `chapters` JSON in DB. Set `currentStep = 'CHAPTERS_GENERATED'`.

### 5. Step: DONE (Illustrations Generated)
- **Goal**: Generate the scene illustration.
- **Logic**: Combine the chapter prompt + `stylePrompt` + character references. Call the Nano Banana REST API.
- **File Storage**: Save to `frontend/public/assets/illustrations/{projectId}_1.png`.
- **Save**: Update chapter object in DB with `illustration_ready: true`. Set `currentStep = 'DONE'`, `executionStatus = 'IDLE'`.

## Verification Plan
1. Implement the pipeline router in `backend/src/routes/projects.js`.
2. Add necessary `.env` variables (`GEMINI_API_KEY`).
3. Modify `test.bat` or run a local manual test to execute a project end-to-end and verify image files are physically saved on disk and SQLite updates successfully.
