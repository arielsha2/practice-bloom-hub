// Pure summaries of public.page_engagement rows for /admin/webinar-stats. Every number on that page comes from here.
// Counts are distinct visitors (one browser = one visitor), not clicks, unless a field says "clicks".

export type EngagementRow = {
  created_at: string;
  page: string;
  visitor_id: string;
  event: string;
  detail: string | null;
  seconds: number | null;
  src: string | null;
  device: string | null;
  user_id: string | null;
  email: string | null;
};

export const REPLAY_SECTIONS: [string, string][] = [
  ["video", "הסרטון (המסך הראשון)"],
  ["chapters", "פרקי ההדרכה"],
  ["invite", "ההזמנה וההמלצות"],
];

export const SALES_SECTIONS: [string, string][] = [
  ["training_video", "הקלטת ההדרכה"],
  ["hero", "פתיחה: ממטפל אנונימי למומחה מבוקש"],
  ["gap", "הפער (וזה אפשרי)"],
  ["chaim_video", "ההמלצות של חיים וגליה"],
  ["problem", "השקעת שנים בהכשרה"],
  ["method", "השיטה: שני אנשים"],
  ["program", "התוכנית: שני יסודות"],
  ["about", "נעים מאוד, אליענה"],
  ["imagine", "ככה יכולה להיראות ההתנהלות שלך"],
  ["roadmap", "מפת הדרך: שמונה תחומים"],
  ["testimonials", "מה השתנה אצל הבוגרות"],
  ["four_months", "המבנה: 4 חודשים"],
  ["includes", "התוכנית כוללת"],
  ["bonus", "בונוס: מאחורי הקלעים"],
  ["fit", "האם זה מתאים לך"],
  ["join", "הצטרפות ומחיר"],
  ["wait", "אולי כדאי לחכות?"],
  ["final_cta", "קריאה אחרונה"],
  ["faq", "שאלות נפוצות"],
];

export const CHAPTERS = ["03:23", "31:55", "44:02", "54:53", "1:08:34", "1:21:33"];

/** Replay chapters as [start minute, short label], for marking the watch curve. */
export const CHAPTER_MARKS: [number, string][] = [
  [3, "פתיחה"], [31, "חוליה 1"], [44, "חוליה 2"], [54, "חוליה 3"], [68, "חוליה 4"], [81, "ההזמנה"],
];

/** "m:12" rows are seconds of the video played inside minute 12 (logged by the replay page's YouTube player). */
const isMinute = (detail: string | null) => !!detail && detail.startsWith("m:");

/** A visitor "watched" a minute when at least this many seconds of it played. */
export const WATCHED_MIN_SEC = 20;

export type WatchCurve = {
  watchers: number; // visitors who played at least one minute
  minutes: { minute: number; viewers: number }[]; // from minute 0 to the last minute anyone watched
  medianWatchedMin: number; // minutes watched per watcher
  reachedInvite: number; // watchers who watched a minute at or after the invitation
};

export function watchCurve(all: EngagementRow[]): WatchCurve {
  const per = new Map<string, Map<number, number>>(); // visitor -> minute -> seconds
  for (const r of all) {
    if (r.page !== "webinar_replay" || r.event !== "section_time" || !isMinute(r.detail) || !r.seconds) continue;
    const m = Number(r.detail!.slice(2));
    if (!Number.isFinite(m) || m < 0 || m > 600) continue;
    const v = per.get(r.visitor_id) ?? new Map<number, number>();
    v.set(m, (v.get(m) ?? 0) + r.seconds);
    per.set(r.visitor_id, v);
  }
  const watched = [...per.values()].map((v) => [...v].filter(([, s]) => s >= WATCHED_MIN_SEC).map(([m]) => m)).filter((ms) => ms.length);
  const last = Math.max(-1, ...watched.flat());
  const minutes = Array.from({ length: last + 1 }, (_, minute) => ({ minute, viewers: watched.filter((ms) => ms.includes(minute)).length }));
  const invite = CHAPTER_MARKS[CHAPTER_MARKS.length - 1][0];
  return {
    watchers: watched.length,
    minutes,
    medianWatchedMin: median(watched.map((ms) => ms.length)),
    reachedInvite: watched.filter((ms) => ms.some((m) => m >= invite)).length,
  };
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

/** Israel-time calendar day of a timestamp, "YYYY-MM-DD". */
export const israelDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

export type SectionStat = { key: string; label: string; reached: number; reachPct: number; medianSec: number; avgSec: number; totalSec: number };
export type CountStat = { key: string; visitors: number; clicks: number };

export type PageSummary = {
  visitors: number;
  mobile: number;
  byDay: { day: string; visitors: number }[];
  sources: { key: string; visitors: number }[];
  sections: SectionStat[];
  /** seconds on the page per visitor (sum of all sections) */
  medianTotalSec: number;
  ctas: CountStat[];
  extra: CountStat[]; // replay: chapter clicks; sales: FAQ questions opened
  testimonialPlays: CountStat[];
  played: number; // replay only: visitors whose click went into the player
};

function countBy(rows: EngagementRow[], key: (r: EngagementRow) => string | null): CountStat[] {
  const m = new Map<string, { v: Set<string>; c: number }>();
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    const e = m.get(k) ?? { v: new Set(), c: 0 };
    e.v.add(r.visitor_id);
    e.c++;
    m.set(k, e);
  }
  return [...m].map(([k, e]) => ({ key: k, visitors: e.v.size, clicks: e.c })).sort((a, b) => b.visitors - a.visitors || b.clicks - a.clicks);
}

export function summarizePage(all: EngagementRow[], page: string, sectionDefs: [string, string][]): PageSummary {
  const rows = all.filter((r) => r.page === page);
  const visitors = new Set(rows.map((r) => r.visitor_id));
  const firstSeen = new Map<string, EngagementRow>();
  for (const r of [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at))) if (!firstSeen.has(r.visitor_id)) firstSeen.set(r.visitor_id, r);

  const days = new Map<string, Set<string>>();
  for (const r of rows) {
    const d = israelDay(r.created_at);
    (days.get(d) ?? days.set(d, new Set()).get(d)!).add(r.visitor_id);
  }

  const perVisitor = new Map<string, Map<string, number>>(); // visitor -> section -> seconds
  for (const r of rows) {
    if (r.event !== "section_time" || !r.detail || !r.seconds || isMinute(r.detail)) continue;
    const m = perVisitor.get(r.visitor_id) ?? new Map();
    m.set(r.detail, (m.get(r.detail) ?? 0) + r.seconds);
    perVisitor.set(r.visitor_id, m);
  }
  const sections: SectionStat[] = sectionDefs.map(([key, label]) => {
    const secs = [...perVisitor.values()].map((m) => m.get(key) ?? 0).filter((s) => s > 0);
    const total = secs.reduce((a, b) => a + b, 0);
    return {
      key, label, reached: secs.length,
      reachPct: visitors.size ? Math.round((100 * secs.length) / visitors.size) : 0,
      medianSec: median(secs), avgSec: secs.length ? Math.round(total / secs.length) : 0, totalSec: total,
    };
  });

  return {
    visitors: visitors.size,
    mobile: [...firstSeen.values()].filter((r) => r.device === "mobile").length,
    byDay: [...days].map(([day, v]) => ({ day, visitors: v.size })).sort((a, b) => a.day.localeCompare(b.day)),
    sources: countBy([...firstSeen.values()], (r) => r.src || "ישיר / לא ידוע").map((c) => ({ key: c.key, visitors: c.visitors })),
    sections,
    medianTotalSec: median([...perVisitor.values()].map((m) => [...m.values()].reduce((a, b) => a + b, 0))),
    ctas: countBy(rows, (r) => (r.event === "cta_click" ? r.detail || "(ללא שם)" : null)),
    extra: countBy(rows, (r) => (r.event === "chapter_click" || r.event === "faq_open" ? r.detail : null)),
    testimonialPlays: countBy(rows, (r) => (r.event === "testimonial_play" ? r.detail || "?" : null)),
    played: new Set(rows.filter((r) => r.event === "play_click").map((r) => r.visitor_id)).size,
  };
}

export type Person = {
  visitorIds: string[];
  userId: string | null;
  email: string | null;
  name: string | null;
  firstSeen: string;
  lastSeen: string;
  replaySec: number;
  videoSec: number;
  watchedSec: number; // seconds of the recording actually played
  chapters: string[];
  salesSec: number;
  topSections: string[]; // the sales-page sections they stayed on longest
  faqs: string[];
  joinClicks: number;
  leftDetails: boolean;
};

/**
 * One line per visitor (browser), merged into a person when a signed-in user id or an e-mail from the form ties
 * several browsers together. Sorted: known people first, then by total time.
 */
export function people(all: EngagementRow[]): Person[] {
  const byVisitor = new Map<string, EngagementRow[]>();
  for (const r of all) (byVisitor.get(r.visitor_id) ?? byVisitor.set(r.visitor_id, []).get(r.visitor_id)!).push(r);

  const label = new Map(SALES_SECTIONS);
  const out = new Map<string, Person>();
  for (const [vid, rows] of byVisitor) {
    const userId = rows.find((r) => r.user_id)?.user_id ?? null;
    const ident = rows.filter((r) => r.event === "identify" && r.email).at(-1);
    const email = ident?.email?.toLowerCase() ?? null;
    const key = userId ? `u:${userId}` : email ? `e:${email}` : `v:${vid}`;
    const p = out.get(key) ?? {
      visitorIds: [], userId, email, name: ident?.detail ?? null, firstSeen: rows[0].created_at, lastSeen: rows[0].created_at,
      replaySec: 0, videoSec: 0, watchedSec: 0, chapters: [], salesSec: 0, topSections: [], faqs: [], joinClicks: 0, leftDetails: false,
    };
    p.visitorIds.push(vid);
    p.email ??= email;
    p.name ??= ident?.detail ?? null;
    const salesSecs = new Map<string, number>();
    for (const r of rows) {
      if (r.created_at < p.firstSeen) p.firstSeen = r.created_at;
      if (r.created_at > p.lastSeen) p.lastSeen = r.created_at;
      if (r.event === "section_time" && r.seconds && isMinute(r.detail)) p.watchedSec += r.seconds;
      else if (r.event === "section_time" && r.seconds) {
        if (r.page === "webinar_replay") {
          p.replaySec += r.seconds;
          if (r.detail === "video") p.videoSec += r.seconds;
        } else {
          p.salesSec += r.seconds;
          if (r.detail) salesSecs.set(r.detail, (salesSecs.get(r.detail) ?? 0) + r.seconds);
        }
      }
      if (r.event === "chapter_click" && r.detail && !p.chapters.includes(r.detail)) p.chapters.push(r.detail);
      if (r.event === "faq_open" && r.detail && !p.faqs.includes(r.detail)) p.faqs.push(r.detail);
      if (r.event === "cta_click" && (r.page === "webinar_replay" ? r.detail !== "whatsapp" : /^cta_click/.test(r.detail ?? ""))) p.joinClicks++;
      if (r.event === "identify") p.leftDetails = true;
    }
    p.topSections = [...p.topSections, ...[...salesSecs].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, s]) => `${label.get(k) ?? k} (${fmtSec(s)})`)];
    out.set(key, p);
  }
  return [...out.values()].sort(
    (a, b) => Number(!!(b.userId || b.email)) - Number(!!(a.userId || a.email)) || b.replaySec + b.salesSec - (a.replaySec + a.salesSec),
  );
}

/** Replay visitors who later opened the sales page, pressed join there, and left their details. */
export function funnel(all: EngagementRow[]) {
  const replay = new Set(all.filter((r) => r.page === "webinar_replay").map((r) => r.visitor_id));
  const sales = new Set(all.filter((r) => r.page === "experts_sales" && replay.has(r.visitor_id)).map((r) => r.visitor_id));
  const join = new Set(all.filter((r) => r.page === "experts_sales" && r.event === "cta_click" && /^cta_click/.test(r.detail ?? "") && sales.has(r.visitor_id)).map((r) => r.visitor_id));
  const details = new Set(all.filter((r) => r.event === "identify" && sales.has(r.visitor_id)).map((r) => r.visitor_id));
  return { replay: replay.size, sales: sales.size, join: join.size, details: details.size };
}

export function fmtSec(s: number) {
  if (s < 60) return `${s} שנ׳`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}:${String(s % 60).padStart(2, "0")} דק׳`;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} שע׳`;
}
