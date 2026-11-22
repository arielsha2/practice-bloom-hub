// Eliana's weekly calendar: loads the series and recorded appointments, and keeps the coaching session each
// appointment counts as in step with it (held → a held session on the therapist's card). Admin-only tables.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { addDays, sessionSync, type Appointment, type AppointmentSeries, type ApptStatus, type CalendarItem } from '@/lib/calendar';

const KEY = ['admin-coaching-calendar'];
const COACHING_KEY = ['admin-coaching'];

export interface CalendarData {
  series: AppointmentSeries[];
  appointments: Appointment[];
}

async function load(): Promise<CalendarData> {
  const [series, appts] = await Promise.all([
    supabase.from('coaching_appointment_series').select('*').order('start_date'),
    supabase.from('coaching_appointments').select('*').order('appt_date'),
  ]);
  const err = series.error ?? appts.error;
  if (err) throw new Error(err.message);
  return { series: series.data ?? [], appointments: appts.data ?? [] };
}

export interface NewAppointment {
  client_id: string | null;
  title: string | null;
  date: string;
  start_time: string;
  duration_min: number;
  repeat_weeks: number;      // 0 = one-time
  end_date: string | null;
}

export interface OccurrencePatch {
  status: ApptStatus;
  summary: string | null;
  appt_date: string;
  start_time: string;
  duration_min: number;
}

const fail = (what: string, message: string) => {
  toast.error(`${what} נכשלה: ${message}`);
  return false;
};

export function useCoachingCalendar(enabled: boolean) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: load, enabled });
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: KEY }), qc.invalidateQueries({ queryKey: COACHING_KEY })]);

  async function create(n: NewAppointment): Promise<boolean> {
    const base = { client_id: n.client_id, title: n.client_id ? null : n.title, start_time: n.start_time, duration_min: n.duration_min };
    const res = n.repeat_weeks > 0
      ? await supabase.from('coaching_appointment_series').insert({ ...base, start_date: n.date, end_date: n.end_date, interval_weeks: n.repeat_weeks })
      : await supabase.from('coaching_appointments').insert({ ...base, appt_date: n.date });
    if (res.error) return fail('השמירה', res.error.message);
    await refresh();
    return true;
  }

  /** Save what happened in one meeting (a single one, or one occurrence of a series), then sync its coaching session. */
  async function saveOccurrence(item: CalendarItem, p: OccurrencePatch): Promise<boolean> {
    let appt: Appointment;
    if (item.appt) {
      const res = await supabase.from('coaching_appointments').update({ ...p, updated_at: new Date().toISOString() })
        .eq('id', item.appt.id).select('*').single();
      if (res.error) return fail('השמירה', res.error.message);
      appt = res.data;
    } else {
      const res = await supabase.from('coaching_appointments').insert({
        ...p, client_id: item.clientId, title: item.title, series_id: item.series?.id ?? null, original_date: item.originalDate,
      }).select('*').single();
      if (res.error) return fail('השמירה', res.error.message);
      appt = res.data;
    }

    const sync = sessionSync(appt.client_id, p.status, appt.session_id);
    const summaryChanged = (p.summary ?? '') !== (item.summary ?? '');
    if (sync.op === 'create') {
      const s = await supabase.from('coaching_sessions')
        .insert({ client_id: appt.client_id!, session_date: appt.appt_date, status: sync.status, main_topics: p.summary })
        .select('id').single();
      if (s.error) return fail('העדכון בתיק המטפל', s.error.message);
      await supabase.from('coaching_appointments').update({ session_id: s.data.id }).eq('id', appt.id);
    } else if (sync.op === 'update') {
      // The summary is copied over only when it was edited here, so notes written in the therapist's file stay.
      const values = { session_date: appt.appt_date, status: sync.status, ...(summaryChanged ? { main_topics: p.summary } : {}) };
      const s = await supabase.from('coaching_sessions').update(values).eq('id', appt.session_id!);
      if (s.error) return fail('העדכון בתיק המטפל', s.error.message);
    } else if (sync.op === 'delete') {
      const s = await supabase.from('coaching_sessions').delete().eq('id', appt.session_id!);
      if (s.error) return fail('העדכון בתיק המטפל', s.error.message);
    }
    await refresh();
    return true;
  }

  /** Delete a one-time meeting, and the coaching session it counted as. */
  async function deleteSingle(appt: Appointment): Promise<boolean> {
    if (appt.session_id) {
      const s = await supabase.from('coaching_sessions').delete().eq('id', appt.session_id);
      if (s.error) return fail('המחיקה', s.error.message);
    }
    const { error } = await supabase.from('coaching_appointments').delete().eq('id', appt.id);
    if (error) return fail('המחיקה', error.message);
    await refresh();
    return true;
  }

  /**
   * Stop a series from `fromDate` on (that date included). Meetings already recorded stay as history; only
   * not-yet-happened recorded occurrences from that date on are removed.
   */
  async function endSeries(series: AppointmentSeries, fromDate: string): Promise<boolean> {
    // First, while they still point at the series (deleting it sets series_id to null).
    const del = await supabase.from('coaching_appointments').delete()
      .eq('series_id', series.id).eq('status', 'scheduled').gte('appt_date', fromDate);
    if (del.error) return fail('העדכון', del.error.message);
    const lastDay = addDays(fromDate, -1);
    const res = lastDay < series.start_date
      ? await supabase.from('coaching_appointment_series').delete().eq('id', series.id)
      : await supabase.from('coaching_appointment_series').update({ end_date: lastDay, updated_at: new Date().toISOString() }).eq('id', series.id);
    if (res.error) return fail('העדכון', res.error.message);
    await refresh();
    return true;
  }

  return { ...query, create, saveOccurrence, deleteSingle, endSeries };
}
