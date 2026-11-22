// Pure logic for the weekly calendar (/admin/calendar). No React, no Supabase: unit-testable on its own.
// Dates are 'YYYY-MM-DD' and times 'HH:MM[:SS]' local wall-clock strings; date math runs in UTC so a
// daylight-saving change can never shift a day.
import type { Tables } from '@/integrations/supabase/types';

export type Appointment = Tables<'coaching_appointments'>;
export type AppointmentSeries = Tables<'coaching_appointment_series'>;
export type ApptStatus = 'scheduled' | 'held' | 'cancelled' | 'no_show';

/** The fields the grid needs; both the coaching tables and the (decrypted) private ones fit this shape. */
export type ApptLike = Pick<Appointment, 'id' | 'client_id' | 'title' | 'appt_date' | 'start_time' | 'duration_min' | 'series_id' | 'original_date' | 'status' | 'summary'>;
export type SeriesLike = Pick<AppointmentSeries, 'id' | 'client_id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'duration_min' | 'interval_weeks'>;

export const APPT_STATUS_LABEL: Record<ApptStatus, string> = {
  scheduled: 'מתוכננת',
  held: 'התקיימה',
  cancelled: 'בוטלה',
  no_show: 'אי-הגעה',
};

export const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const toUTC = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUTC = (t: number) => new Date(t).toISOString().slice(0, 10);

export const addDays = (iso: string, n: number) => fromUTC(toUTC(iso) + n * 86_400_000);
export const diffDays = (from: string, to: string) => Math.round((toUTC(to) - toUTC(from)) / 86_400_000);
export const weekday = (iso: string) => new Date(toUTC(iso)).getUTCDay(); // 0 = Sunday
/** The Sunday that opens the week containing `iso`. */
export const weekStart = (iso: string) => addDays(iso, -weekday(iso));
export const hhmm = (t: string) => t.slice(0, 5);
export const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export function endTime(start: string, durationMin: number): string {
  const m = minutesOf(start) + durationMin;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(m / 60) % 24)}:${p(m % 60)}`;
}

/** Occurrence dates of a series between `from` and `to` (inclusive). */
export function seriesDates(s: SeriesLike, from: string, to: string): string[] {
  const step = 7 * Math.max(1, s.interval_weeks);
  const last = s.end_date && s.end_date < to ? s.end_date : to;
  let k = from > s.start_date ? Math.ceil(diffDays(s.start_date, from) / step) : 0;
  const out: string[] = [];
  for (let d = addDays(s.start_date, k * step); d <= last; d = addDays(s.start_date, ++k * step)) out.push(d);
  return out;
}

export interface CalendarItem<A extends ApptLike = Appointment, S extends SeriesLike = AppointmentSeries> {
  key: string;
  date: string;
  start: string;           // HH:MM
  duration: number;
  clientId: string | null;
  title: string | null;
  status: ApptStatus;
  summary: string | null;
  appt: A | null;        // null = a series occurrence nothing was recorded for yet
  series: S | null;
  originalDate: string | null;     // for a series occurrence: the series date it stands for
}

export function itemsBetween<A extends ApptLike, S extends SeriesLike>(from: string, to: string, series: S[], appts: A[]): CalendarItem<A, S>[] {
  const seriesById = new Map<string, S>(series.map((s) => [s.id, s]));
  const recorded = new Set(appts.filter((a) => a.series_id && a.original_date).map((a) => `${a.series_id}|${a.original_date}`));
  const items: CalendarItem<A, S>[] = [];

  for (const a of appts) {
    if (a.appt_date < from || a.appt_date > to) continue;
    items.push({
      key: a.id, date: a.appt_date, start: hhmm(a.start_time), duration: a.duration_min,
      clientId: a.client_id, title: a.title, status: a.status as ApptStatus, summary: a.summary,
      appt: a, series: a.series_id ? seriesById.get(a.series_id) ?? null : null, originalDate: a.original_date,
    });
  }
  for (const s of series) {
    for (const d of seriesDates(s, from, to)) {
      if (recorded.has(`${s.id}|${d}`)) continue; // that occurrence has its own row (maybe moved to another day)
      items.push({
        key: `${s.id}|${d}`, date: d, start: hhmm(s.start_time), duration: s.duration_min,
        clientId: s.client_id, title: s.title, status: 'scheduled', summary: null,
        appt: null, series: s, originalDate: d,
      });
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}

/** A meeting whose time has passed but nobody marked whether it happened. */
export const needsMarking = (it: Pick<CalendarItem, 'status' | 'date'>, today: string) => it.status === 'scheduled' && it.date < today;

/**
 * What to do with the coaching session that an appointment counts as. A held appointment is a held session
 * (counts on the card); cancelled and no-show are a cancelled session (do not count, like today);
 * back to "scheduled" removes the session. Appointments without a coaching client never touch sessions.
 */
export type SessionSync =
  | { op: 'none' }
  | { op: 'create'; status: 'held' | 'cancelled' }
  | { op: 'update'; status: 'held' | 'cancelled' }
  | { op: 'delete' };

export function sessionSync(clientId: string | null, status: ApptStatus, sessionId: string | null): SessionSync {
  if (!clientId) return { op: 'none' };
  if (status === 'scheduled') return sessionId ? { op: 'delete' } : { op: 'none' };
  const s = status === 'held' ? 'held' : 'cancelled';
  return sessionId ? { op: 'update', status: s } : { op: 'create', status: s };
}
