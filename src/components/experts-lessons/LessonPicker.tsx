import { useEffect, useRef } from "react";
import type { ExpertLesson } from "@/lib/expertLessons";

/** The lesson numbers in one row at the top of the page; on a phone the row scrolls sideways to the open lesson. */
export function LessonPicker({ lessons, currentId, onPick }: { lessons: ExpertLesson[]; currentId: string; onPick: (l: ExpertLesson) => void }) {
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => { active.current?.scrollIntoView({ block: "nearest", inline: "center" }); }, [currentId]);
  return (
    <nav aria-label="בחירת שיעור" className="mb-6 flex items-center gap-3">
      <span className="shrink-0 font-semibold text-primary">שיעור</span>
      <ul className="flex min-w-0 gap-2 overflow-x-auto p-1">
        {lessons.map((l) => {
          const open = l.id === currentId;
          return (
            <li key={l.id} className="shrink-0">
              <button
                ref={open ? active : undefined}
                type="button"
                title={l.title}
                aria-label={`שיעור ${l.lesson_number}: ${l.title}`}
                aria-current={open ? "page" : undefined}
                onClick={() => onPick(l)}
                className={`flex h-11 w-11 items-center justify-center rounded-full border text-lg font-semibold tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${open ? "border-primary bg-primary text-primary-foreground" : l.is_published ? "border-primary/25 text-primary hover:bg-primary/5" : "border-dashed border-primary/40 text-muted-foreground hover:bg-primary/5"}`}
              >
                {l.lesson_number}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
