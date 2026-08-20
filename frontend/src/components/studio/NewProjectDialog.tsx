import { useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { cn } from "../../lib/utils";
import { wordCount } from "../../lib/studio-types";

const MAX_CHARS = 1000000; // ~250k tokens, well within Gemini 1.5 Flash's 1M token limit

export function NewProjectDialog({
  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: (title: string, text: string) => void | Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<{ title?: string | undefined; text?: string | undefined }>(
    {},
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    pendingText: string;
    pendingFileName: string | null;
    message: string;
  }>({ open: false, pendingText: "", pendingFileName: null, message: "" });

  function reset() {
    setTitle("");
    setText("");
    setFileName(null);
    setErrors({});
    setConfirmDialog({ open: false, pendingText: "", pendingFileName: null, message: "" });
  }

  function applyPendingContent() {
    setText(confirmDialog.pendingText);
    if (confirmDialog.pendingFileName) {
      setFileName(confirmDialog.pendingFileName);
      if (!title.trim()) setTitle(confirmDialog.pendingFileName.replace(/\.txt$/i, ""));
    }
    setErrors((e) => ({ ...e, text: undefined }));
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setErrors((e) => ({ ...e, text: "Only .txt manuscripts are supported." }));
      return;
    }
    
    const rawText = await file.text();
    const content = rawText.slice(0, MAX_CHARS);
    
    if (rawText.length > MAX_CHARS) {
      setConfirmDialog({
        open: true,
        pendingText: content,
        pendingFileName: file.name,
        message: "The uploaded file exceeds the 1,000,000 character limit and will be cut off. Do you want to continue?"
      });
      return;
    }
    
    setText(content);
    setFileName(file.name);
    setErrors((e) => ({ ...e, text: undefined }));
    if (!title.trim()) setTitle(file.name.replace(/\.txt$/i, ""));
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const pastedText = e.clipboardData.getData("text");
    if (text.length + pastedText.length > MAX_CHARS) {
      e.preventDefault();
      setConfirmDialog({
        open: true,
        pendingText: (text + pastedText).slice(0, MAX_CHARS),
        pendingFileName: fileName,
        message: "The pasted text exceeds the 1,000,000 character limit and will be cut off. Do you want to continue?"
      });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: { title?: string; text?: string } = {};
    if (!title.trim()) next.title = "A project title is required.";
    if (title.trim().length > 120) next.title = "Keep the title under 120 characters.";
    if (text.trim().length < 40)
      next.text = "Paste or upload the book text (at least 40 characters).";
    setErrors(next);
    if (Object.keys(next).length) return;
    await onCreate(title.trim(), text.trim());
    // reset() is called automatically via onOpenChange when dialog closes
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) reset();
          onOpenChange(v);
        }}
      >
        <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl italic">New project</DialogTitle>
            <DialogDescription>
              Give the manuscript a name, then upload or paste its text.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
            <div className="space-y-2">
              <Label htmlFor="project-title">Project title</Label>
              <Input
                id="project-title"
                value={title}
                maxLength={120}
                placeholder="The Alchemist's Burden"
                onChange={(e) => setTitle(e.target.value)}
                aria-invalid={!!errors.title}
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="book-text">Book text</Label>
                {fileName && (
                  <button
                    type="button"
                    onClick={() => {
                      setFileName(null);
                      setText("");
                    }}
                    className="text-xs text-destructive hover:underline"
                  >
                    Remove uploaded file
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void readFile(e.dataTransfer.files[0]);
                }}
                className={cn(
                  "flex w-full flex-col cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-card px-6 py-8 text-center transition-colors",
                  dragging && "border-accent bg-accent/5",
                )}
              >
                <Upload className="size-5 text-muted-foreground" />
                <span className="text-sm font-medium">
                  Drop a .txt file here, or click to browse
                </span>
                {fileName && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-accent">
                    <FileText className="size-3.5" />
                    {fileName}
                  </span>
                )}
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".txt,text/plain"
                className="hidden"
                onChange={(e) => void readFile(e.target.files?.[0])}
              />

              <Textarea
                id="book-text"
                value={text}
                maxLength={MAX_CHARS}
                rows={10}
                placeholder="…or paste the manuscript directly."
                onChange={(e) => setText(e.target.value)}
                onPaste={handlePaste}
                aria-invalid={!!errors.text}
                className="min-h-48 resize-y bg-card font-serif text-base leading-relaxed"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{errors.text && <span className="text-destructive">{errors.text}</span>}</span>
                <span className="tabular-nums">
                  {wordCount(text).toLocaleString()} words ·{" "}
                  {text.length.toLocaleString()}/{MAX_CHARS.toLocaleString()} characters
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <Button type="button" variant="ghost" onClick={() => { reset(); onOpenChange(false); }}>
                Cancel
              </Button>
              <Button type="submit">Create project</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDialog.open} onOpenChange={(v) => !v && setConfirmDialog((p) => ({ ...p, open: false }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Character Limit Exceeded</DialogTitle>
            <DialogDescription className="py-4">
              {confirmDialog.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDialog((p) => ({ ...p, open: false }))}>
              Cancel
            </Button>
            <Button variant="default" onClick={applyPendingContent}>
              Yes, cut off the text
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
