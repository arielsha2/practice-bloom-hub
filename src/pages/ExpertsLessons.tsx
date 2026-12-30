import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Header } from "@/components/landing/Header";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { LessonPlayer } from "@/components/experts-lessons/LessonPlayer";
import { LessonEditor } from "@/components/experts-lessons/LessonEditor";
import { EXPERTS_COURSE_KEY, EXPERTS_LESSONS_PATH, readChapters, type ExpertLesson } from "@/lib/expertLessons";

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

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["expert-lessons", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [access, lessons] = await Promise.all([
        supabase.rpc("is_enrolled_in_course", { _user_id: user!.id, _course_key: EXPERTS_COURSE_KEY }),
        supabase.from("expert_lessons").select("*").order("lesson_number", { ascending: true }),
      ]);
      if (access.error) throw access.error;
      if (lessons.error) throw lessons.error;
      return {
        allowed: access.data === true,
        lessons: lessons.data.map((l) => ({ ...l, chapters: readChapters(l.chapters) })) as ExpertLesson[],
      };
    },
  });

  const lessons = data?.lessons ?? [];
  const lesson = lessons.find((l) => String(l.lesson_number) === params.get("lesson")) ?? lessons[lessons.length - 1];
  const practice = lesson?.practice?.split("\n").map((s) => s.trim()).filter(Boolean) ?? [];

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
            {(lesson.summary || practice.length > 0) && (
              <div className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-2">
                {lesson.summary && (
                  <section>
                    <h2 className="font-display text-2xl text-primary">על השיעור</h2>
                    <p className="mt-3 text-lg leading-relaxed">{lesson.summary}</p>
                  </section>
                )}
                {practice.length > 0 && (
                  <section>
                    <h2 className="font-display text-2xl text-primary">התרגול לשבוע</h2>
                    <ul className="mt-3 list-disc space-y-2 ps-5 text-lg leading-relaxed marker:text-accent">
                      {practice.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  </section>
                )}
              </div>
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
      <SEOHead title="השיעורים המוקלטים | תוכנית המומחים" description="השיעורים המוקלטים של תוכנית המומחים, לנרשמים לתוכנית." canonicalUrl={EXPERTS_LESSONS_PATH} noindex />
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
