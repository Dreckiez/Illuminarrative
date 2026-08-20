import { Check } from "lucide-react";
import { STEPS, type StepId } from "../../lib/studio-types";
import { cn } from "../../lib/utils";

interface PipelineStepperProps {
  completedSteps: StepId[];
  currentStep: StepId;
  runningStep: StepId | null;
}

export function PipelineStepper({ completedSteps, currentStep, runningStep }: PipelineStepperProps) {
  return (
    <div className="flex items-center gap-0" role="list" aria-label="Pipeline progress">
      {STEPS.map((step, i) => {
        const isDone = completedSteps.includes(step.id);
        const isCurrent = step.id === currentStep && !isDone;
        const isRunning = step.id === runningStep;

        return (
          <div key={step.id} className="flex items-center" role="listitem">
            {/* Step circle */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "grid size-9 place-items-center rounded-full text-sm font-bold transition-all duration-300",
                  isDone && "bg-foreground text-background",
                  isCurrent && !isRunning && "bg-accent text-white",
                  isRunning && "bg-accent text-white animate-pulse",
                  !isDone && !isCurrent && "bg-muted text-muted-foreground"
                )}
              >
                {isDone ? <Check className="size-4" /> : step.id}
              </div>
              <span
                className={cn(
                  "text-[11px] font-medium whitespace-nowrap",
                  isDone && "text-foreground",
                  isCurrent && "text-accent",
                  !isDone && !isCurrent && "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div
                className={cn(
                  "mx-1.5 h-0.5 w-6 sm:w-10 rounded-full transition-colors duration-300",
                  isDone ? "bg-foreground" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
