import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, FileText, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteExerciseFile, FILE_ACCEPT, fileProblem, MAX_FILES, openExerciseFile, saveSubmission, uploadExerciseFile,
  type ExerciseFile, type Submission,
} from "@/lib/expertExercises";

export function FileList({ files, onRemove }: { files: ExerciseFile[]; onRemove?: (f: ExerciseFile) => void }) {
  if (!files.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {files.map((f) => (
        <li key={f.path} className="flex max-w-full items-center rounded-full border border-border bg-background">
          <button type="button" onClick={() => openExerciseFile(f.path).catch(() => toast.error("הקובץ לא נפתח. אפשר לנסות שוב."))} className="flex min-h-[44px] min-w-0 items-center gap-2 px-4 text-primary hover:underline">
            <FileText className="h-4 w-4 shrink-0" /><bdi className="truncate">{f.name}</bdi>
          </button>
          {onRemove && (
            <button type="button" aria-label={`הסרת הקובץ ${f.name}`} onClick={() => onRemove(f)} className="flex h-11 w-10 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive">
              <X className="h-4 w-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function FeedbackNote({ body }: { body: string }) {
  return (
    <div className="mt-4 rounded-xl bg-primary/5 p-4">
      <p className="font-semibold text-primary">המשוב של אליענה</p>
      <p className="mt-1 whitespace-pre-wrap leading-relaxed">{body}</p>
    </div>
  );
}

interface Props { userId: string; lessonId: string; task: string; submission: Submission | undefined }

/** One task of the week: answer, files, send. Mount with a key of lesson + task. */
export function ExerciseItem({ userId, lessonId, task, submission }: Props) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(submission?.answer ?? "");
  const [saved, setSaved] = useState(submission?.answer ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sent = !!submission?.submitted_at;
  const files = submission?.files ?? [];
  const dirty = text !== saved;
  const key = { userId, lessonId, task };

  const save = async (fields: Parameters<typeof saveSubmission>[1]) => {
    await saveSubmission(key, fields);
    if (fields.answer !== undefined) setSaved(fields.answer);
    await queryClient.invalidateQueries({ queryKey: ["expert-submissions"] });
  };

  const run = async (work: () => Promise<void>, message: string) => {
    setBusy(true);
    setError("");
    try { await work(); } catch { setError(message); } finally { setBusy(false); }
  };

  // A draft is kept when leaving the box; an answer already sent changes only through the button
  const keepDraft = () => {
    if (dirty && !sent) save({ answer: text }).catch(() => setError("הטיוטה לא נשמרה. כדאי לבדוק את החיבור לאינטרנט."));
  };

  const send = () => {
    if (!text.trim() && !files.length) return setError("אפשר לכתוב תשובה או לצרף קובץ, ואז לשלוח.");
    return run(async () => {
      await save({ answer: text, submitted_at: new Date().toISOString() });
      toast.success("נשלח לאליענה");
    }, "השליחה לא הצליחה. התשובה עדיין כאן, אפשר לנסות שוב.");
  };

  const attach = (file: File | undefined) => {
    if (!file) return;
    const problem = fileProblem(file);
    if (problem) return setError(problem);
    return run(async () => {
      const uploaded = await uploadExerciseFile(userId, file);
      try {
        await save({ files: [...files, uploaded], ...(sent ? { submitted_at: new Date().toISOString() } : { answer: text }) });
      } catch (e) {
        await deleteExerciseFile(uploaded.path);
        throw e;
      }
    }, "הקובץ לא עלה. אפשר לנסות שוב.");
  };

  const removeFile = (f: ExerciseFile) =>
    run(async () => {
      await save({ files: files.filter((x) => x.path !== f.path) });
      await deleteExerciseFile(f.path);
    }, "הקובץ לא הוסר. אפשר לנסות שוב.");

  return (
    <li className="border-t border-border py-6 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${sent ? "border-primary bg-primary text-primary-foreground" : "border-primary/30"}`}>
          {sent && <Check className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold leading-snug">{task}</p>
          <Textarea aria-label={`התשובה שלך: ${task}`} className="mt-3 bg-background text-base leading-relaxed" rows={4} maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} onBlur={keepDraft} placeholder="המקום שלך לכתוב" />
          <FileList files={files} onRemove={busy ? undefined : removeFile} />
          {error && <p role="alert" className="mt-3 font-semibold text-destructive">{error}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={send} disabled={busy || (sent && !dirty)}>{sent ? (dirty ? "שליחת העדכון" : "נשלח") : "שליחה לאליענה"}</Button>
            {files.length < MAX_FILES && (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => input.current?.click()}><Paperclip className="me-2 h-4 w-4" />צירוף קובץ</Button>
            )}
            <input ref={input} type="file" accept={FILE_ACCEPT} className="hidden" onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
            {!sent && !dirty && submission && <span className="text-[15px] text-muted-foreground">הטיוטה נשמרה</span>}
            {sent && dirty && <span className="text-[15px] text-muted-foreground">יש שינויים שעוד לא נשלחו</span>}
          </div>
          {submission?.feedback && <FeedbackNote body={submission.feedback.body} />}
        </div>
      </div>
    </li>
  );
}
