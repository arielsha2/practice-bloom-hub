// The private, encrypted patient calendar of the signed-in user. Reads and writes only that user's rows (the
// table policies enforce it), encrypts every name/phone/note/summary before it leaves the browser, and decrypts
// after loading. The decrypted data lives only in this page's memory.
import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { addDays, type ApptLike, type ApptStatus, type CalendarItem, type SeriesLike } from '@/lib/calendar';
import { createVault, decryptJSON, encryptJSON, resetPassword, rotateRecoveryKey, unlockWithPassword, type VaultRecord } from '@/lib/vault';
import { forgetKey, recallKey, rememberKey } from '@/lib/vaultSession';

export interface Patient {
  id: string;
  active: boolean;
  name: string;
  phone: string | null;
  notes: string | null;
}
export type PatientFields = Pick<Patient, 'name' | 'phone' | 'notes'>;

/** A private appointment, decrypted and shaped like the grid expects (client_id = patient id). */
export type PrivateAppt = ApptLike;
export type PrivateSeries = SeriesLike;
export type PrivateItem = CalendarItem<PrivateAppt, PrivateSeries>;

export interface PrivateData {
  patients: Patient[];
  series: PrivateSeries[];
  appointments: PrivateAppt[];
  unreadable: number;   // rows that failed to decrypt (should be 0)
}

const KEY = ['private-calendar'];

async function loadDecrypted(dek: CryptoKey): Promise<PrivateData> {
  const [p, s, a] = await Promise.all([
    supabase.from('private_patients').select('*').order('created_at'),
    supabase.from('private_appointment_series').select('*').order('start_date'),
    supabase.from('private_appointments').select('*').order('appt_date'),
  ]);
  const err = p.error ?? s.error ?? a.error;
  if (err) throw new Error(err.message);
  let unreadable = 0;

  const patients: Patient[] = [];
  for (const row of p.data ?? []) {
    try {
      const f = await decryptJSON<PatientFields>(dek, row.enc);
      patients.push({ id: row.id, active: row.active, name: f.name, phone: f.phone ?? null, notes: f.notes ?? null });
    } catch {
      unreadable++;
      patients.push({ id: row.id, active: row.active, name: '(לא ניתן לפענח)', phone: null, notes: null });
    }
  }
  patients.sort((x, y) => x.name.localeCompare(y.name, 'he'));

  const appointments: PrivateAppt[] = [];
  for (const row of a.data ?? []) {
    let summary: string | null = null;
    if (row.enc_summary) {
      try { summary = (await decryptJSON<{ summary: string }>(dek, row.enc_summary)).summary; } catch { unreadable++; summary = '(לא ניתן לפענח)'; }
    }
    appointments.push({
      id: row.id, client_id: row.patient_id, title: null, appt_date: row.appt_date, start_time: row.start_time,
      duration_min: row.duration_min, series_id: row.series_id, original_date: row.original_date, status: row.status, summary,
    });
  }

  const series: PrivateSeries[] = (s.data ?? []).map((r) => ({
    id: r.id, client_id: r.patient_id, title: null, start_date: r.start_date, end_date: r.end_date,
    start_time: r.start_time, duration_min: r.duration_min, interval_weeks: r.interval_weeks,
  }));

  return { patients, series, appointments, unreadable };
}

const fail = (what: string, message: string) => {
  toast.error(`${what} נכשלה: ${message}`);
  return false;
};

export function usePrivateCalendar(userId: string | null) {
  const qc = useQueryClient();
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [checkedDevice, setCheckedDevice] = useState(false);

  const vault = useQuery({
    queryKey: ['private-calendar-vault', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('private_calendar_keys').select('*').maybeSingle();
      if (error) throw new Error(error.message);
      return data as (VaultRecord & { owner_id: string }) | null;
    },
  });

  // A key unlocked earlier on this device (within UNLOCK_HOURS) opens the calendar without the password.
  useEffect(() => {
    let live = true;
    setDek(null);
    setCheckedDevice(false);
    if (!userId) return;
    recallKey(userId).then((k) => { if (live) { setDek(k); setCheckedDevice(true); } });
    return () => { live = false; };
  }, [userId]);

  const data = useQuery({
    queryKey: [...KEY, userId],
    enabled: !!dek && !!userId,
    queryFn: () => loadDecrypted(dek!),
    staleTime: 60_000,
  });

  // A remembered key that no longer opens the stored data (e.g. the password was reset elsewhere) is dropped.
  useEffect(() => {
    if (data.data && data.data.unreadable > 0 && data.data.unreadable === data.data.patients.length + data.data.appointments.length) {
      if (userId) forgetKey(userId);
      setDek(null);
    }
  }, [data.data, userId]);

  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const open = async (k: CryptoKey) => {
    if (userId) await rememberKey(userId, k);
    setDek(k);
  };

  async function setup(password: string): Promise<string | null> {
    const { record, recoveryKey, dek: k } = await createVault(password);
    const { error } = await supabase.from('private_calendar_keys').insert(record);
    if (error) { fail('ההגדרה', error.message); return null; }
    await qc.invalidateQueries({ queryKey: ['private-calendar-vault'] });
    await open(k);
    return recoveryKey;
  }

  async function unlock(password: string): Promise<boolean> {
    if (!vault.data) return false;
    try {
      await open(await unlockWithPassword(vault.data, password));
      return true;
    } catch {
      return false;
    }
  }

  async function recover(recoveryKey: string, newPassword: string): Promise<'ok' | 'bad_key' | 'error'> {
    if (!vault.data) return 'error';
    let res;
    try { res = await resetPassword(vault.data, recoveryKey, newPassword); } catch { return 'bad_key'; }
    const { error } = await supabase.from('private_calendar_keys')
      .update({ ...res.update, updated_at: new Date().toISOString() }).eq('owner_id', vault.data.owner_id);
    if (error) { fail('שינוי הסיסמה', error.message); return 'error'; }
    await qc.invalidateQueries({ queryKey: ['private-calendar-vault'] });
    await open(res.dek);
    return 'ok';
  }

  /** A new recovery key (the previous one stops working). Null on a wrong password or failure. */
  async function newRecovery(password: string): Promise<string | null> {
    if (!vault.data) return null;
    let res;
    try { res = await rotateRecoveryKey(vault.data, password); } catch { return null; }
    const { error } = await supabase.from('private_calendar_keys')
      .update({ ...res.update, updated_at: new Date().toISOString() }).eq('owner_id', vault.data.owner_id);
    if (error) { fail('יצירת המפתח', error.message); return null; }
    await qc.invalidateQueries({ queryKey: ['private-calendar-vault'] });
    return res.recoveryKey;
  }

  const lock = useCallback(async () => {
    if (userId) await forgetKey(userId);
    setDek(null);
    qc.removeQueries({ queryKey: KEY });
  }, [qc, userId]);

  async function savePatient(f: PatientFields, id?: string, active = true): Promise<boolean> {
    if (!dek) return false;
    const values = { enc: await encryptJSON(dek, f), active, updated_at: new Date().toISOString() };
    const { error } = id
      ? await supabase.from('private_patients').update(values).eq('id', id)
      : await supabase.from('private_patients').insert(values);
    if (error) return fail('השמירה', error.message);
    await refresh();
    return true;
  }

  async function create(n: { patient_id: string; date: string; start_time: string; duration_min: number; repeat_weeks: number; end_date: string | null }): Promise<boolean> {
    const base = { patient_id: n.patient_id, start_time: n.start_time, duration_min: n.duration_min };
    const { error } = n.repeat_weeks > 0
      ? await supabase.from('private_appointment_series').insert({ ...base, start_date: n.date, end_date: n.end_date, interval_weeks: n.repeat_weeks })
      : await supabase.from('private_appointments').insert({ ...base, appt_date: n.date });
    if (error) return fail('השמירה', error.message);
    await refresh();
    return true;
  }

  async function saveOccurrence(item: PrivateItem, p: { status: ApptStatus; summary: string | null; appt_date: string; start_time: string; duration_min: number }): Promise<boolean> {
    if (!dek) return false;
    const values = {
      status: p.status, appt_date: p.appt_date, start_time: p.start_time, duration_min: p.duration_min,
      enc_summary: p.summary ? await encryptJSON(dek, { summary: p.summary }) : null,
      updated_at: new Date().toISOString(),
    };
    const { error } = item.appt
      ? await supabase.from('private_appointments').update(values).eq('id', item.appt.id)
      : await supabase.from('private_appointments').insert({
        ...values, patient_id: item.clientId!, series_id: item.series?.id ?? null, original_date: item.originalDate,
      });
    if (error) return fail('השמירה', error.message);
    await refresh();
    return true;
  }

  async function deleteSingle(item: PrivateItem): Promise<boolean> {
    if (!item.appt) return true;
    const { error } = await supabase.from('private_appointments').delete().eq('id', item.appt.id);
    if (error) return fail('המחיקה', error.message);
    await refresh();
    return true;
  }

  async function endSeries(item: PrivateItem): Promise<boolean> {
    const s = item.series!;
    const fromDate = item.originalDate ?? item.date;
    const del = await supabase.from('private_appointments').delete()
      .eq('series_id', s.id).eq('status', 'scheduled').gte('appt_date', fromDate);
    if (del.error) return fail('העדכון', del.error.message);
    const lastDay = addDays(fromDate, -1);
    const { error } = lastDay < s.start_date
      ? await supabase.from('private_appointment_series').delete().eq('id', s.id)
      : await supabase.from('private_appointment_series').update({ end_date: lastDay, updated_at: new Date().toISOString() }).eq('id', s.id);
    if (error) return fail('העדכון', error.message);
    await refresh();
    return true;
  }

  return {
    vault, data, unlocked: !!dek, checkedDevice,
    setup, unlock, recover, newRecovery, lock, savePatient, create, saveOccurrence, deleteSingle, endSeries,
  };
}
