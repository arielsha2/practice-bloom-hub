import { useQuery } from "@tanstack/react-query";
import { ExerciseItem } from "./ExerciseItem";
import { fetchSubmissions, practiceTasks } from "@/lib/expertExercises";
import type { ExpertLesson } from "@/lib/expertLessons";

/** The tasks of a lesson with the member's own answers. Answers to a task that was reworded since stay in the list. */
export function LessonExercises({ lesson, userId }: { lesson: ExpertLesson; userId: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["expert-submissions", userId, lesson.id],
    queryFn: () => fetchSubmissions({ userId, lessonId: lesson.id }),
  });
  if (isLoading) return <p className="text-muted-foreground">טוען את התרגילים...</p>;
  if (isError || !data) return <p className="text-muted-foreground">התרגילים לא נטענו. אפשר לרענן את הדף ולנסות שוב.</p>;
  const tasks = practiceTasks(lesson.practice);
  const all = [...tasks, ...data.map((s) => s.task).filter((t) => !tasks.includes(t))];
  return (
    <ul>
      {all.map((task) => (
        <ExerciseItem key={`${lesson.id}|${task}`} userId={userId} lessonId={lesson.id} task={task} submission={data.find((s) => s.task === task)} />
      ))}
    </ul>
  );
}
