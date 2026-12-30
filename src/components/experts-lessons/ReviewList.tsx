import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileList } from "./ExerciseItem";
import { awaitsFeedback, fetchSubmissions, type Submission } from "@/lib/expertExercises";
import type { ExpertLesson } from "@/lib/expertLessons";

function ReviewCard({ s, name, lesson }: { s: Submission; name: string; lesson: ExpertLesson | undefined }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState(s.feedback?.body ?? "");
  const [saving, setSaving] = useState(false);
  const waiting = awaitsFeedback(s);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("expert_feedback").upsert({ submission_id: s.id, body: body.trim(), updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error("המשוב לא נשמר. אפשר לנסות שוב."); return; }
    toast.success("המשוב נשלח");
    await queryClient.invalidateQueries({ queryKey: ["expert-submissions"] });
  };

  return (
    <li className="border-t border-border py-7 first:border-t-0">
      <p className="text-[15px] text-muted-foreground">
        <span className="font-semibold text-primary">{name}</span>, שיעור {lesson?.lesson_number ?? ""}, <bdi>{new Date(s.submitted_at!).toLocaleDateString("he-IL")}</bdi>
        {waiting && <span className="ms-3 rounded-full bg-accent/15 px-3 py-1 font-semibold text-primary">{s.feedback ? "עודכן אחרי המשוב" : "מחכה למשוב"}</span>}
      </p>
      <h2 className="mt-2 text-lg font-semibold leading-snug">{s.task}</h2>
      {s.answer && <p className="mt-3 whitespace-pre-wrap break-words text-lg leading-relaxed">{s.answer}</p>}
      <FileList files={s.files} />
      <Textarea aria-label={`משוב ל${name}`} className="mt-4 bg-background text-base leading-relaxed" rows={3} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="המשוב שלך" />
      <Button type="button" className="mt-3" onClick={save} disabled={saving || !body.trim() || (body === s.feedback?.body && !waiting)}>{s.feedback ? "עדכון המשוב" : "שליחת המשוב"}</Button>
    </li>
  );
}

/** The reviewer's screen: everything that was sent, waiting ones first. */
export function ReviewList({ lessons }: { lessons: ExpertLesson[] }) {
  const [person, setPerson] = useState("");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["expert-submissions", "review"],
    queryFn: async () => {
      const list = (await fetchSubmissions({})).filter((s) => s.submitted_at);
      const ids = [...new Set(list.map((s) => s.user_id))];
      const names = new Map<string, string>();
      if (ids.length) {
        const { data: profiles } = await supabase.from("profiles").select("id, display_name, email").in("id", ids);
        profiles?.forEach((p) => names.set(p.id, p.display_name || p.email || ""));
      }
      return { list, people: ids.map((id) => ({ id, name: names.get(id) || "משתתף ללא שם" })) };
    },
  });
  if (isLoading) return <p className="py-10 text-muted-foreground">טוען את התרגילים...</p>;
  if (isError || !data) return <p className="py-10">התרגילים לא נטענו. אפשר לרענן את הדף ולנסות שוב.</p>;
  const shown = data.list
    .filter((s) => !person || s.user_id === person)
    .sort((a, b) => Number(awaitsFeedback(b)) - Number(awaitsFeedback(a)) || b.submitted_at!.localeCompare(a.submitted_at!));
  const waiting = data.list.filter(awaitsFeedback).length;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg">{!data.list.length ? "עוד לא נשלחו תרגילים." : waiting ? <>מחכים למשוב: <strong>{waiting}</strong></> : "כל התרגילים קיבלו משוב."}</p>
        {data.people.length > 1 && (
          <select aria-label="סינון לפי משתתף" value={person} onChange={(e) => setPerson(e.target.value)} className="min-h-[44px] rounded-lg border border-border bg-background px-3 text-base">
            <option value="">כל המשתתפים</option>
            {data.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
      </div>
      <ul>
        {shown.map((s) => (
          <ReviewCard key={s.id} s={s} name={data.people.find((p) => p.id === s.user_id)!.name} lesson={lessons.find((l) => l.id === s.lesson_id)} />
        ))}
      </ul>
    </>
  );
}
