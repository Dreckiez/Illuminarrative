import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Palette,
  AlertTriangle,
  RotateCcw,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
import { TopNav } from "../components/studio/TopNav";
import { PipelineStepper } from "../components/studio/PipelineStepper";
import { CharacterCard } from "../components/studio/CharacterCard";
import { ChapterCard } from "../components/studio/ChapterCard";
import { useStudio, runStep, resetStep, fetchProjects, signOut } from "../lib/studio-store";
import { STEPS, type Project, type StepId, wordCount } from "../lib/studio-types";
import { cn } from "../lib/utils";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, projects } = useStudio();
  const [customStyle, setCustomStyle] = useState("");
  const [bookModalOpen, setBookModalOpen] = useState(false);

  // Redirect to auth if no session
  useEffect(() => {
    if (!session) navigate("/", { replace: true });
  }, [session, navigate]);

  // Fetch projects on mount if not loaded
  useEffect(() => {
    if (session && projects.length === 0) {
      fetchProjects(session.email);
    }
  }, [session, projects.length]);

  const project = projects.find((p) => p.id === id);

  if (!session) return null;

  if (!project) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav 
          session={session} 
          onNewProject={() => navigate("/")} 
          onSignOut={signOut} 
        />
        <main className="mx-auto max-w-5xl px-6 py-12 text-center">
          <h2 className="font-display text-2xl italic">Project not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This project doesn't exist or you don't have access to it.
          </p>
          <Button className="mt-6" onClick={() => navigate("/")}>
            Back to Projects
          </Button>
        </main>
      </div>
    );
  }

  const isDone = project.completedSteps.length >= 5;
  const isRunning = !!project.runningStep;
  const hasError = !!project.error;
  const currentStepDef = STEPS.find((s) => s.id === project.currentStep);
  const isStyleStep = project.currentStep === 1 && !project.completedSteps.includes(1);

  function handleRunStep() {
    if (!project || isRunning) return;
    const step = project.currentStep as StepId;
    if (isStyleStep && customStyle.trim()) {
      runStep(project.id, step, customStyle.trim());
    } else {
      runStep(project.id, step);
    }
  }

  function handleRetry() {
    if (!project) return;
    resetStep(project.id);
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav 
        session={session} 
        onNewProject={() => navigate("/")} 
        onSignOut={signOut} 
      />

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Back link */}
        <button
          onClick={() => navigate("/")}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to projects
        </button>

        {/* Project header */}
        <div className="mb-8">
          <h1 className="font-display text-2xl font-bold">{project.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Project {project.id}
          </p>
        </div>

        {/* Pipeline Stepper */}
        <div className="plate mb-8 flex items-center justify-center px-6 py-5">
          <PipelineStepper
            completedSteps={project.completedSteps}
            currentStep={project.currentStep}
            runningStep={project.runningStep}
          />
        </div>

        {/* Two-column layout: Main + Sidebar */}
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Left column: Action panel + generated assets */}
          <div className="space-y-8">
            {/* Action Panel */}
            <div className="plate p-6">
              {isDone ? (
                <div className="flex items-center gap-3">
                  <div className="grid size-8 place-items-center rounded-full bg-foreground text-background">
                    <span className="text-xs font-bold">✓</span>
                  </div>
                  <div>
                    <p className="font-medium">All 5 steps complete</p>
                    <p className="text-sm text-muted-foreground">
                      Nothing left to generate. Reopen any time — nothing regenerates automatically.
                    </p>
                  </div>
                </div>
              ) : hasError ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 size-5 text-destructive" />
                    <div>
                      <p className="font-medium text-destructive">
                        Step {project.error!.step} failed
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {project.error!.message}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Everything before this step is saved. Retrying is safe.
                  </p>
                  <Button variant="outline" onClick={handleRetry}>
                    <RotateCcw className="mr-2 size-4" />
                    Retry {currentStepDef?.label}
                  </Button>
                </div>
              ) : isRunning ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="size-5 animate-spin text-accent" />
                  <div>
                    <p className="font-medium">
                      {project.runningLabel || `Running step ${project.runningStep}…`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      This may take 10–30 seconds for text steps, longer for image generation.
                      Refreshing won't fire a second request.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <ChevronRight className="size-5 text-accent" />
                    <p className="font-medium">
                      Ready for next step: <span className="text-accent">{currentStepDef?.label}</span>
                    </p>
                  </div>

                  {/* Optional style input for step 1 */}
                  {isStyleStep && (
                    <div className="space-y-2">
                      <Label htmlFor="custom-style" className="text-xs">
                        Art style (optional — leave blank to let Gemini choose)
                      </Label>
                      <Input
                        id="custom-style"
                        value={customStyle}
                        onChange={(e) => setCustomStyle(e.target.value)}
                        placeholder="e.g. Warm watercolour with soft ink outlines"
                      />
                    </div>
                  )}

                  <Button onClick={handleRunStep}>
                    {currentStepDef?.action}
                    <ChevronRight className="ml-1 size-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Style display */}
            {project.style && (
              <div className="plate p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Palette className="size-4 text-accent" />
                  <h3 className="font-display text-lg font-semibold">Style</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {project.style.prompt}
                </p>
              </div>
            )}

            {/* Characters grid */}
            {project.characters.length > 0 && (
              <div>
                <h3 className="mb-4 font-display text-lg font-semibold">
                  Characters ({project.characters.length})
                </h3>
                <div className="grid gap-6 sm:grid-cols-2">
                  {project.characters.map((char, i) => (
                    <CharacterCard
                      key={char.id || i}
                      character={char}
                      portrait={project.portraits[i]}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Chapter + Illustration */}
            {project.chapter && (
              <div>
                <h3 className="mb-4 font-display text-lg font-semibold">
                  Chapter
                </h3>
                <ChapterCard
                  chapter={project.chapter}
                  illustration={project.illustration}
                />
              </div>
            )}
          </div>

          {/* Right column: Sidebar */}
          <aside className="space-y-6">
            {/* Book text preview */}
            <div className="plate p-5">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="size-4 text-accent" />
                <h4 className="font-display text-sm font-semibold">Book Text</h4>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground line-clamp-6 font-serif italic">
                {project.bookText.slice(0, 300)}
                {project.bookText.length > 300 && "…"}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {wordCount(project.bookText).toLocaleString()} words
              </p>
              {project.bookText.length > 300 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-auto p-0 text-xs text-accent"
                  onClick={() => setBookModalOpen(true)}
                >
                  Read full text →
                </Button>
              )}
            </div>
          </aside>
        </div>
      </main>

      {/* Book text modal */}
      <Dialog open={bookModalOpen} onOpenChange={setBookModalOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Book Text — {project.title}</DialogTitle>
            <DialogDescription>
              {wordCount(project.bookText).toLocaleString()} words ·{" "}
              {project.bookText.length.toLocaleString()} characters
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 whitespace-pre-wrap font-serif text-sm leading-relaxed text-muted-foreground">
            {project.bookText}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
