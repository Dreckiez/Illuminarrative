import { useSyncExternalStore } from "react";
import type { Project, Session, StepId } from "./studio-types";

interface StudioState {
  session: Session | null;
  projects: Project[];
  hydrated: boolean;
}

const STORAGE_KEY = "folio-ink-session-v1";

const initialState: StudioState = { session: null, projects: [], hydrated: false };

let state: StudioState = initialState;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function persistSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.session));
  } catch {}
}

function setState(next: Partial<StudioState>, save = true) {
  state = { ...state, ...next };
  if (save) persistSession();
  emit();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() { return state; }
export function getServerSnapshot() { return initialState; }

export function useStudio(): StudioState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export async function hydrate() {
  if (state.hydrated) return;
  let session = null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) session = JSON.parse(raw);
  } catch {}
  
  setState({ session, hydrated: true }, false);
  
  if (session) {
    await fetchProjects(session.email);
  }
}

/* ------------------------------- API Helpers ------------------------------- */

function getHeaders() {
  return {
    "Content-Type": "application/json",
    "x-user-email": state.session?.email || "",
  };
}

// Maps backend DB ENUMs to the UI's StepId expectations
function mapDbProject(dbProject: any): Project {
  let completedSteps: StepId[] = [];
  let currentStep: StepId = 1;
  
  const stepMap: Record<string, StepId> = {
    'CREATED': 1,
    'STYLE_SET': 2,
    'CHARACTERS_GENERATED': 3,
    'PORTRAITS_GENERATED': 4,
    'CHAPTERS_GENERATED': 5,
    'DONE': 5
  };

  const current = stepMap[dbProject.currentStep] || 1;
  for (let i = 1; i < current; i++) completedSteps.push(i as StepId);
  if (dbProject.currentStep === 'DONE') completedSteps.push(5);

  let runningStep: StepId | null = null;
  if (dbProject.executionStatus === 'RUNNING') {
     runningStep = current;
  }

  // Map Characters
  const characters = dbProject.characters || [];
  const mappedChars = characters.map((c: any) => ({
    id: c.id?.toString(),
    name: c.name,
    role: "", // backend didn't have role
    prompt: c.prompt
  }));

  const portraits = characters.map((c: any) => ({
    characterId: c.id?.toString(),
    status: (c.portrait_ready ? "complete" : (runningStep === 3 ? "running" : "pending")) as import("./studio-types").AssetStatus,
    imageUrl: c.portrait_path
  }));

  // Map Chapters
  const chapters = dbProject.chapters || [];
  const chapter = chapters.length > 0 ? {
    id: chapters[0].id?.toString(),
    title: chapters[0].name,
    scene: "",
    prompt: chapters[0].prompt
  } : undefined;

  const illustration = chapters.length > 0 ? {
    status: (chapters[0].illustration_ready ? "complete" : (runningStep === 5 ? "running" : "pending")) as import("./studio-types").AssetStatus,
    imageUrl: chapters[0].illustration_path,
  } : undefined;

  return {
    id: dbProject.id,
    title: dbProject.title,
    bookText: dbProject.bookText || "",
    createdAt: dbProject.id, // Need to add createdAt to backend schema later if desired
    style: dbProject.stylePrompt ? { name: "Generated", description: "", prompt: dbProject.stylePrompt } : undefined,
    characters: mappedChars,
    portraits: portraits,
    chapter: chapter,
    illustration: illustration,
    completedSteps,
    currentStep: current,
    runningStep,
    runningLabel: runningStep ? `Running step ${runningStep}...` : undefined,
    error: dbProject.lastError ? { step: current, message: dbProject.lastError } : null,
  };
}

/* ------------------------------- Actions ------------------------------- */

export async function signIn(name: string, email: string) {
  const res = await fetch("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email }),
  });
  
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Sign in failed");
  }

  const data = await res.json();
  setState({ session: data });
  await fetchProjects(email);
}

export function signOut() {
  setState({ session: null, projects: [] });
}

export async function fetchProjects(email?: string) {
  try {
    const res = await fetch("/api/projects", {
      headers: { "x-user-email": email || state.session?.email || "" }
    });
    const dbProjects = await res.json();
    setState({ projects: dbProjects.map(mapDbProject) }, false);
  } catch (error) {
    console.error("Failed to fetch projects", error);
  }
}

export async function createProject(title: string, bookText: string) {
  try {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ title, bookText }),
    });
    const dbProject = await res.json();
    const project = mapDbProject(dbProject);
    setState({ projects: [project, ...state.projects] });
    return project.id;
  } catch (error) {
    console.error("Failed to create project", error);
    return null;
  }
}

export async function runStep(id: string, step: StepId, customStylePrompt?: string) {
  const project = state.projects.find((p) => p.id === id);
  if (!project || project.runningStep) return;

  // Optimistic UI update
  setState({
    projects: state.projects.map(p => p.id === id ? { ...p, runningStep: step, error: null } : p)
  });

  try {
    await fetch(`/api/projects/${id}/step`, {
      method: "POST",
      headers: getHeaders(),
      body: customStylePrompt ? JSON.stringify({ customStylePrompt }) : undefined
    });
    // Immediately fetch to get updated RUNNING status
    await fetchProjectById(id);
    
    // Start polling loop since WebSockets aren't implemented
    pollProject(id);
  } catch (error) {
    console.error("Failed to start step", error);
    // Reset optimistic state on network error
    await fetchProjectById(id); 
  }
}

async function fetchProjectById(id: string) {
  try {
    const res = await fetch(`/api/projects/${id}`, { headers: getHeaders() });
    const dbProject = await res.json();
    const mapped = mapDbProject(dbProject);
    setState({
      projects: state.projects.map(p => p.id === id ? mapped : p)
    });
    return mapped;
  } catch (error) {
    console.error("Failed to fetch project", error);
    return null;
  }
}

const activePolls = new Set<string>();

async function pollProject(id: string) {
  if (activePolls.has(id)) return;
  activePolls.add(id);

  const poll = async () => {
    const project = await fetchProjectById(id);
    if (project && project.runningStep) {
      setTimeout(poll, 3000); // poll every 3 seconds
    } else {
      activePolls.delete(id); // Done or Error
    }
  };

  setTimeout(poll, 3000);
}

export async function resetStep(id: string) {
  try {
    await fetch(`/api/projects/${id}/reset`, {
      method: "POST",
      headers: getHeaders(),
    });
  } catch (error) {
    console.error("Failed to reset step", error);
  }
  await fetchProjectById(id);
}
