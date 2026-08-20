import { Link } from "react-router-dom";
import { LogOut, PenLine } from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Session } from "../../lib/studio-types";

export function TopNav({
  session,
  onNewProject,
  onSignOut,
}: {
  session: Session;
  onNewProject: () => void;
  onSignOut: () => void;
}) {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link to="/" className="font-display shrink-0 text-2xl italic tracking-tight">
            IllumiNarrative
          </Link>
          <span className="hidden h-4 w-px shrink-0 bg-border sm:block" />
          <span className="hidden truncate text-xs font-medium text-muted-foreground sm:block">
            {session.name} · {session.email}
          </span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="sm" onClick={onSignOut} className="text-muted-foreground">
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
          <Button size="sm" onClick={onNewProject} className="rounded-full">
            <PenLine className="size-4" />
            New Project
          </Button>
        </div>
      </div>
    </nav>
  );
}
