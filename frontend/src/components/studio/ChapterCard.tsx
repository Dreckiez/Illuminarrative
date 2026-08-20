import { ImageIcon } from "lucide-react";
import type { Chapter, Illustration } from "../../lib/studio-types";
import { cn } from "../../lib/utils";

interface ChapterCardProps {
  chapter: Chapter;
  illustration?: Illustration;
}

export function ChapterCard({ chapter, illustration }: ChapterCardProps) {
  const status = illustration?.status ?? "pending";
  const imageUrl = illustration?.imageUrl;

  return (
    <div className="plate overflow-hidden transition-all duration-300 hover:shadow-md">
      {/* Illustration area */}
      <div
        className={cn(
          "relative flex aspect-video items-center justify-center overflow-hidden bg-muted/50",
          status === "running" && "animate-pulse"
        )}
      >
        {status === "complete" && imageUrl ? (
          <img
            src={imageUrl}
            alt={`Illustration for ${chapter.title}`}
            className="h-full w-full object-cover"
          />
        ) : status === "running" ? (
          <div className="flex flex-col items-center gap-3 text-center px-4">
            <div className="size-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            <span className="text-xs text-muted-foreground">
              Generating illustration…
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="size-8" />
            <span className="text-xs">Not generated yet</span>
          </div>
        )}
      </div>

      {/* Info area */}
      <div className="space-y-1.5 p-4">
        <h4 className="font-display text-base font-semibold">{chapter.title}</h4>
        <p className="text-xs leading-relaxed text-muted-foreground line-clamp-4">
          {chapter.prompt}
        </p>
      </div>
    </div>
  );
}
