import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Header } from "@/components/landing/Header";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { LessonPlayer } from "@/components/experts-lessons/LessonPlayer";
import { LessonPicker } from "@/components/experts-lessons/LessonPicker";
import { LessonEditor } from "@/components/experts-lessons/LessonEditor";
import { LessonExercises } from "@/components/experts-lessons/LessonExercises";
import { PracticeLayout } from "@/components/experts-lessons/PracticeLayout";
import { useExpertAccess } from "@/hooks/useExpertAccess";
import { EXERCISES_PATH, parsePractice, practiceTasks } from "@/lib/expertExercises";
import { EXPERTS_LESSONS_PATH, type ExpertLesson } from "@/lib/expertLessons";

const formatDate = (d: string) => d.split("-").reverse().map(Number).join(".");

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="font-display text-3xl text-primary">{title}</h1>
      <div className="mt-4 space-y-5 text-lg leading-relaxed">{children}</div>
    </div>
  );
}

/**
 * The recorded lessons of "המומחים", for enrolled members only. The page only asks; the row policies of
 * expert_lessons decide, so a visitor without an enrollment receives no lesson and no video address.
 */
export default function ExpertsLessons() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<ExpertLesson | "new" | null>(null);

  const { data, isLoading, isError, refetch } = useExpertAccess();

  const lessons = data?.lessons ?? [];
  const lesson = lessons.find((l) => String(l.lesson_number) === params.get("lesson")) ?? lessons[lessons.length - 1];
  const practice = practiceTasks(lesson?.practice);
  // the reviewer and a site without the exercises tables get the plain list
  const canAnswer = !!data?.exercisesReady && !data.reviewer;

  const open = (l: ExpertLesson) => {
    setParams({ lesson: String(l.lesson_number) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  let body: React.ReactNode;
  if (authLoading || (user && (isLoading || adminLoading))) {
    body = <p className="py-24 text-center text-muted-foreground">טוען את השיעורים...</p>;
  } else if (!user) {
    body = (
      <Notice title="השיעורים המוקלטים של המומחים">
        <p>הדף פתוח למי שנרשמו לתוכנית. הכניסה היא עם כתובת המייל שאיתה נרשמת.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link to="/auth?next=experts-lessons">כניסה</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/auth?mode=signup&next=experts-lessons">כניסה בפעם הראשונה</Link></Button>
        </div>
      </Notice>
    );
  } else if (isError) {
    body = (
      <Notice title="השיעורים לא נטענו">
        <p>משהו השתבש בדרך. אפשר לנסות שוב בעוד רגע.</p>
        <Button size="lg" onClick={() => refetch()}>לנסות שוב</Button>
      </Notice>
    );
  } else if (!data?.allowed) {
    body = (
      <Notice title="המייל הזה עוד לא רשום לתוכנית">
        <p>נכנסת עם <bdi className="font-semibold">{user.email}</bdi>. אם נרשמת לתוכנית עם כתובת אחרת, כדאי לצאת ולהיכנס איתה. אם זו הכתובת הנכונה, אפשר לכתוב לי ואפתח לך את הגישה.</p>
        <Button asChild size="lg" variant="outline"><Link to="/hamumchim">על תוכנית המומחים</Link></Button>
      </Notice>
    );
  } else {
    body = (
      <>
        {lesson && lessons.length > 1 && <LessonPicker lessons={lessons} currentId={lesson.id} onPick={open} />}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-semibold text-accent">תוכנית המומחים, השיעורים המוקלטים</p>
            {lesson ? (
              <>
                <h1 className="mt-1 text-balance font-display text-[26px] leading-tight text-primary sm:text-4xl">{lesson.title}</h1>
                <p className="mt-2 text-muted-foreground">
                  שיעור {lesson.lesson_number}{lesson.lesson_date && <>, <bdi>{formatDate(lesson.lesson_date)}</bdi></>}
                  {!lesson.is_published && " (טיוטה, לא גלוי לנרשמים)"}
                </p>
              </>
            ) : (
              <h1 className="mt-1 font-display text-3xl text-primary">השיעור הראשון יעלה לכאן בקרוב</h1>
            )}
          </div>
          {isAdmin && (
            <div className="flex gap-2">
              {lesson && <Button variant="outline" onClick={() => setEditing(lesson)}><Pencil className="ms-0 me-2 h-4 w-4" />עריכה</Button>}
              <Button onClick={() => setEditing("new")}><Plus className="me-2 h-4 w-4" />שיעור חדש</Button>
            </div>
          )}
        </div>

        {lesson && (
          <>
            <LessonPlayer key={`${lesson.id}-${lesson.video_url}`} lesson={lesson} />
            {lesson.summary && (
              <section className="mt-10 max-w-3xl border-t border-border pt-8">
                <h2 className="font-display text-2xl text-primary">על השיעור</h2>
                <p className="mt-3 text-lg leading-relaxed">{lesson.summary}</p>
              </section>
            )}
            {practice.length > 0 && (
              <section id="practice" className="mt-10 max-w-3xl scroll-mt-20">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-display text-2xl text-primary">התרגול לשבוע</h2>
                  {data.exercisesReady && (
                    <Link to={EXERCISES_PATH} className="py-2 font-semibold text-primary underline underline-offset-4">{data.reviewer ? "התרגילים של המשתתפים" : "כל התרגילים שלי"}</Link>
                  )}
                </div>
                {canAnswer && user ? (
                  <>
                    <p className="mb-6 mt-1 text-muted-foreground">רק צוות התוכנית רואה את מה שכתוב כאן, ורק אחרי השליחה. כותבים בלי שמות ופרטים מזהים של מטופלים.</p>
                    <LessonExercises key={lesson.id} lesson={lesson} userId={user.id} />
                  </>
                ) : (
                  <div className="mt-3">
                    <PracticeLayout
                      blocks={parsePractice(lesson.practice)}
                      renderTask={(t) => <li key={t} className="ms-5 list-disc py-1 text-lg leading-relaxed marker:text-accent">{t}</li>}
                    />
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {lessons.length > 1 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl text-primary">כל השיעורים</h2>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {lessons.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => open(l)}
                    aria-current={l.id === lesson?.id ? "page" : undefined}
                    className={`flex min-h-[60px] w-full items-center gap-4 px-2 py-3 text-right text-lg hover:bg-primary/5 ${l.id === lesson?.id ? "font-semibold text-primary" : ""}`}
                  >
                    <span className="w-8 shrink-0 text-center font-display text-2xl text-accent">{l.lesson_number}</span>
                    <span className="min-w-0 flex-1 leading-snug">{l.title}{!l.is_published && " (טיוטה)"}</span>
                    {l.lesson_date && <bdi className="shrink-0 text-base font-normal text-muted-foreground">{formatDate(l.lesson_date)}</bdi>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <SEOHead title="השיעורים המוקלטים | תוכנית המומחים עם אליענה שפירא" description="השיעורים המוקלטים של תוכנית המומחים, לנרשמים לתוכנית." canonicalUrl={EXPERTS_LESSONS_PATH} ogImage="/og-experts-lessons.jpg" noindex />
      <Header />
      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-24 sm:px-6">{body}</main>
      {editing && (
        <LessonEditor
          lesson={editing === "new" ? null : editing}
          nextNumber={(lessons[lessons.length - 1]?.lesson_number ?? 0) + 1}
          onClose={() => setEditing(null)}
          onSaved={async (id) => {
            setEditing(null);
            await queryClient.invalidateQueries({ queryKey: ["expert-lessons"] });
            const { data: saved } = await supabase.from("expert_lessons").select("lesson_number").eq("id", id).maybeSingle();
            if (saved) setParams({ lesson: String(saved.lesson_number) });
          }}
        />
      )}
    </div>
  );
}
