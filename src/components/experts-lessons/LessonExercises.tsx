import { useQuery } from "@tanstack/react-query";
import { ExerciseItem } from "./ExerciseItem";
import { PracticeLayout } from "./PracticeLayout";
import { fetchSubmissions, parsePractice, practiceTasks } from "@/lib/expertExercises";
import type { ExpertLesson } from "@/lib/expertLessons";

/** The tasks of a lesson with the member's own answers. Answers to a task that was reworded since stay in the list. */
export function LessonExercises({ lesson, userId }: { lesson: ExpertLesson; userId: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["expert-submissions", userId, lesson.id],
    queryFn: () => fetchSubmissions({ userId, lessonId: lesson.id }),
  });
  if (isLoading) return <p className="text-muted-foreground">טוען את התרגילים...</p>;
  if (isError || !data) return <p className="text-muted-foreground">התרגילים לא נטענו. אפשר לרענן את הדף ולנסות שוב.</p>;
  const blocks = parsePractice(lesson.practice);
  const tasks = practiceTasks(lesson.practice);
  const earlier = data.map((s) => s.task).filter((t) => !tasks.includes(t));
  if (earlier.length) {
    // without a title of its own, an old answer would look like part of the last exercise
    if (blocks.some((b) => b.kind !== "task")) blocks.push({ kind: "title", text: "תשובות שכתבת לניסוח קודם של התרגול" });
    earlier.forEach((text) => blocks.push({ kind: "task", text }));
  }
  return (
    <PracticeLayout
      blocks={blocks}
      renderTask={(task) => (
        <ExerciseItem key={`${lesson.id}|${task}`} userId={userId} lessonId={lesson.id} task={task} submission={data.find((s) => s.task === task)} />
      )}
    />
  );
}
