import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { BookOpen, Images, Sparkles } from "lucide-react";
import { AuthScreen } from "../components/studio/AuthScreen";
import { NewProjectDialog } from "../components/studio/NewProjectDialog";
import { ProjectCard } from "../components/studio/ProjectCard";
import { TopNav } from "../components/studio/TopNav";
import { Button } from "../components/ui/button";
import {
  createProject,
  hydrate,
  signIn,
  signOut,
  useStudio,
} from "../lib/studio-store";
import { projectStatus } from "../lib/studio-types";

const TITLE = "IllumiNarrative — AI Book Illustration Studio";
const DESCRIPTION =
  "Turn any manuscript into character portraits and chapter plates through a guided five-step illustration pipeline.";

export default function Home() {
  const { session, projects, hydrated } = useStudio();
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    hydrate();
  }, []);

  if (!hydrated) {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
  }

  if (!session) {
    return <AuthScreen onSignIn={signIn} />;
  }

  const completed = projects.filter((p) => projectStatus(p) === "Completed").length;
  const plates = projects.reduce(
    (n, p) =>
      n +
      p.portraits.filter((pt) => pt.status === "complete").length +
      (p.illustration?.status === "complete" ? 1 : 0),
    0,
  );

  return (
    <div className="min-h-screen bg-background">
      <TopNav session={session} onNewProject={() => setDialogOpen(true)} onSignOut={signOut} />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <header className="mb-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              The Library
            </p>
            <h1 className="font-display mt-2 text-4xl italic leading-tight sm:text-5xl">
              Good evening, {session.name.split(" ")[0]}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              {projects.length === 0
                ? "Nothing on the bench yet. Start with a manuscript."
                : `${projects.length} manuscript${projects.length === 1 ? "" : "s"} on the bench, ${completed} fully plated.`}
            </p>
          </div>
          <dl className="flex gap-3">
            <Stat icon={<BookOpen className="size-4" />} value={projects.length} label="Projects" />
            <Stat icon={<Images className="size-4" />} value={plates} label="Plates" />
            <Stat icon={<Sparkles className="size-4" />} value={completed} label="Finished" />
          </dl>
        </header>

        {projects.length === 0 ? (
          <div className="plate mx-auto flex max-w-xl flex-col items-center gap-4 px-8 py-16 text-center">
            <div className="grid size-14 place-items-center rounded-full border border-border bg-background">
              <BookOpen className="size-6 text-accent" />
            </div>
            <h2 className="font-display text-3xl italic">Your bench is empty</h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Upload a .txt manuscript or paste a few pages, and the studio will draw its
              characters and its first chapter plate.
            </p>
            <Button className="mt-2" onClick={() => setDialogOpen(true)}>
              Create your first project
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </main>

      <NewProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreate={async (title, text) => {
          const id = await createProject(title, text);
          if (id) {
            setDialogOpen(false);
            navigate(`/projects/${id}`);
          }
        }}
      />
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="plate min-w-24 px-4 py-3">
      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="font-display mt-1 text-3xl leading-none tabular-nums">{value}</dd>
    </div>
  );
}
