# Frontend Restructuring & Integration Plan

You have provided the complete output from Lovable, including the Shadcn UI components, the navigation, and the data store. Since Lovable generates code using TanStack router and a dummy local store (`studio-store`), we need to restructure it to fit our Vite + React Router stack and wire it up to the Express backend.

## Resources Available
- **UI Components:** `button.tsx`, `input.tsx`, `label.tsx`, `textarea.tsx`, `dialog.tsx` (in `assets/`).
- **App Components:** `AuthScreen.tsx`, `NewProjectDialog.tsx`, `ProjectCard.tsx`, `TopNav.tsx` (in `assets/`).
- **Logic:** `studio-store.ts`, `studio-types.ts`, `mock-data.ts`, `studio-generator.ts` (in `src/`).

## Proposed Changes

### 1. File Cleanup & Directory Restructuring
- **Delete Mocks:** Since we have a real Express backend wired to the Gemini API, we will **DELETE** `mock-data.ts` and `studio-generator.ts`. We don't need frontend simulation logic.
- **Aliases:** Configure Vite (`vite.config.js`) and TypeScript/JS (`jsconfig.json`) to support the `@/*` path alias.
- **Move Files:** 
  - Create `src/components/ui/` and move the Shadcn components there.
  - Create `src/components/studio/` and move the App components there.
  - Create `src/lib/` and move `studio-store.ts` and `studio-types.ts` there.
  - Create a `src/pages/` directory for the main screens (`Home.tsx`, `ProjectDetail.tsx`).

### 2. Dependency Installation
- **Routing:** Install `react-router-dom` to replace TanStack router.
- **Icons & Utils:** Install `lucide-react`, `clsx`, `tailwind-merge` (required by Shadcn components).
- **Radix UI Primitives:** Install the required Headless UI primitives for Shadcn: `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-slot`.
- **State Management:** *No external library needed!* Lovable used React's native `useSyncExternalStore` for a lightweight custom store.

### 3. Data Sync & Backend Wiring
- **Types Migration:** Modify `studio-types.ts` so the `Project` interface matches our SQLite database schema (e.g., `current_step`, `execution_status`, `characters`, `chapters`, `last_error`).
- **Store Migration:** Modify `studio-store.ts` to rip out the `studio-generator.ts` mock imports. We will wire the actions (`signIn`, `createProject`, `fetchProjects`, `runStep`) directly to our Express API endpoints (`/api/auth`, `/api/projects`, `/api/projects/:id/step`) using standard `fetch` with the `x-user-email` header.

### 4. Routing Transformation
- Delete Lovable's `__root.tsx` and `index.tsx` (the routing logic).
- Rewrite `App.jsx` and `main.jsx` to use standard React Router:
  - `/` -> Renders the Library list or `AuthScreen` (if logged out).
  - `/projects/:id` -> Renders the Project Detail view (the 5-step pipeline).

### 5. Styles
- Merge Lovable's massive `styles.css` theme variables into our `index.css` and configure Tailwind v4 appropriately.

## User Approval Required
If this updated plan looks correct, please hit "Proceed" or give me the go-ahead, and I will begin moving the files, installing the dependencies, and rewriting the store to talk to our real backend!
