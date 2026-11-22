// Loads every coaching table at once (a small, admin-only data set) and exposes generic save/delete helpers.
// Every read and write runs under the admin's session; the tables' row policies reject anyone else.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { CoachingData } from '@/lib/coaching';

export type CoachingTable =
  | 'coaching_clients'
  | 'coaching_packages'
  | 'coaching_sessions'
  | 'coaching_payments'
  | 'coaching_tasks'
  | 'coaching_clinic_snapshots';

const KEY = ['admin-coaching'];

async function load(): Promise<CoachingData> {
  const [clients, packages, sessions, payments, tasks, snapshots] = await Promise.all([
    supabase.from('coaching_clients').select('*').order('full_name'),
    supabase.from('coaching_packages').select('*').order('created_at'),
    supabase.from('coaching_sessions').select('*').order('session_date'),
    supabase.from('coaching_payments').select('*').order('due_date', { nullsFirst: false }),
    supabase.from('coaching_tasks').select('*').order('created_at'),
    supabase.from('coaching_clinic_snapshots').select('*').order('snapshot_date'),
  ]);
  const err = [clients, packages, sessions, payments, tasks, snapshots].find((r) => r.error)?.error;
  if (err) throw new Error(err.message);
  return {
    clients: clients.data ?? [],
    packages: packages.data ?? [],
    sessions: sessions.data ?? [],
    payments: payments.data ?? [],
    tasks: tasks.data ?? [],
    snapshots: snapshots.data ?? [],
  };
}

export function useCoachingData(enabled: boolean) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: load, enabled });

  /** Insert when `id` is absent, update otherwise. Returns the saved row id, or null on failure (a toast says why). */
  async function save(table: CoachingTable, values: Record<string, unknown>, id?: string): Promise<string | null> {
    const res = id
      ? await supabase.from(table).update(values as never).eq('id', id).select('id').single()
      : await supabase.from(table).insert(values as never).select('id').single();
    if (res.error) {
      toast.error(`השמירה נכשלה: ${res.error.message}`);
      return null;
    }
    await qc.invalidateQueries({ queryKey: KEY });
    return (res.data as { id: string }).id;
  }

  async function remove(table: CoachingTable, id: string): Promise<boolean> {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      toast.error(`המחיקה נכשלה: ${error.message}`);
      return false;
    }
    await qc.invalidateQueries({ queryKey: KEY });
    return true;
  }

  return { ...query, save, remove };
}
