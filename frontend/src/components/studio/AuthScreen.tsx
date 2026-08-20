import { useState } from "react";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Please enter your full name." })
    .max(80, { message: "Name must be under 80 characters." }),
  email: z
    .string()
    .trim()
    .email({ message: "Enter a valid email address." })
    .max(255, { message: "Email must be under 255 characters." }),
});

export function AuthScreen({ onSignIn }: { onSignIn: (name: string, email: string) => Promise<void> | void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string | undefined; email?: string | undefined }>({});
  const [rootError, setRootError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setRootError("");
    const parsed = schema.safeParse({ name, email });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors({ name: flat.name?.[0], email: flat.email?.[0] });
      return;
    }
    setErrors({});
    try {
      await onSignIn(parsed.data.name, parsed.data.email);
    } catch (err: any) {
      setRootError(err.message);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            Illustration Studio
          </p>
          <h1 className="font-display mt-3 text-5xl italic leading-none">IllumiNarrative</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Turn a manuscript into character portraits and chapter plates, one considered step
            at a time.
          </p>
        </div>

        <form onSubmit={submit} className="plate space-y-5 p-6 sm:p-8" noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              value={name}
              maxLength={80}
              placeholder="Arthur Quill"
              onChange={(e) => setName(e.target.value)}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              maxLength={255}
              placeholder="arthur.quill@press.com"
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!errors.email}
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>

          {rootError && (
            <p className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive text-center">
              {rootError}
            </p>
          )}
          <Button type="submit" className="h-11 w-full">
            Enter the studio
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            No password required — your email loads your library.
          </p>
        </form>
      </div>
    </main>
  );
}
