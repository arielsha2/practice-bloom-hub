import { supabase } from "@/integrations/supabase/client";

export const EXERCISES_PATH = "/hamumchim/exercises";
const BUCKET = "expert-exercises";
export const MAX_FILES = 5;
export const FILE_ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp";
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface ExerciseFile { path: string; name: string; size: number }
export interface Feedback { body: string; updated_at: string }
export interface Submission {
  id: string;
  user_id: string;
  lesson_id: string;
  task: string;
  answer: string;
  files: ExerciseFile[];
  submitted_at: string | null;
  feedback: Feedback | null;
}

export interface PracticeBlock { kind: "title" | "subtitle" | "text" | "task"; text: string }

/**
 * The practice field, line by line: "# " a title, "## " a subtitle, "> " an explanation, anything else a task with an
 * answer box. A task's wording is the key its answers are saved under, so the same task twice counts once.
 */
export function parsePractice(practice: string | null | undefined): PracticeBlock[] {
  const seen = new Set<string>();
  const blocks: PracticeBlock[] = [];
  for (const line of (practice ?? "").split("\n").map((s) => s.trim()).filter(Boolean)) {
    const m = /^(##|#|>)\s*(.*)$/.exec(line);
    if (m) {
      if (m[2]) blocks.push({ kind: m[1] === "#" ? "title" : m[1] === "##" ? "subtitle" : "text", text: m[2] });
      continue;
    }
    const task = line.slice(0, 600);
    if (!seen.has(task)) blocks.push({ kind: "task", text: task });
    seen.add(task);
  }
  return blocks;
}

export const practiceTasks = (practice: string | null | undefined) =>
  parsePractice(practice).filter((b) => b.kind === "task").map((b) => b.text);

/** Sent, and no feedback written since it was last sent. */
export const awaitsFeedback = (s: Submission) =>
  !!s.submitted_at && (!s.feedback || new Date(s.feedback.updated_at) < new Date(s.submitted_at));

/** Row policies decide what comes back: a member gets their own, the reviewer everything that was sent. */
export async function fetchSubmissions(filter: { userId?: string; lessonId?: string }): Promise<Submission[]> {
  let q = supabase.from("expert_submissions").select("*").order("created_at");
  if (filter.userId) q = q.eq("user_id", filter.userId);
  if (filter.lessonId) q = q.eq("lesson_id", filter.lessonId);
  const { data, error } = await q;
  if (error) throw error;
  if (!data.length) return [];
  const fb = await supabase.from("expert_feedback").select("*").in("submission_id", data.map((s) => s.id));
  if (fb.error) throw fb.error;
  const bySubmission = new Map(fb.data.map((f) => [f.submission_id, f]));
  return data.map((s) => ({
    ...s,
    files: Array.isArray(s.files) ? (s.files as unknown as ExerciseFile[]) : [],
    feedback: bySubmission.get(s.id) ?? null,
  }));
}

/** Only the given fields are written, so saving a draft can never undo a "sent". */
export async function saveSubmission(
  key: { userId: string; lessonId: string; task: string },
  fields: { answer?: string; files?: ExerciseFile[]; submitted_at?: string },
) {
  const { files, ...rest } = fields;
  const { error } = await supabase.from("expert_submissions").upsert(
    {
      user_id: key.userId,
      lesson_id: key.lessonId,
      task: key.task,
      ...rest,
      ...(files ? { files: files.map((f) => ({ path: f.path, name: f.name, size: f.size })) } : {}),
    },
    { onConflict: "user_id,lesson_id,task" },
  );
  if (error) throw error;
}

/** Returns a message for the member when the file does not fit. */
export function fileProblem(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!TYPES[ext]) return "אפשר לצרף PDF, Word או תמונה (JPG, PNG). סרטון עדיף להדביק כקישור בתוך התשובה.";
  if (file.size > 10 * 1024 * 1024) return "הקובץ גדול מדי. אפשר לצרף קובץ של עד 10 מגה.";
  return null;
}

export async function uploadExerciseFile(userId: string, file: File): Promise<ExerciseFile> {
  const ext = file.name.split(".").pop()!.toLowerCase();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: TYPES[ext] });
  if (error) throw error;
  return { path, name: file.name.slice(0, 200), size: file.size };
}

export const deleteExerciseFile = (path: string) => supabase.storage.from(BUCKET).remove([path]);

export async function openExerciseFile(path: string) {
  // the window opens inside the click, before the wait, or phones block it
  const w = window.open("", "_blank");
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
  if (error || !data) { w?.close(); throw error ?? new Error("no url"); }
  if (w) { w.opener = null; w.location.href = data.signedUrl; } else window.location.href = data.signedUrl;
}
