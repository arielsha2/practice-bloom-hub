// First-party engagement log for the Experts sales page (the webinar replay page has the same logic inline, plain JS).
// Rows go to public.page_engagement (anyone may insert, admins read; see migration 20261216120000) through a plain
// fetch with keepalive, so the last rows still arrive when the visitor closes the tab. Never throws, never blocks.
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const URL_BASE = import.meta.env.VITE_SUPABASE_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const LIVE = typeof location !== "undefined" && /(^|\.)therapykeys\.co\.il$|\.netlify\.app$/.test(location.hostname);

type Page = "webinar_replay" | "experts_sales";
type Row = { event: string; detail?: string; seconds?: number; email?: string };

let token: string | null = null; // the signed-in visitor's access token, so user_id can be stored (policy: own id only)
let userId: string | null = null;

/** The random id that ties one browser's visits to both pages together (shared with the replay page). */
export function visitorId(): string {
  try {
    let v = localStorage.getItem("tk_vid");
    if (!v) {
      v = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, "");
      localStorage.setItem("tk_vid", v);
    }
    return v;
  } catch {
    return "nostorage" + Math.random().toString(36).slice(2, 10);
  }
}

function source(): string {
  const q = new URLSearchParams(location.search);
  const s = q.get("src") || q.get("utm_source");
  if (s) return s.slice(0, 80);
  try {
    const r = document.referrer ? new URL(document.referrer).hostname : "";
    return r && r !== location.hostname ? r.slice(0, 80) : "";
  } catch {
    return "";
  }
}

export function logEngagement(page: Page, rows: Row[]) {
  if (!rows.length || !URL_BASE || !ANON_KEY) return;
  if (!LIVE && !localStorage.getItem("tk_engagement_dev")) return; // local dev logs nothing unless asked to
  const base = {
    page,
    visitor_id: visitorId(),
    src: source() || null,
    device: matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
    user_id: userId,
  };
  try {
    fetch(`${URL_BASE}/rest/v1/page_engagement`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: ANON_KEY,
        Authorization: `Bearer ${token ?? ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(rows.map((r) => ({ ...base, detail: null, seconds: null, email: null, ...r }))),
    }).catch(() => {});
  } catch {
    // swallow
  }
}

/**
 * Logs a page view, then measures how long each `[data-track]` section of the page sits in the middle of the screen
 * while the tab is visible (one-second ticks), and sends the totals when the tab is hidden or closed, and every 30 s.
 */
export function usePageEngagement(page: Page) {
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      token = data.session?.access_token ?? null;
      userId = data.session?.user.id ?? null;
      logEngagement(page, [{ event: "view" }]);
    });

    const totals = new Map<string, number>();
    const tick = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const mid = innerHeight / 2;
      for (const el of document.querySelectorAll<HTMLElement>("[data-track]")) {
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) {
          const k = el.dataset.track!;
          totals.set(k, (totals.get(k) ?? 0) + 1);
          break;
        }
      }
    }, 1000);
    const flush = () => {
      const rows = [...totals].filter(([, s]) => s > 0).map(([k, s]) => ({ event: "section_time", detail: k, seconds: s }));
      totals.clear();
      logEngagement(page, rows);
    };
    const every = setInterval(flush, 30000);
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    addEventListener("pagehide", flush);
    return () => {
      cancelled = true;
      clearInterval(tick);
      clearInterval(every);
      document.removeEventListener("visibilitychange", onHide);
      removeEventListener("pagehide", flush);
      flush();
    };
  }, [page]);
}
