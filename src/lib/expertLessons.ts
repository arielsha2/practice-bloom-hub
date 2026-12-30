export const EXPERTS_COURSE_KEY = "hamumchim";
export const EXPERTS_LESSONS_PATH = "/hamumchim/lessons";

export interface Chapter {
  t: number;
  title: string;
}

export interface ExpertLesson {
  id: string;
  lesson_number: number;
  title: string;
  lesson_date: string | null;
  summary: string | null;
  video_url: string | null;
  chapters: Chapter[];
  practice: string | null;
  is_published: boolean;
}

/** A direct link to a video file, played by the browser itself: works where YouTube is filtered. */
export const isVideoFileUrl = (url: string) => {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" && /\.(mp4|m4v|webm)$/i.test(u.pathname);
  } catch {
    return false;
  }
};

export const formatTime = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = Math.floor(s) % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
};

export const readChapters = (raw: unknown): Chapter[] =>
  Array.isArray(raw)
    ? raw
        .filter((c): c is Chapter => !!c && typeof c.t === "number" && typeof c.title === "string")
        .sort((a, b) => a.t - b.t)
    : [];

export const chaptersToText = (chapters: Chapter[]) => chapters.map((c) => `${formatTime(c.t)} ${c.title}`).join("\n");

/** One chapter per line: "12:30 title" or "1:04:27 title". Returns the first bad line instead of dropping it. */
export function parseChapters(text: string): { chapters: Chapter[]; badLine: string | null } {
  const chapters: Chapter[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)[\s\-–|]+(.+)$/.exec(line);
    if (!m || (m[1] && +m[2] > 59)) return { chapters: [], badLine: line };
    chapters.push({ t: +(m[1] ?? 0) * 3600 + +m[2] * 60 + +m[3], title: m[4].trim() });
  }
  return { chapters: chapters.sort((a, b) => a.t - b.t), badLine: null };
}

export const chapterIndexAt = (chapters: Chapter[], seconds: number) => {
  let at = -1;
  chapters.forEach((c, i) => { if (c.t <= seconds) at = i; });
  return at;
};

/** Peach to plum, a gentle progression along the lesson. */
export const chapterColor = (i: number, n: number) => {
  const k = n > 1 ? i / (n - 1) : 0;
  const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
  return `rgb(${mix(226, 92)} ${mix(170, 34)} ${mix(146, 66)})`;
};
