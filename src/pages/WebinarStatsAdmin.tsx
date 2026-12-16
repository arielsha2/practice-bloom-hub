// /admin/webinar-stats: who came to the webinar replay page and to the Experts sales page, what they clicked and how
// long they stayed on each part. Reads public.page_engagement (admin-only); every number comes from engagementStats.
import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";
import {
  CHAPTER_MARKS, REPLAY_SECTIONS, SALES_SECTIONS, WATCHED_MIN_SEC, fmtSec, funnel, israelDay, people, summarizePage, watchCurve,
  type CountStat, type EngagementRow, type PageSummary, type WatchCurve,
} from "@/lib/engagementStats";

const CTA_LABEL: Record<string, string> = {
  top: "כפתור ההצטרפות מתחת לסרטון",
  details: "\"אני רוצה את כל הפרטים\"",
  whatsapp: "וואטסאפ",
  cta_click: "כפתור הצטרפות",
  question_click: "שאלה בוואטסאפ",
  consult_click: "קביעת שיחת התייעצות",
  late_join_click: "הצטרפות מאוחרת",
};
const prettyCta = (k: string) => {
  const [head, ...rest] = k.split(":");
  return [CTA_LABEL[head] ?? head, ...rest].join(" · ");
};

function useEngagement() {
  const [rows, setRows] = useState<EngagementRow[] | null>(null);
  const [names, setNames] = useState<Record<string, { email: string | null; name: string | null }>>({});
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all: EngagementRow[] = [];
        for (let from = 0; ; from += 1000) {
          const { data, error: err } = await supabase
            .from("page_engagement")
            .select("created_at,page,visitor_id,event,detail,seconds,src,device,user_id,email")
            .order("created_at", { ascending: true })
            .range(from, from + 999);
          if (err) throw err;
          all.push(...(data as EngagementRow[]));
          if (!data || data.length < 1000) break;
        }
        const ids = [...new Set(all.map((r) => r.user_id).filter(Boolean))] as string[];
        const map: Record<string, { email: string | null; name: string | null }> = {};
        if (ids.length) {
          const { data } = await supabase.from("profiles").select("id,email,display_name").in("id", ids);
          for (const p of data ?? []) map[p.id] = { email: p.email, name: p.display_name };
        }
        if (!cancelled) { setRows(all); setNames(map); setError(null); }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [tick]);
  return { rows, names, error, reload: () => setTick((t) => t + 1) };
}

function Bar({ pct, tone = "bg-primary/70" }: { pct: number; tone?: string }) {
  return (
    <div className="h-2.5 w-full rounded-full bg-muted">
      <div className={`h-2.5 rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-foreground">{value}</div>
      {note && <div className="mt-0.5 text-xs text-muted-foreground">{note}</div>}
    </div>
  );
}

function CountList({ title, items, total, label = (k: string) => k, empty }: { title: string; items: CountStat[]; total: number; label?: (k: string) => string; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.visitors));
  return (
    <div>
      <h3 className="mb-2 font-semibold text-foreground">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.key} className="grid grid-cols-[minmax(0,1fr)_120px_92px] items-center gap-3 text-sm">
              <span className="truncate" title={label(i.key)}>{label(i.key)}</span>
              <Bar pct={(100 * i.visitors) / max} tone="bg-[hsl(19_45%_55%)]" />
              <span className="text-muted-foreground">{i.visitors} אנשים{total ? ` · ${Math.round((100 * i.visitors) / total)}%` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SectionsTable({ s }: { s: PageSummary }) {
  const maxMed = Math.max(1, ...s.sections.map((x) => x.medianSec));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-right text-muted-foreground">
            <th className="py-2 font-normal">קטע (לפי הסדר בעמוד)</th>
            <th className="w-40 py-2 font-normal">כמה הגיעו אליו</th>
            <th className="w-44 py-2 font-normal">זמן אופייני (חציון)</th>
            <th className="w-24 py-2 font-normal">ממוצע</th>
          </tr>
        </thead>
        <tbody>
          {s.sections.map((x) => (
            <tr key={x.key} className="border-b border-border/60">
              <td className="py-2 pl-3">{x.label}</td>
              <td className="py-2 pl-3"><div className="flex items-center gap-2"><Bar pct={x.reachPct} /><span className="w-10 shrink-0">{x.reachPct}%</span></div></td>
              <td className="py-2 pl-3"><div className="flex items-center gap-2"><Bar pct={(100 * x.medianSec) / maxMed} tone="bg-[hsl(19_45%_55%)]" /><span className="w-16 shrink-0">{x.reached ? fmtSec(x.medianSec) : "-"}</span></div></td>
              <td className="py-2 text-muted-foreground">{x.reached ? fmtSec(x.avgSec) : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PageCard({ title, s, extraTitle, extraEmpty, children }: { title: string; s: PageSummary; extraTitle: string; extraEmpty: string; children?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-6 p-6">
        <h2 className="text-2xl font-serif font-semibold text-foreground">{title}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="אנשים שנכנסו" value={s.visitors} note={s.visitors ? `${s.mobile} מהנייד` : undefined} />
          <Stat label="זמן אופייני בעמוד" value={s.visitors ? fmtSec(s.medianTotalSec) : "-"} note="חציון, רק כשהעמוד פתוח מול העיניים" />
          {children}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 font-semibold text-foreground">לפי יום</h3>
            <ul className="space-y-1 text-sm">{s.byDay.map((d) => <li key={d.day} className="flex justify-between"><span>{d.day.split("-").reverse().join(".")}</span><span>{d.visitors}</span></li>)}</ul>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-foreground">מאיפה הגיעו</h3>
            <ul className="space-y-1 text-sm">{s.sources.map((d) => <li key={d.key} className="flex justify-between"><span>{d.key}</span><span>{d.visitors}</span></li>)}</ul>
          </div>
        </div>
        <div>
          <h3 className="mb-1 font-semibold text-foreground">איפה התעכבו</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            "כמה הגיעו" יורד לאורך העמוד: ירידה חדה בין שני קטעים מראה איפה אנשים עזבו. זמן ארוך בקטע מראה עניין, ולפעמים התלבטות (במיוחד במחיר ובשאלות).
          </p>
          <SectionsTable s={s} />
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          <CountList title={extraTitle} items={s.extra} total={s.visitors} empty={extraEmpty} />
          <CountList title="על מה לחצו" items={s.ctas} total={s.visitors} label={prettyCta} empty="עוד אין לחיצות" />
        </div>
        <CountList title="המלצות וידאו שהופעלו" items={s.testimonialPlays} total={s.visitors} label={(k) => (k === "chaim" ? "חיים אדרת" : k === "galia" ? "גליה גביש" : k)} empty="עוד לא הופעלו" />
      </CardContent>
    </Card>
  );
}

/** How many people were watching each minute of the recording: where they stayed, skipped ahead and stopped. */
function WatchCurveCard({ w }: { w: WatchCurve }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...w.minutes.map((m) => m.viewers));
  const mm = (m: number) => `${Math.floor(m / 60) ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : m}`;
  const chapterAt = (m: number) => [...CHAPTER_MARKS].reverse().find(([start]) => m >= start)?.[1] ?? "לפני הפתיחה";
  const shown = hover !== null ? w.minutes[hover] : null;
  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <div>
          <h2 className="text-2xl font-serif font-semibold text-foreground">איפה צפו בהקלטה</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            כל עמודה היא דקה בסרטון, וגובהה הוא מספר האנשים שצפו בה (לפחות {WATCHED_MIN_SEC} שניות מתוכה). ירידה חדה היא מקום שבו אנשים עצרו או דילגו, עלייה היא מקום שאליו קפצו.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat label="התחילו לצפות" value={w.watchers} />
          <Stat label="דקות צפייה אופייניות" value={w.watchers ? w.medianWatchedMin : "-"} note="חציון לאדם שצפה" />
          <Stat label="הגיעו להזמנה" value={w.reachedInvite} note={w.watchers ? `${Math.round((100 * w.reachedInvite) / w.watchers)}% מהצופים` : undefined} />
        </div>
        {w.minutes.length === 0 ? (
          <p className="text-sm text-muted-foreground">עוד אין נתוני צפייה. הם נאספים מהרגע שדף ההקלטה עבר ליוטיוב.</p>
        ) : (
          <div dir="ltr">
            <div className="h-6 text-sm text-foreground" dir="rtl">
              {shown ? <>דקה {mm(shown.minute)} ({chapterAt(shown.minute)}): <b>{shown.viewers}</b> צופים</> : <span className="text-muted-foreground">אפשר לעבור עם העכבר על העמודות</span>}
            </div>
            <div className="relative mt-2 flex h-44 items-end gap-[2px] border-b border-border" onMouseLeave={() => setHover(null)}>
              {CHAPTER_MARKS.filter(([m]) => m < w.minutes.length).map(([m, label]) => (
                <div key={label} className="pointer-events-none absolute inset-y-0 border-l border-dashed border-muted-foreground/40" style={{ left: `${(100 * m) / w.minutes.length}%` }}>
                  <span className="absolute -top-0.5 left-1 whitespace-nowrap text-[11px] text-muted-foreground">{label}</span>
                </div>
              ))}
              {w.minutes.map((m) => (
                <div key={m.minute} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(m.minute)} title={`דקה ${mm(m.minute)}: ${m.viewers}`}>
                  <div
                    className={`w-full rounded-t-[4px] ${hover === m.minute ? "bg-primary" : "bg-primary/60"}`}
                    style={{ height: `${(100 * m.viewers) / max}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>0</span><span>{mm(w.minutes.length - 1)} דק׳</span></div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const WebinarStatsAdmin = () => {
  const { loading: authLoading, user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { rows, names, error, reload } = useEngagement();

  const data = useMemo(() => {
    if (!rows) return null;
    return {
      replay: summarizePage(rows, "webinar_replay", REPLAY_SECTIONS),
      sales: summarizePage(rows, "experts_sales", SALES_SECTIONS),
      funnel: funnel(rows),
      watch: watchCurve(rows),
      people: people(rows),
    };
  }, [rows]);

  if (authLoading || adminLoading) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">טוען…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const known = data?.people.filter((p) => p.userId || p.email) ?? [];
  const anon = data?.people.filter((p) => !p.userId && !p.email) ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Header />
      <main className="flex-1 pb-16 pt-20">
        <div className="container mx-auto max-w-6xl space-y-6 px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-serif font-semibold text-foreground">הקלטת ההדרכה ודף המומחים</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                כל דפדפן נספר כאדם אחד. מישהו מזוהה בשם רק אם הוא מחובר לאתר או השאיר פרטים בטופס של דף המומחים. הנתונים נאספים מ־16.12.2026.
              </p>
            </div>
            <Button variant="outline" onClick={reload}>רענון</Button>
          </div>

          {error && <Card><CardContent className="p-6 text-destructive">לא הצלחתי לקרוא את הנתונים: {error}</CardContent></Card>}
          {!data && !error && <p className="text-muted-foreground">טוען נתונים…</p>}

          {data && (
            <>
              <Card>
                <CardContent className="p-6">
                  <h2 className="mb-4 text-2xl font-serif font-semibold text-foreground">מההקלטה לדף המומחים</h2>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Stat label="צפו בדף ההקלטה" value={data.funnel.replay} />
                    <Stat label="המשיכו לדף המומחים" value={data.funnel.sales} />
                    <Stat label="לחצו שם על הצטרפות" value={data.funnel.join} />
                    <Stat label="השאירו פרטים" value={data.funnel.details} />
                  </div>
                </CardContent>
              </Card>

              <PageCard title="דף ההקלטה" s={data.replay} extraTitle="על אילו חוליות לחצו (מה עניין אותם)" extraEmpty="עוד לא לחצו על חוליות">
                <Stat label="הפעילו את הסרטון" value={data.replay.played} />
                <Stat
                  label="זמן אופייני מול הסרטון"
                  value={data.replay.sections[0].reached ? fmtSec(data.replay.sections[0].medianSec) : "-"}
                  note="הזמן שהסרטון היה במרכז המסך"
                />
              </PageCard>

              <WatchCurveCard w={data.watch} />

              <PageCard title="דף המומחים" s={data.sales} extraTitle="שאלות נפוצות שנפתחו (התנגדויות)" extraEmpty="עוד לא נפתחו שאלות">
                <Stat label="לחצו על הצטרפות" value={data.sales.ctas.filter((c) => c.key.startsWith("cta_click")).reduce((n, c) => n + c.visitors, 0)} note="סכום לפי מיקום הכפתור" />
                <Stat label="השאירו פרטים" value={data.people.filter((p) => p.leftDetails).length} />
              </PageCard>

              <Card>
                <CardContent className="space-y-4 p-6">
                  <h2 className="text-2xl font-serif font-semibold text-foreground">מי</h2>
                  <PeopleTable list={known} names={names} empty="עוד אין אנשים מזוהים. אדם מזוהה כשהוא מחובר לאתר או משאיר פרטים בטופס." />
                  <details>
                    <summary className="cursor-pointer text-sm text-muted-foreground">אנשים לא מזוהים ({anon.length}), לפי הזמן שהקדישו</summary>
                    <div className="mt-3"><PeopleTable list={anon.slice(0, 150)} names={names} empty="אין" /></div>
                  </details>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

function PeopleTable({ list, names, empty }: { list: ReturnType<typeof people>; names: Record<string, { email: string | null; name: string | null }>; empty: string }) {
  if (!list.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-right text-muted-foreground">
            <th className="py-2 font-normal">מי</th>
            <th className="py-2 font-normal">צפו בהקלטה</th>
            <th className="py-2 font-normal">חוליות שלחצו</th>
            <th className="py-2 font-normal">בדף המומחים</th>
            <th className="py-2 font-normal">התעכבו הכי הרבה על</th>
            <th className="py-2 font-normal">שאלות שפתחו</th>
            <th className="py-2 font-normal">הצטרפות</th>
            <th className="py-2 font-normal">נראו לאחרונה</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => {
            const prof = p.userId ? names[p.userId] : undefined;
            const who = prof?.name || p.name || prof?.email || p.email || `אנונימי ${p.visitorIds[0].slice(0, 5)}`;
            const mail = prof?.email || p.email;
            return (
              <tr key={p.visitorIds.join()} className="border-b border-border/60 align-top">
                <td className="py-2 pl-3"><div className="font-medium">{who}</div>{mail && mail !== who && <div className="text-xs text-muted-foreground" dir="ltr">{mail}</div>}</td>
                <td className="py-2 pl-3">{p.watchedSec ? fmtSec(p.watchedSec) : p.videoSec ? `~${fmtSec(p.videoSec)}` : "-"}</td>
                <td className="py-2 pl-3">{p.chapters.join(", ") || "-"}</td>
                <td className="py-2 pl-3">{p.salesSec ? fmtSec(p.salesSec) : "-"}</td>
                <td className="py-2 pl-3">{p.topSections.join(", ") || "-"}</td>
                <td className="py-2 pl-3">{p.faqs.join(", ") || "-"}</td>
                <td className="py-2 pl-3">{p.leftDetails ? "השאירו פרטים" : p.joinClicks ? "לחצו" : "-"}</td>
                <td className="py-2">{israelDay(p.lastSeen).split("-").reverse().join(".")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default WebinarStatsAdmin;
