export type StepId = 1 | 2 | 3 | 4 | 5;

export const STEPS: { id: StepId; label: string; action: string }[] = [
  { id: 1, label: "Style", action: "Generate Style" },
  { id: 2, label: "Characters", action: "Generate Characters" },
  { id: 3, label: "Portraits", action: "Generate Portraits" },
  { id: 4, label: "Chapters", action: "Generate Chapter" },
  { id: 5, label: "Final Plate", action: "Generate Illustration" },
];

export type AssetStatus = "pending" | "running" | "complete" | "error";

export interface StyleSpec {
  name: string;
  description: string;
  prompt: string;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  prompt: string;
}

export interface Portrait {
  characterId: string;
  status: AssetStatus;
  imageUrl?: string | undefined;
}

export interface Chapter {
  id: string;
  title: string;
  scene: string;
  prompt: string;
}

export interface Illustration {
  status: AssetStatus;
  imageUrl?: string | undefined;
  caption?: string | undefined;
}

export interface StepError {
  step: StepId;
  message: string;
}

export interface Project {
  id: string;
  title: string;
  bookText: string;
  createdAt: string;
  style?: StyleSpec | undefined;
  characters: Character[];
  portraits: Portrait[];
  chapter?: Chapter | undefined;
  illustration?: Illustration | undefined;
  completedSteps: StepId[];
  currentStep: StepId;
  runningStep: StepId | null;
  runningLabel?: string | undefined;
  error: StepError | null;
}

export interface Session {
  name: string;
  email: string;
}

export type ProjectStatus = "Draft" | "In Progress" | "Completed";

export function projectStatus(p: Project): ProjectStatus {
  if (p.completedSteps.length >= 5) return "Completed";
  if (p.completedSteps.length > 0) return "In Progress";
  return "Draft";
}

export function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
