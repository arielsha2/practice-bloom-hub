import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Header } from "@/components/landing/Header";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { FeedbackNote, FileList } from "@/components/experts-lessons/ExerciseItem";
import { ReviewList } from "@/components/experts-lessons/ReviewList";
import { useExpertAccess } from "@/hooks/useExpertAccess";
import { EXERCISES_PATH, fetchSubmissions } from "@/lib/expertExercises";
import { EXPERTS_LESSONS_PATH, type ExpertLesson } from "@/lib/expertLessons";

function MyExercises({ userId, lessons }: { userId: string; lessons: ExpertLesson[] }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["expert-submissions", userId, "all"],
    queryFn: () => fetchSubmissions({ userId }),
  });
  if (isLoading) return <p className="py-10 text-muted-foreground">טוען את התרגילים...</p>;
  if (isError || !data) return <p className="py-10">התרגילים לא נטענו. אפשר לרענן את הדף ולנסות שוב.</p>;
  const written = data.filter((s) => s.answer.trim() || s.files.length);
  if (!written.length) {
    return (
      <div className="py-10">
        <p className="text-lg">כאן יצטבר כל מה שכתבת לאורך התוכנית. מתחילים מהתרגול של השיעור האחרון.</p>
        <Button asChild className="mt-5"><Link to={EXPERTS_LESSONS_PATH}>לשיעור האחרון</Link></Button>
      </div>
    );
  }
  return (
    <>
      {lessons.filter((l) => written.some((s) => s.lesson_id === l.id)).map((l) => (
        <section key={l.id} className="border-t border-border py-8 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl text-primary">שיעור {l.lesson_number}: {l.title}</h2>
            <Link to={`${EXPERTS_LESSONS_PATH}?lesson=${l.lesson_number}#practice`} className="py-2 font-semibold text-primary underline underline-offset-4">לעריכה בדף השיעור</Link>
          </div>
          {written.filter((s) => s.lesson_id === l.id).map((s) => (
            <article key={s.id} className="mt-6">
              <h3 className="text-lg font-semibold leading-snug">{s.task}</h3>
              <p className="text-[15px] text-muted-foreground">{s.submitted_at ? "נשלח לאליענה" : "טיוטה, עוד לא נשלח"}</p>
              {s.answer && <p className="mt-2 whitespace-pre-wrap break-words text-lg leading-relaxed">{s.answer}</p>}
              <FileList files={s.files} />
              {s.feedback && <FeedbackNote body={s.feedback.body} />}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}

/** "התרגילים שלי" for a member; everything that was sent, with a feedback box, for the reviewer. */
export default function ExpertsExercises() {
  const { user, loading } = useAuth();
  const { data, isLoading, isError } = useExpertAccess();
  // sign-in, "not enrolled" and load errors are all explained on the lessons page
  if (!loading && (!user || isError || (data && !data.allowed))) return <Navigate to={EXPERTS_LESSONS_PATH} replace />;
  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <SEOHead title="התרגילים | תוכנית המומחים" description="התרגילים האישיים בתוכנית המומחים, לנרשמים לתוכנית." canonicalUrl={EXERCISES_PATH} noindex />
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 pb-20 pt-24 sm:px-6">
        <Link to={EXPERTS_LESSONS_PATH} className="inline-block py-2 font-semibold text-accent underline underline-offset-4">חזרה לשיעורים</Link>
        {loading || isLoading || !data || !user ? (
          <p className="py-10 text-muted-foreground">טוען...</p>
        ) : (
          <>
            <h1 className="mb-8 mt-1 font-display text-3xl text-primary sm:text-4xl">{data.reviewer ? "התרגילים של המשתתפים" : "התרגילים שלי"}</h1>
            {data.reviewer ? <ReviewList lessons={data.lessons} /> : <MyExercises userId={user.id} lessons={data.lessons} />}
          </>
        )}
      </main>
    </div>
  );
}
