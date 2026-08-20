import { User } from "lucide-react";
import type { Character, Portrait } from "../../lib/studio-types";
import { cn } from "../../lib/utils";

interface CharacterCardProps {
  character: Character;
  portrait?: Portrait;
}

export function CharacterCard({ character, portrait }: CharacterCardProps) {
  const status = portrait?.status ?? "pending";
  const imageUrl = portrait?.imageUrl;

  return (
    <div className="plate overflow-hidden transition-all duration-300 hover:shadow-md">
      {/* Portrait area */}
      <div
        className={cn(
          "relative flex aspect-3/4 items-center justify-center overflow-hidden bg-muted/50",
          status === "running" && "animate-pulse"
        )}
      >
        {status === "complete" && imageUrl ? (
          <img
            src={imageUrl}
            alt={`Portrait of ${character.name}`}
            className="h-full w-full object-cover"
          />
        ) : status === "running" ? (
          <div className="flex flex-col items-center gap-3 text-center px-4">
            <div className="size-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            <span className="text-xs text-muted-foreground">
              Generating portrait for {character.name}…
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <User className="size-8" />
            <span className="text-xs">Not generated yet</span>
          </div>
        )}
      </div>

      {/* Info area */}
      <div className="space-y-1.5 p-4">
        <h4 className="font-display text-base font-semibold">{character.name}</h4>
        <p className="text-xs leading-relaxed text-muted-foreground line-clamp-3">
          {character.prompt}
        </p>
      </div>
    </div>
  );
}
