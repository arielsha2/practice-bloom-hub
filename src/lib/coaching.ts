// Pure logic for the admin coaching records (/admin/coaching). Everything shown as a number is computed here from
// the stored rows; nothing like "sessions left" is ever stored. No React, no Supabase: unit-testable on its own.
import type { Tables } from '@/integrations/supabase/types';

export type CoachingClient = Tables<'coaching_clients'>;
export type CoachingPackage = Tables<'coaching_packages'>;
export type CoachingSession = Tables<'coaching_sessions'>;
export type CoachingPayment = Tables<'coaching_payments'>;
export type CoachingTask = Tables<'coaching_tasks'>;
export type CoachingSnapshot = Tables<'coaching_clinic_snapshots'>;

export interface CoachingData {
  clients: CoachingClient[];
  packages: CoachingPackage[];
  sessions: CoachingSession[];
  payments: CoachingPayment[];
  tasks: CoachingTask[];
  snapshots: CoachingSnapshot[];
}

/** The reminder shows when this many sessions (or fewer) are left on an active card. */
export const REMINDER_SESSIONS_LEFT = 2;
/** An active client with no held session for this many days shows on the attention list. */
export const QUIET_DAYS = 21;

export const PAYMENT_METHODS: { value: string; label: string }[] = [
  { value: 'bank_transfer', label: 'העברה בנקאית' },
  { value: 'grow', label: 'Grow (כרטיס אשראי)' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'bit', label: 'ביט' },
  { value: 'cash', label: 'מזומן' },
  { value: 'check', label: "צ'ק" },
  { value: 'other', label: 'אחר' },
];
export const methodLabel = (m: string | null) => PAYMENT_METHODS.find((x) => x.value === m)?.label ?? (m || '—');

export const CLIENT_STATUS_LABEL: Record<string, string> = { active: 'פעיל', paused: 'מושהה', ended: 'הסתיים' };
export const END_DECISION_LABEL: Record<string, string> = { renew: 'חידוש', end: 'סיום', other: 'אחר' };

/** Today as YYYY-MM-DD in local time (dates in these tables are plain `date` columns). */
export function todayISO(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '—';
  const [y, m, day] = d.slice(0, 10).split('-');
  return `${day}.${m}.${y}`;
}

export function formatMoney(amount: number | null | undefined, currency = 'ILS'): string {
  if (amount == null) return '—';
  const sym = currency === 'ILS' ? '₪' : currency === 'USD' ? '$' : `${currency} `;
  return `${sym}${Number(amount).toLocaleString('he-IL', { maximumFractionDigits: 2 })}`;
}

function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((Date.parse(toISO) - Date.parse(fromISO)) / 86_400_000);
}

export type CardStage = 'ok' | 'soon' | 'last' | 'done';

export interface PackageUsage {
  pkg: CoachingPackage;
  held: number;        // sessions that happened (cancelled ones do not count)
  cancelled: number;
  left: number;        // never below 0
  over: number;        // held beyond what the card includes
  stage: CardStage;
}

/**
 * The card a session counts on. An explicit package_id wins. A session saved without a card (e.g. entered before
 * the card existed) counts on the client's card that had started by the session date (the latest such), or, if it
 * predates every card, on the earliest card. Returns null when the client has no card at all.
 */
export function effectivePackageId(s: CoachingSession, packages: CoachingPackage[]): string | null {
  if (s.package_id) return s.package_id;
  const mine = packages
    .filter((p) => p.client_id === s.client_id)
    .sort((a, b) => (a.start_date ?? a.created_at).localeCompare(b.start_date ?? b.created_at));
  if (!mine.length) return null;
  const started = mine.filter((p) => (p.start_date ?? p.created_at.slice(0, 10)) <= s.session_date);
  return (started.length ? started[started.length - 1] : mine[0]).id;
}

export function packageUsage(pkg: CoachingPackage, sessions: CoachingSession[], packages: CoachingPackage[] = [pkg]): PackageUsage {
  const all = packages.some((p) => p.id === pkg.id) ? packages : [...packages, pkg];
  const mine = sessions.filter((s) => effectivePackageId(s, all) === pkg.id);
  const held = mine.filter((s) => s.status === 'held').length;
  const cancelled = mine.length - held;
  const left = Math.max(0, pkg.sessions_included - held);
  const over = Math.max(0, held - pkg.sessions_included);
  const stage: CardStage = left === 0 ? 'done' : left === 1 ? 'last' : left <= REMINDER_SESSIONS_LEFT ? 'soon' : 'ok';
  return { pkg, held, cancelled, left, over, stage };
}

const byNewest = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);

/** The card a new session belongs to by default: the newest active one. */
export function currentPackage(clientId: string, packages: CoachingPackage[]): CoachingPackage | null {
  const mine = packages.filter((p) => p.client_id === clientId).sort(byNewest);
  return mine.find((p) => p.status === 'active') ?? null;
}

/** Number of each held session inside its card, in date order (1-based). Cancelled sessions get no number. */
export function sessionNumbers(sessions: CoachingSession[], packages: CoachingPackage[] = []): Map<string, number> {
  const out = new Map<string, number>();
  const groups = new Map<string, CoachingSession[]>();
  for (const s of sessions) {
    if (s.status !== 'held') continue;
    const key = effectivePackageId(s, packages) ?? `none:${s.client_id}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  for (const list of groups.values()) {
    list
      .sort((a, b) => a.session_date.localeCompare(b.session_date) || a.created_at.localeCompare(b.created_at))
      .forEach((s, i) => out.set(s.id, i + 1));
  }
  return out;
}

export interface PaymentSummary {
  paid: number;
  pending: number;
  nextPending: CoachingPayment | null;
  overdue: CoachingPayment[];
}

/** Sums in shekels only; payments in another currency are listed but never added to shekels. */
export function paymentSummary(payments: CoachingPayment[], today: string): PaymentSummary {
  const ils = payments.filter((p) => p.currency === 'ILS');
  const pendingList = payments
    .filter((p) => p.status === 'pending')
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  return {
    paid: ils.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0),
    pending: ils.filter((p) => p.status === 'pending').reduce((s, p) => s + Number(p.amount), 0),
    nextPending: pendingList[0] ?? null,
    overdue: pendingList.filter((p) => p.due_date != null && p.due_date < today),
  };
}

export interface ClientRow {
  client: CoachingClient;
  usage: PackageUsage | null;     // of the current (active) card
  lastSession: string | null;     // date of the last held session
  payments: PaymentSummary;
  openTasks: number;
}

export function clientRows(data: CoachingData, today: string): ClientRow[] {
  return data.clients.map((client) => {
    const pkg = currentPackage(client.id, data.packages);
    const sessions = data.sessions.filter((s) => s.client_id === client.id);
    const held = sessions.filter((s) => s.status === 'held').map((s) => s.session_date).sort();
    return {
      client,
      usage: pkg ? packageUsage(pkg, data.sessions, data.packages) : null,
      lastSession: held.length ? held[held.length - 1] : null,
      payments: paymentSummary(data.payments.filter((p) => p.client_id === client.id), today),
      openTasks: data.tasks.filter((t) => t.client_id === client.id && !t.done).length,
    };
  });
}

export type AttentionKind =
  | 'card_ending' | 'payment_overdue' | 'payment_soon' | 'receipt_missing' | 'recording' | 'task_overdue' | 'quiet';

export interface AttentionItem {
  kind: AttentionKind;
  clientId: string;
  clientName: string;
  text: string;
  priority: number; // lower = more urgent
  refId?: string;   // the package / payment / session / task it is about
}

export function attentionItems(data: CoachingData, today: string): AttentionItem[] {
  const items: AttentionItem[] = [];
  const name = (id: string) => data.clients.find((c) => c.id === id)?.full_name ?? '—';
  const activeClient = (id: string) => data.clients.find((c) => c.id === id)?.status === 'active';

  for (const pkg of data.packages) {
    if (pkg.status !== 'active' || pkg.end_decision) continue;
    const u = packageUsage(pkg, data.sessions, data.packages);
    if (u.stage === 'ok') continue;
    const text =
      u.left === 0
        ? `הכרטיסיה הסתיימה (${u.held} מתוך ${pkg.sessions_included}). צריך להחליט: חידוש או סיום`
        : u.left === 1
          ? `נשארה פגישה אחת בכרטיסיה. זה הזמן לדבר על המשך`
          : `נשארו ${u.left} פגישות בכרטיסיה. זה הזמן לדבר על המשך`;
    items.push({ kind: 'card_ending', clientId: pkg.client_id, clientName: name(pkg.client_id), text, priority: u.left, refId: pkg.id });
  }

  for (const p of data.payments) {
    if (p.status !== 'pending' || !p.due_date) continue;
    const d = daysBetween(today, p.due_date);
    if (d < 0) {
      items.push({ kind: 'payment_overdue', clientId: p.client_id, clientName: name(p.client_id), priority: 0, refId: p.id,
        text: `תשלום של ${formatMoney(p.amount, p.currency)} היה צריך להגיע ב-${formatDate(p.due_date)} (${methodLabel(p.method)})` });
    } else if (d <= 7) {
      items.push({ kind: 'payment_soon', clientId: p.client_id, clientName: name(p.client_id), priority: 4, refId: p.id,
        text: `תשלום של ${formatMoney(p.amount, p.currency)} צפוי ב-${formatDate(p.due_date)} (${methodLabel(p.method)})` });
    }
  }

  for (const p of data.payments) {
    if (p.status === 'paid' && !p.receipt_issued) {
      items.push({ kind: 'receipt_missing', clientId: p.client_id, clientName: name(p.client_id), priority: 2, refId: p.id,
        text: `שולמו ${formatMoney(p.amount, p.currency)}${p.paid_date ? ` ב-${formatDate(p.paid_date)}` : ''} ועוד לא הופקה קבלה` });
    }
  }

  for (const s of data.sessions) {
    if (s.status === 'held' && s.recorded && !s.uploaded_to_drive) {
      items.push({ kind: 'recording', clientId: s.client_id, clientName: name(s.client_id), priority: 3, refId: s.id,
        text: `ההקלטה מהפגישה ב-${formatDate(s.session_date)} עוד לא עלתה לדרייב` });
    }
  }

  for (const t of data.tasks) {
    if (!t.done && t.due_date && t.due_date < today) {
      items.push({ kind: 'task_overdue', clientId: t.client_id, clientName: name(t.client_id), priority: 5, refId: t.id,
        text: `משימה שעבר התאריך שלה (${formatDate(t.due_date)}): ${t.title}` });
    }
  }

  for (const c of data.clients) {
    if (!activeClient(c.id) || !currentPackage(c.id, data.packages)) continue;
    const held = data.sessions.filter((s) => s.client_id === c.id && s.status === 'held').map((s) => s.session_date).sort();
    const last = held[held.length - 1];
    if (last && daysBetween(last, today) >= QUIET_DAYS) {
      items.push({ kind: 'quiet', clientId: c.id, clientName: c.full_name, priority: 6,
        text: `לא הייתה פגישה כבר ${daysBetween(last, today)} ימים (האחרונה ב-${formatDate(last)})` });
    }
  }

  return items.sort((a, b) => a.priority - b.priority || a.clientName.localeCompare(b.clientName, 'he'));
}
