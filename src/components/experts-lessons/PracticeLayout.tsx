import type { ReactNode } from "react";
import type { PracticeBlock } from "@/lib/expertExercises";

/** The practice of a lesson in order: titles, explanations, and each run of tasks as one list. `renderTask` returns an <li>. */
export function PracticeLayout({ blocks, renderTask }: { blocks: PracticeBlock[]; renderTask: (task: string) => ReactNode }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const { kind, text } = blocks[i];
    if (kind === "task") {
      const from = i;
      while (blocks[i + 1]?.kind === "task") i++;
      out.push(<ul key={`tasks-${text}`} className="mt-5">{blocks.slice(from, i + 1).map((b) => renderTask(b.text))}</ul>);
    } else if (kind === "title") {
      out.push(<h3 key={i} className="mt-12 rounded-xl bg-primary/5 px-4 py-3 font-display text-xl leading-snug text-primary first:mt-0 sm:text-2xl">{text}</h3>);
    } else if (kind === "subtitle") {
      out.push(<h4 key={i} className="mt-8 text-xl font-bold leading-snug text-primary">{text}</h4>);
    } else if (text.startsWith("•")) {
      out.push(<p key={i} className="mt-1 flex gap-2 text-lg leading-relaxed"><span aria-hidden="true" className="text-accent">•</span><span>{text.slice(1).trim()}</span></p>);
    } else {
      out.push(<p key={i} className="mt-3 text-lg leading-relaxed">{text}</p>);
    }
  }
  return <div>{out}</div>;
}
