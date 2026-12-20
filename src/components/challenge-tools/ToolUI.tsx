import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Download, Image as ImageIcon, Sparkles, Wand2 } from "lucide-react";

// Shared pieces of the challenge tools: the guided one-question-at-a-time flow, the scaled document
// preview, the download buttons. Used by the preview page and by the real tool pages.

export const SERIF = "'Frank Ruhl Libre', 'Miriam Libre', serif";

export interface QDef {
  label: string;
  hint: string;
  sample?: string;
  before?: ReactNode; // an instruction that comes BEFORE the question
  example?: string; // a concrete example, so the question is not too general
  // A short "make it something one can picture" nudge: a general phrase next to the concrete version of it.
  concrete?: { prompt: string; vague: string; vivid: string };
  custom?: ReactNode; // replaces the text box (e.g. marking words)
}

const REFLECT_WAIT_MS = 9000;

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

// Scales a fixed-size document to the width available, so a real A4 page can be previewed.
export function ScaledBox({ baseWidth, baseHeight, children }: { baseWidth: number; baseHeight: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / baseWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [baseWidth]);
  return (
    <div ref={ref} style={{ width: "100%", height: baseHeight * scale, position: "relative", overflow: "hidden" }}>
      <div style={{ width: baseWidth, height: baseHeight, transform: `scale(${scale})`, transformOrigin: "top right", position: "absolute", top: 0, right: 0 }}>
        {children}
      </div>
    </div>
  );
}

export function NeriLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <img src="/images/neri-avatar.png" alt="" className="h-9 w-9 shrink-0 rounded-full border border-mentor-border object-cover" />
      <p className="pt-1.5 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </div>
  );
}

// Neri speaking: her avatar and her words in a speech bubble, so the tool reads as a conversation with her.
export function NeriBubble({ children, name = true }: { children: ReactNode; name?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <img src="/images/neri-avatar.png" alt="נרי" className="h-12 w-12 shrink-0 rounded-full border-2 border-mentor-accent/40 object-cover shadow-sm" />
      <div className="min-w-0 flex-1">
        {name && <p className="mb-1 text-xs font-semibold text-primary">נרי</p>}
        <div className="rounded-2xl rounded-tr-sm border border-mentor-border bg-card p-4 leading-relaxed shadow-sm">{children}</div>
      </div>
    </div>
  );
}

export function Chips<T extends string>({ value, options, onChange }: { value: T | null; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
            value === o.id ? "border-primary bg-primary text-primary-foreground" : "border-mentor-border bg-card hover:bg-mentor-surface"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// One question at a time, a short reaction between them, then a "writing it up" beat.
export function Guided({
  eyebrow,
  title,
  intro,
  questions,
  reactions,
  answers,
  setAnswers,
  canStart,
  gate,
  writingText,
  finishLabel,
  onFinish,
  showSamples = true,
  reflect,
  reflectRounds = 1,
  maxFollowUps = Infinity,
  conversational = false,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  questions: QDef[];
  reactions: string[];
  answers: string[];
  setAnswers: (a: string[]) => void;
  canStart: boolean;
  gate: ReactNode;
  writingText: string;
  finishLabel: string;
  // May be async: while it runs the "writing" screen stays. Returning false (or throwing) brings the therapist back to the last question.
  onFinish: () => void | boolean | number | Promise<void | boolean | number>;
  showSamples?: boolean;
  // Neri is present from the first screen: the opening and each question's lead-in are her speech bubbles.
  conversational?: boolean;
  // Optional: Neri's one-sentence mirror of each answer, shown above the next question instead of the fixed
  // reaction, and at most one follow-up question per step (the therapist then adds to the same answer). Null, an
  // error or a slow reply (over REFLECT_WAIT_MS) falls back to the fixed reaction, so the flow never stalls.
  // Pass round (0-based) and the previous follow-up to the reflection, so Neri can look again at an answer the
  // therapist added to.
  reflect?: (i: number, answers: string[], round: number, prevFollowUps: string[]) => Promise<{ mirror?: string; followUp?: string } | null>;
  // How many times Neri may look at the same answer (each look may end in one sharpening question). After the last
  // look, or when the therapist clicks on without changing the answer, the flow moves on.
  reflectRounds?: number;
  // How many sharpening questions in the whole exercise at most, so Neri never feels like she will not let go.
  maxFollowUps?: number;
}) {
  const [i, setI] = useState(-1);
  const [nudged, setNudged] = useState(false);
  const [writing, setWriting] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [mirrors, setMirrors] = useState<Record<number, string>>({});
  const [followUps, setFollowUps] = useState<Record<number, string>>({});
  const reflected = useRef<Map<number, { rounds: number; text: string; asked: string[] }>>(new Map());
  // The "add to your answer, or click on" hint is shown with the first sharpening only, not every time.
  const [hintShown, setHintShown] = useState<number | null>(null);
  const followUpCount = useRef(0);

  const finish = async () => {
    setWriting(true);
    const minimum = new Promise((resolve) => setTimeout(resolve, 1200));
    let ok: void | boolean | number = true;
    try {
      ok = await onFinish();
    } catch {
      ok = false;
    }
    await minimum;
    if (ok === false) setWriting(false);
    // A number: the question that still needs a few more words; the therapist goes straight back to it.
    if (typeof ok === "number" && ok >= 0 && ok < questions.length) {
      setWriting(false);
      setI(ok);
      setNudged(true);
    }
  };

  const advance = () => {
    if (i === questions.length - 1) {
      void finish();
    } else setI(i + 1);
  };

  // Back to the previous question (or, from the first, to the opening screen). The answers are kept; the step
  // being returned to gets a fresh reflection if the answer changes, so Neri never mirrors an old answer.
  const back = () => {
    setNudged(false);
    const prev = i - 1;
    if (prev >= 0) {
      reflected.current.delete(prev);
      setMirrors((m) => {
        const rest = { ...m };
        delete rest[prev];
        return rest;
      });
      setFollowUps((m) => {
        const rest = { ...m };
        delete rest[prev];
        return rest;
      });
    }
    setI(prev);
  };

  const next = async () => {
    const q = questions[i];
    const a = answers[i] ?? "";
    if (!q.custom && wordCount(a) < 7 && !nudged) {
      setNudged(true);
      return;
    }
    setNudged(false);
    const seen = reflected.current.get(i);
    const changed = !seen || seen.text.trim() !== a.trim();
    if (reflect && !q.custom && (seen?.rounds ?? 0) < reflectRounds && changed) {
      const round = seen?.rounds ?? 0;
      const asked = seen?.asked ?? [];
      reflected.current.set(i, { rounds: round + 1, text: a, asked });
      setThinking(true);
      const step = i;
      let r: { mirror?: string; followUp?: string } | null = null;
      try {
        r = await Promise.race([reflect(step, answers, round, asked), new Promise<null>((res) => setTimeout(() => res(null), REFLECT_WAIT_MS))]);
      } catch {
        r = null;
      }
      setThinking(false);
      if (r?.mirror) setMirrors((m) => ({ ...m, [step]: r!.mirror! }));
      if (r?.followUp && followUpCount.current < maxFollowUps) {
        followUpCount.current += 1;
        reflected.current.get(step)?.asked.push(r.followUp);
        setHintShown((h) => (h === null ? step * 10 + round : h));
        setFollowUps((m) => ({ ...m, [step]: r!.followUp! }));
        return; // stay: the therapist adds to the same answer, and Neri looks again (up to reflectRounds)
      }
      setFollowUps((m) => {
        const rest = { ...m };
        delete rest[step];
        return rest;
      });
    }
    advance();
  };

  if (writing) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Sparkles className="h-8 w-8 animate-pulse text-mentor-accent" />
        <p className="text-lg" style={{ fontFamily: SERIF }}>
          {writingText}
        </p>
        <p className="text-sm text-muted-foreground">זה לוקח כמה שניות.</p>
      </div>
    );
  }

  if (i < 0) {
    return (
      <div className={`mx-auto space-y-6 py-6 ${conversational ? "max-w-2xl" : "max-w-xl"}`}>
        <div className={conversational ? "text-center" : ""}>
          <p className="section-eyebrow">{eyebrow}</p>
          <h2 className={`mt-2 leading-tight text-primary ${conversational ? "text-4xl sm:text-5xl" : "text-3xl"}`} style={{ fontFamily: SERIF }}>
            {title}
          </h2>
          {!conversational &&
            (typeof intro === "string" ? <p className="mt-3 leading-relaxed text-muted-foreground">{intro}</p> : <div className="mt-3">{intro}</div>)}
        </div>
        {conversational && <NeriBubble>{typeof intro === "string" ? <p className="text-base text-foreground">{intro}</p> : intro}</NeriBubble>}
        {gate}
        <button
          disabled={!canStart}
          onClick={() => setI(0)}
          className="rounded-xl bg-primary px-6 py-3 font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          מתחילים
        </button>
      </div>
    );
  }

  const q = questions[i];
  const a = answers[i] ?? "";
  return (
    <div className="mx-auto max-w-xl space-y-5 py-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          שאלה {i + 1} מתוך {questions.length}
        </span>
        <span className="flex gap-1.5">
          {questions.map((_, k) => (
            <span key={k} className={`h-1.5 w-8 rounded-full ${k <= i ? "bg-primary" : "bg-mentor-border"}`} />
          ))}
        </span>
      </div>
      {i > 0 &&
        (conversational ? (
          <NeriBubble name={false}>
            <p className="text-base text-foreground sm:text-lg">{mirrors[i - 1] ?? reactions[i - 1]}</p>
          </NeriBubble>
        ) : (
          <NeriLine>{mirrors[i - 1] ?? reactions[i - 1]}</NeriLine>
        ))}
      {q.before &&
        (conversational ? (
          <NeriBubble name={false}>
            <div className="text-base leading-relaxed text-foreground sm:text-lg">{q.before}</div>
          </NeriBubble>
        ) : (
          <div className="rounded-xl border border-mentor-border bg-mentor-surface/70 p-4 text-sm leading-relaxed">{q.before}</div>
        ))}
      <h3 className="text-2xl leading-snug text-primary" style={{ fontFamily: SERIF }}>
        {q.label}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{q.hint}</p>
      {q.concrete && (
        <div className="rounded-xl border border-mentor-accent/50 bg-mentor-accent/[0.07] px-4 py-3">
          <p className="text-base font-semibold text-primary">{q.concrete.prompt}</p>
          <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2 sm:gap-3">
            <p className="text-muted-foreground">
              <span className="me-1 font-semibold">כללי:</span>
              <span className="line-through decoration-muted-foreground/50">{q.concrete.vague}</span>
            </p>
            <p className="text-foreground">
              <span className="me-1 font-semibold text-primary">אפשר לדמיין:</span>
              {q.concrete.vivid}
            </p>
          </div>
        </div>
      )}
      {q.example && (
        <p className="border-s-2 border-mentor-accent/60 ps-3 text-sm leading-relaxed text-muted-foreground" style={{ fontFamily: SERIF }}>
          {q.example}
        </p>
      )}
      {followUps[i] && (
        <div className="rounded-2xl border-2 border-[hsl(var(--terracotta))] bg-[hsl(var(--terracotta)/0.07)] p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <img src="/images/neri-avatar.png" alt="נרי" className="h-11 w-11 shrink-0 rounded-full border-2 border-[hsl(var(--terracotta)/0.5)] object-cover" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-sm font-semibold text-[hsl(var(--terracotta))]">עוד דיוק קטן</p>
              {mirrors[i] && <p className="text-base text-foreground/80">{mirrors[i]}</p>}
              <p className="text-xl leading-snug text-primary" style={{ fontFamily: SERIF }}>
                {followUps[i]}
              </p>
              {hintShown !== null && Math.floor(hintShown / 10) === i && reflected.current.get(i)?.asked.length === 1 && (
                <p className="text-xs text-muted-foreground">אפשר להוסיף בתיבה שלמטה, ואפשר גם להמשיך כמו שזה.</p>
              )}
              <button
                onClick={() => {
                  setFollowUps((m) => {
                    const rest = { ...m };
                    delete rest[i];
                    return rest;
                  });
                  advance();
                }}
                disabled={thinking}
                className="mt-1 text-sm font-medium text-primary underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
              >
                {i === questions.length - 1 ? "זה מספיק, אפשר לנסח" : "זה מספיק, ממשיכים לשאלה הבאה"}
              </button>
            </div>
          </div>
        </div>
      )}
      {q.custom ?? (
        <textarea
          value={a}
          onChange={(e) => {
            const next = [...answers];
            next[i] = e.target.value;
            setAnswers(next);
            setNudged(false);
          }}
          rows={followUps[i] ? 6 : 4}
          placeholder="כתבו כאן…"
          className={`w-full resize-none rounded-xl border bg-card p-4 text-base leading-relaxed ${followUps[i] ? "border-[hsl(var(--terracotta))] ring-2 ring-[hsl(var(--terracotta)/0.2)]" : "border-mentor-border"}`}
        />
      )}
      {nudged &&
        !q.custom &&
        (conversational ? (
          <div className="rounded-2xl border-2 border-[hsl(var(--terracotta))] bg-[hsl(var(--terracotta)/0.07)] p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <img src="/images/neri-avatar.png" alt="נרי" className="h-11 w-11 shrink-0 rounded-full border-2 border-[hsl(var(--terracotta)/0.5)] object-cover" />
              <p className="pt-1 text-lg leading-snug text-primary" style={{ fontFamily: SERIF }}>
                אפשר להרחיב קצת? דוגמה אחת מוחשית, רגע או משפט שהוא אמר, עוזרת למי שקורא לדמיין את האדם ולהזדהות. ואם זה מספיק לך, לוחצים שוב על “הבא”.
              </p>
            </div>
          </div>
        ) : (
          <NeriLine>אפשר להרחיב קצת? ככל שהתיאור קונקרטי יותר, כך התוצר חד יותר. אם זה מספיק לך, לחצו שוב על “הבא”.</NeriLine>
        ))}
      <div className="flex items-center justify-between">
        <button
          onClick={() => void next()}
          disabled={thinking}
          className="rounded-xl bg-primary px-6 py-2.5 font-medium text-primary-foreground disabled:opacity-60"
        >
          {thinking ? "רגע, קוראת…" : i === questions.length - 1 ? finishLabel : "הבא"}
        </button>
        <button
          onClick={back}
          disabled={thinking}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-mentor-surface hover:text-foreground disabled:opacity-50"
        >
          <ArrowRight className="h-4 w-4" />
          {i === 0 ? "חזרה להסבר" : "חזרה לשאלה הקודמת"}
        </button>
        {!q.custom && showSamples && (
          <button
            onClick={() => {
              const filled = [...answers];
              filled[i] = q.sample ?? "";
              setAnswers(filled);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            <Wand2 className="h-3.5 w-3.5" />
            למלא דוגמה (לתצוגה בלבד)
          </button>
        )}
      </div>
    </div>
  );
}

export function DownloadButtons({ onPdf, onPng, pngLabel }: { onPdf: () => Promise<void>; onPng: () => Promise<void>; pngLabel: string }) {
  const [busy, setBusy] = useState<"pdf" | "png" | null>(null);
  const run = (kind: "pdf" | "png", fn: () => Promise<void>) => async () => {
    setBusy(kind);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={run("pdf", onPdf)}
        disabled={!!busy}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        <Download className="h-4 w-4" />
        {busy === "pdf" ? "מכינה את הקובץ…" : "הורדת PDF"}
      </button>
      <button
        onClick={run("png", onPng)}
        disabled={!!busy}
        className="inline-flex items-center gap-2 rounded-xl border border-mentor-border bg-card px-5 py-2.5 text-sm font-medium hover:bg-mentor-surface disabled:opacity-60"
      >
        <ImageIcon className="h-4 w-4" />
        {busy === "png" ? "מכינה את התמונה…" : pngLabel}
      </button>
    </div>
  );
}

// The serif and handwriting faces of the documents; loaded once, only on the pages that need them.
export function useChallengeToolFonts() {
  useEffect(() => {
    const id = "challenge-tools-fonts";
    if (document.getElementById(id)) return;
    const l = document.createElement("link");
    l.id = id;
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;700&family=Gveret+Levin&display=swap";
    document.head.appendChild(l);
  }, []);
}
