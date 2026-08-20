import { Link } from "react-router-dom";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { Button } from "../../components/ui/button";
import { StepDots } from "./StepDots";
import { cn } from "../../lib/utils";
import { STEPS, formatDate, projectStatus, wordCount, type Project } from "../../lib/studio-types";

const statusTone: Record<string, string> = {
  Draft: "border-border bg-muted text-muted-foreground",
  "In Progress": "border-accent/25 bg-accent/10 text-accent",
  Completed: "border-success/25 bg-success/10 text-success",
};

export function ProjectCard({ project }: { project: Project }) {
  const status = projectStatus(project);
  const currentLabel = STEPS.find((s) => s.id === project.currentStep)?.label ?? "Style";

  return (
    <article className="plate flex flex-col gap-5 p-6 transition-shadow hover:shadow-rail">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span
            className={cn(
              "inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest",
              statusTone[status],
            )}
          >
            {status}
          </span>
          <h3 className="font-display mt-2 truncate text-2xl leading-tight">{project.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDate(project.createdAt)} · {wordCount(project.bookText).toLocaleString()} words
          </p>
        </div>
        <span className="shrink-0 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium tabular-nums text-muted-foreground">
          {project.completedSteps.length}/5
        </span>
      </div>

      <div className="space-y-2">
        <StepDots completed={project.completedSteps} />
        <p className="text-[11px] text-muted-foreground">
          {status === "Completed" ? "All five plates delivered" : `Next: ${currentLabel}`}
        </p>
      </div>

      {project.error && (
        <p className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <TriangleAlert className="mt-px size-3.5 shrink-0" />
          <span className="line-clamp-2">{project.error.message}</span>
        </p>
      )}

      <Button asChild variant="outline" className="mt-auto w-full">
        <Link to={`/projects/${project.id}`}>
          Open project
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </article>
  );
}
