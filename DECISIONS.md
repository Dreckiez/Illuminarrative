## File API vs. Chat Session (AI Override)
Gemini 3.1 Pro wanted to use `startChat()` to chain book context across pipeline steps, arguing it was faster to set up. But I think feeding a massive book string into chat history on every single step would balloon token usage and crawl to a halt. So I decided to use the Gemini File API: uploading the text once to get a `file_uri` and passing that reference forward. Cost: added a quick polling loop for file activation, but saved massive amounts of tokens and cost.

## Authentication Identity Enforcement
We decided to enforce a strict matching of both `name` and `email` for existing accounts rather than allowing users to log in with a different name under the same email. This prevents duplicate account states or silent overwrites, ensuring a simple, confusion-free identity system.

## Test Environment Data Isolation
When configuring the testing suite (Vitest + Supertest), we opted to conditionally switch the backend `better-sqlite3` instance to use an in-memory database (`:memory:`) when `process.env.NODE_ENV === 'test'`. This architectural decision ensures tests can run full integration coverage against our Drizzle schemas without accidentally wiping or polluting the user's actual local project data.

## Stack & Storage Choice
We chose a Vite + React frontend coupled with an Express backend using `better-sqlite3` and `drizzle-orm`. While the requirements suggested JSON files might be sufficient for storage, using a lightweight local SQLite database provides significantly better reliability against concurrent updates (especially when the user rapid-fires clicks on the UI). It requires no external services or Docker orchestration but still gives us strict schema typing and relational constraints.

## Pipeline Progress & Duplicate Execution
Pipeline progress is modeled as a state machine (`currentStep`) coupled with an `executionStatus` ('IDLE', 'RUNNING', 'FAILED'). To prevent duplicate API execution when a user refreshes or double clicks, the POST `/projects/:id/step` route enforces a strict check against `executionStatus === 'RUNNING'`. The backend instantly locks the state before spinning off the async Gemini worker task. If a timeout occurs (e.g., > 2 minutes), the route permits a retry, preventing permanent stuck states.

## Graceful Mock Fallback (AI Override)
During development, the AI initially attempted to serve a 1x1 transparent mock PNG when we hit a `429 Quota Exceeded` error (since free-tier quotas for image models are 0). I noticed that this completely ruined the UX since the character cards just showed blank gray boxes. I overrode the AI's logic to fetch an actual character avatar from the `DiceBear` API instead, ensuring a high-quality visual placeholder without using real quota.

## Prompt Hash Seeds (AI Override)
When I implemented the DiceBear API fallback, the AI originally fed the first 30 characters of the Gemini prompt to `DiceBear` to act as the seed. I noticed that this produced identical avatars for every character because every single prompt string started with the exact same prefix: "Create an illustration for...". I pushed back and instructed the AI to compute an MD5 hash of the *entire* prompt string instead. Cost: importing the `crypto` library and generating a hash, but it guaranteed perfectly unique and deterministic avatars.

## "If you had one more day, what would you build next and why?"
Since this is my first time working with an image generating model, it's currently not perfect. If I had one more day, I would spend time improving the image model prompt engineering and integration, and also improve the overall UI/UX of the website. Additionally, I would work on the optional bonus features like real-time step updates via WebSockets so the user doesn't have to poll or refresh.
