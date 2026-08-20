import { STEPS, type StepId } from "../../lib/studio-types";
import { cn } from "../../lib/utils";

export function StepDots({ completed }: { completed: StepId[] }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${completed.length} of 5 steps complete`}>
      {STEPS.map((s) => (
        <span
          key={s.id}
          title={s.label}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors",
            completed.includes(s.id) ? "bg-accent" : "bg-border",
          )}
        />
      ))}
    </div>
  );
}
