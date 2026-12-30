import { useCallback, useEffect, useRef, useState } from "react";
import { extractGoogleDriveId, extractYouTubeId } from "@/lib/videoUtils";
import { chapterColor, chapterIndexAt, formatTime, isVideoFileUrl, type ExpertLesson } from "@/lib/expertLessons";

interface YTPlayer {
  seekTo(s: number, allow: boolean): void;
  playVideo(): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}
type YTWindow = Window & {
  YT?: { Player: new (el: HTMLElement, o: unknown) => YTPlayer };
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<void> | null = null;
const loadYouTubeApi = () => {
  apiPromise ??= new Promise<void>((resolve, reject) => {
    const w = window as YTWindow;
    if (w.YT?.Player) return resolve();
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { apiPromise = null; reject(new Error("youtube api")); };
    document.head.appendChild(s);
  });
  return apiPromise;
};

const posKey = (id: string) => `tk_expert_lesson_${id}`;
const readPos = (id: string) => { try { return Number(localStorage.getItem(posKey(id))) || 0; } catch { return 0; } };
const savePos = (id: string, s: number) => { try { localStorage.setItem(posKey(id), String(Math.floor(s))); } catch { /* storage blocked */ } };

/** The recording, a bar of its topics, and the topic list. Mount with key={lesson.id}. */
export function LessonPlayer({ lesson }: { lesson: ExpertLesson }) {
  const { chapters } = lesson;
  const fileUrl = lesson.video_url && isVideoFileUrl(lesson.video_url) ? lesson.video_url.trim() : null;
  const videoId = lesson.video_url && !fileUrl ? extractYouTubeId(lesson.video_url) : null;
  // Google Drive: its player cannot be controlled or read from here, but /preview?t=<seconds> opens at that second
  // (checked 30.12.2026). So a jump reloads the frame, and the marked topic is the last one that was chosen.
  const driveId = lesson.video_url && !fileUrl && !videoId ? extractGoogleDriveId(lesson.video_url) : null;
  const [drive, setDrive] = useState({ t: 0, n: 0 });
  const hasVideo = !!(fileUrl || videoId || driveId);
  const file = useRef<HTMLVideoElement>(null);
  const savedAt = useRef(0);
  const holder = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [resumeAt] = useState(() => readPos(lesson.id));

  useEffect(() => {
    if (!videoId || !holder.current) return;
    let gone = false;
    let timer: number | undefined;
    // YouTube replaces the element it is given, so hand it a child React does not know about
    const el = document.createElement("div");
    holder.current.appendChild(el);
    loadYouTubeApi()
      .then(() => {
        if (gone) return;
        const p = new (window as YTWindow).YT!.Player(el, {
          width: "100%",
          height: "100%",
          videoId,
          host: "https://www.youtube-nocookie.com",
          playerVars: { rel: 0, playsinline: 1, hl: "he" },
          events: {
            onReady: () => {
              if (gone) return;
              player.current = p;
              setReady(true);
              setDuration(p.getDuration() || 0);
              timer = window.setInterval(() => {
                const s = p.getCurrentTime() || 0;
                setTime(s);
                setDuration((d) => d || p.getDuration() || 0);
                if (s > 5) savePos(lesson.id, s);
              }, 1000);
            },
            onError: () => !gone && setFailed(true),
          },
        });
      })
      .catch(() => !gone && setFailed(true));
    const box = holder.current;
    return () => {
      gone = true;
      window.clearInterval(timer);
      try { player.current?.destroy(); } catch { /* already gone */ }
      player.current = null;
      box.replaceChildren();
    };
  }, [videoId, lesson.id]);

  useEffect(() => { if (driveId) setReady(true); }, [driveId]);

  const jump = useCallback((s: number) => {
    if (driveId) {
      setDrive((d) => ({ t: s, n: d.n + 1 }));
      savePos(lesson.id, s);
    } else if (file.current) {
      file.current.currentTime = s;
      file.current.play().catch(() => { /* the viewer presses play */ });
    } else if (player.current) {
      player.current.seekTo(s, true);
      player.current.playVideo();
    } else return;
    setTime(s);
    const top = frame.current?.getBoundingClientRect().top ?? 0;
    if (top < 60) frame.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [driveId, lesson.id]);

  const current = driveId && !drive.n ? -1 : ready ? chapterIndexAt(chapters, time) : -1;
  const end = Math.max(duration, (chapters[chapters.length - 1]?.t ?? 0) + 240);
  const canResume = ready && time < 5 && !drive.n && resumeAt > 30;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div ref={frame} className="min-w-0 scroll-mt-20">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#2b0a18] shadow-elevated">
          {fileUrl && !failed ? (
            <video
              ref={file}
              src={fileUrl}
              controls
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full"
              onLoadedMetadata={(e) => { setReady(true); setDuration(e.currentTarget.duration || 0); }}
              onTimeUpdate={(e) => {
                const s = e.currentTarget.currentTime;
                setTime(s);
                if (s > 5 && Math.abs(s - savedAt.current) >= 5) { savedAt.current = s; savePos(lesson.id, s); }
              }}
              onError={() => { setFailed(true); setReady(false); }}
            />
          ) : driveId ? (
            <iframe
              key={drive.n}
              src={`https://drive.google.com/file/d/${driveId}/preview${drive.t ? `?t=${drive.t}` : ""}`}
              title={lesson.title}
              allow="autoplay; fullscreen"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : videoId && !failed ? (
            <div ref={holder} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-primary-foreground">
              <p className="font-display text-xl">{failed ? "הסרטון לא נטען" : "ההקלטה תעלה לכאן בקרוב"}</p>
              <p className="text-primary-foreground/75">
                {failed ? "כדאי לרענן את הדף ולנסות שוב." : "הנושאים של השיעור כבר מחכים כאן."}
              </p>
            </div>
          )}
        </div>

        {chapters.length > 1 && (
          // left to right, like the video's own timeline
          <div dir="ltr" className="mt-3 flex h-3 gap-[3px]" aria-hidden="true">
            {chapters.map((c, i) => (
              <button
                key={c.t}
                type="button"
                tabIndex={-1}
                title={c.title}
                disabled={!ready}
                onClick={() => jump(c.t)}
                style={{ flexGrow: (chapters[i + 1]?.t ?? end) - c.t, background: chapterColor(i, chapters.length) }}
                className={`h-full min-w-[4px] basis-0 rounded-full transition-opacity ${current === -1 || i <= current ? "opacity-100" : "opacity-40"} ${ready ? "hover:opacity-80" : "cursor-default"}`}
              />
            ))}
          </div>
        )}

        {canResume && (
          <button type="button" onClick={() => jump(resumeAt)} className="mt-4 rounded-full border border-primary/25 px-5 py-2.5 font-semibold text-primary hover:bg-primary/5">
            {driveId ? "לחזור לנושא האחרון שבחרת" : "להמשיך מהמקום שבו עצרת"} (<bdi className="tabular-nums">{formatTime(resumeAt)}</bdi>)
          </button>
        )}
      </div>

      {chapters.length > 0 && (
        <nav aria-label="נושאי השיעור" className="min-w-0">
          <h3 className="font-display text-xl text-primary">נושאי השיעור</h3>
          <p className="mb-3 text-[15px] text-muted-foreground">
            {hasVideo ? driveId ? "לחיצה על נושא פותחת את הסרטון ישר בו. אחר כך לוחצים על כפתור ההפעלה." : "לחיצה על נושא מעבירה ישר אליו בסרטון." : "אפשר יהיה לקפוץ ישר לכל נושא."}
          </p>
          <ol className="lg:max-h-[30rem] lg:overflow-y-auto">
            {chapters.map((c, i) => (
              <li key={c.t}>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => jump(c.t)}
                  aria-current={i === current ? "true" : undefined}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-lg px-3 py-2 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${i === current ? "bg-primary/10 font-semibold text-primary" : "text-foreground"} ${ready ? "hover:bg-primary/5" : "cursor-default"}`}
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: chapterColor(i, chapters.length) }} />
                  <span className="min-w-0 flex-1 leading-snug">{c.title}</span>
                  <bdi className="shrink-0 text-sm font-normal tabular-nums text-muted-foreground">{formatTime(c.t)}</bdi>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </div>
  );
}
