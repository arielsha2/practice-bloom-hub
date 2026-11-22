// One therapist's coaching file: contact details, the current card with sessions left, and tabs for sessions,
// payments, tasks, clinic status and past cards.
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  CLIENT_STATUS_LABEL, currentPackage, effectivePackageId, END_DECISION_LABEL, formatDate, formatMoney, methodLabel, packageUsage,
  paymentSummary, REMINDER_SESSIONS_LEFT, sessionNumbers, todayISO, type CoachingData,
} from '@/lib/coaching';
import type { CoachingTable } from '@/hooks/useCoachingData';
import { CardBar } from './CardProgress';
import { RecordDialog, type FieldSpec } from './RecordDialog';
import {
  CLIENT_FIELDS, PACKAGE_FIELDS, PAYMENT_FIELDS, SESSION_FIELDS, SNAPSHOT_FIELDS, TASK_FIELDS,
} from './coachingFields';
import { ArrowRight, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';

type Save = (table: CoachingTable, values: Record<string, unknown>, id?: string) => Promise<string | null>;
type Remove = (table: CoachingTable, id: string) => Promise<boolean>;

interface EditState {
  table: CoachingTable;
  title: string;
  fields: FieldSpec[];
  initial: Record<string, unknown>;
  id?: string;
  /** Runs after a successful save (e.g. close the previous card when renewing). */
  after?: (id: string) => Promise<void>;
}

export function CoachingClientFile({ clientId, data, save, remove }: {
  clientId: string; data: CoachingData; save: Save; remove: Remove;
}) {
  const navigate = useNavigate();
  const today = todayISO();
  const [edit, setEdit] = useState<EditState | null>(null);
  const [toDelete, setToDelete] = useState<{ table: CoachingTable; id: string; what: string } | null>(null);

  const client = data.clients.find((c) => c.id === clientId);
  const packages = useMemo(
    () => data.packages.filter((p) => p.client_id === clientId).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [data.packages, clientId],
  );
  const sessions = useMemo(
    () => data.sessions.filter((s) => s.client_id === clientId)
      .sort((a, b) => b.session_date.localeCompare(a.session_date) || b.created_at.localeCompare(a.created_at)),
    [data.sessions, clientId],
  );
  const payments = data.payments.filter((p) => p.client_id === clientId);
  const tasks = data.tasks.filter((t) => t.client_id === clientId)
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));
  const snapshots = data.snapshots.filter((s) => s.client_id === clientId)
    .sort((a, b) => b.snapshot_date.localeCompare(a.snapshot_date));

  if (!client) {
    return (
      <Card><CardContent className="p-6 space-y-3">
        <p>המטפל לא נמצא.</p>
        <Button variant="outline" asChild><Link to="/admin/coaching">חזרה לרשימה</Link></Button>
      </CardContent></Card>
    );
  }

  const current = currentPackage(clientId, data.packages);
  const usage = current ? packageUsage(current, data.sessions, data.packages) : null;
  const numbers = sessionNumbers(data.sessions, data.packages);
  const pay = paymentSummary(payments, today);
  const pkgTitle = (id: string | null) => packages.find((p) => p.id === id)?.title ?? '—';
  const packageOptions = packages.map((p) => ({ value: p.id, label: `${p.title}${p.status === 'ended' ? ' (הסתיימה)' : ''}` }));
  const sessionOptions = sessions.map((s) => ({ value: s.id, label: `${formatDate(s.session_date)}${numbers.get(s.id) ? ` (פגישה ${numbers.get(s.id)})` : ''}` }));
  const withClient = (v: Record<string, unknown>) => ({ ...v, client_id: clientId });

  const openNewPackage = (renewFrom?: string) =>
    setEdit({
      table: 'coaching_packages',
      title: renewFrom ? 'כרטיסיה חדשה (חידוש)' : 'כרטיסיה חדשה',
      fields: PACKAGE_FIELDS,
      initial: {
        title: current?.title ?? 'כרטיסיה',
        sessions_included: current?.sessions_included ?? 10,
        total_price: current?.total_price ?? '',
        start_date: today,
      },
      after: renewFrom
        ? async () => { await save('coaching_packages', { status: 'ended', end_decision: 'renew' }, renewFrom); }
        : undefined,
    });

  const closeCard = (decision: 'end' | 'other') =>
    current && save('coaching_packages', { status: 'ended', end_decision: decision }, current.id);

  const showDecision = usage && usage.left <= REMINDER_SESSIONS_LEFT && !current?.end_decision;

  return (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/coaching')} aria-label="חזרה לרשימה">
            <ArrowRight className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-serif font-semibold">{client.full_name}</h1>
            <p className="text-sm text-muted-foreground">
              {[client.profession, client.city, CLIENT_STATUS_LABEL[client.status]].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEdit({ table: 'coaching_clients', title: 'עריכת פרטים', fields: CLIENT_FIELDS, initial: client, id: client.id })}>
            <Pencil className="w-4 h-4 ml-1" />עריכת פרטים
          </Button>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setToDelete({ table: 'coaching_clients', id: client.id, what: `את ${client.full_name} וכל הנתונים שלו` })}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">פרטי קשר</CardTitle></CardHeader>
          <CardContent className="text-sm space-y-1.5">
            <div>טלפון: {client.phone ? <a href={`tel:${client.phone}`} dir="ltr" className="underline">{client.phone}</a> : '—'}</div>
            <div>אימייל: {client.email ? <a href={`mailto:${client.email}`} dir="ltr" className="underline">{client.email}</a> : '—'}</div>
            <div>הגיע דרך: {client.source || '—'}</div>
            {client.drive_folder_url && (
              <a href={client.drive_folder_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                התיקייה בדרייב <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {client.notes && <p className="text-muted-foreground whitespace-pre-wrap pt-1">{client.notes}</p>}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">{current ? current.title : 'כרטיסיה'}</CardTitle>
              {current && (
                <span className="text-xs text-muted-foreground">
                  {current.start_date && `מ-${formatDate(current.start_date)} · `}{formatMoney(current.total_price, current.currency)}
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {usage ? (
              <>
                <CardBar usage={usage} />
                {showDecision && (
                  <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 space-y-2">
                    <p className="text-sm">
                      {usage.left === 0 ? 'הכרטיסיה הסתיימה. מה הוחלט?' : 'הכרטיסיה מתקרבת לסוף. זה הזמן לדבר על המשך. כשיוחלט, סמני כאן:'}
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      <Button size="sm" onClick={() => openNewPackage(current!.id)}>חידוש (כרטיסיה חדשה)</Button>
                      <Button size="sm" variant="outline" onClick={() => closeCard('end')}>סיום הליווי</Button>
                      <Button size="sm" variant="ghost" onClick={() => closeCard('other')}>אחר</Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">אין כרטיסיה פעילה.</p>
                <Button size="sm" onClick={() => openNewPackage()}><Plus className="w-4 h-4 ml-1" />כרטיסיה חדשה</Button>
              </div>
            )}
            <div className="text-sm text-muted-foreground border-t pt-2">
              שולם עד כה {formatMoney(pay.paid)}
              {pay.pending > 0 && ` · עוד ${formatMoney(pay.pending)} צפוי`}
              {pay.nextPending && ` · התשלום הבא: ${formatDate(pay.nextPending.due_date)} (${methodLabel(pay.nextPending.method)})`}
              {pay.overdue.length > 0 && <span className="text-red-600"> · {pay.overdue.length} באיחור</span>}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sessions" dir="rtl">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="sessions">פגישות ({sessions.length})</TabsTrigger>
          <TabsTrigger value="payments">תשלומים ({payments.length})</TabsTrigger>
          <TabsTrigger value="tasks">משימות ({tasks.filter((t) => !t.done).length} פתוחות)</TabsTrigger>
          <TabsTrigger value="clinic">מצב הקליניקה</TabsTrigger>
          <TabsTrigger value="packages">כרטיסיות ({packages.length})</TabsTrigger>
        </TabsList>

        {/* ---------- sessions ---------- */}
        <TabsContent value="sessions" className="space-y-3">
          <AddButton label="פגישה חדשה" onClick={() => setEdit({
            table: 'coaching_sessions', title: 'פגישה חדשה', fields: SESSION_FIELDS(packageOptions),
            initial: { session_date: today, status: 'held', package_id: current?.id ?? '', recorded: false, uploaded_to_drive: false },
          })} />
          {sessions.length === 0 && <Empty text="עוד לא נרשמו פגישות." />}
          {sessions.map((s) => (
            <Card key={s.id} className={s.status === 'cancelled' ? 'opacity-70' : undefined}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-medium">
                      {s.status === 'held' ? `פגישה ${numbers.get(s.id) ?? ''}` : 'בוטלה'} · {formatDate(s.session_date)}
                    </span>
                    {packages.length > 1 && <span className="text-muted-foreground"> · {pkgTitle(effectivePackageId(s, data.packages))}</span>}
                    {s.status === 'held' && (
                      <span className="text-muted-foreground">
                        {' · '}
                        {!s.recorded ? 'לא הוקלטה' : s.uploaded_to_drive ? 'הוקלטה ועלתה לדרייב' : <span className="text-amber-700 dark:text-amber-400">הוקלטה, עוד לא עלתה לדרייב</span>}
                      </span>
                    )}
                    {s.recording_url && (
                      <a href={s.recording_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline mr-2">
                        הקלטה <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <RowActions
                    onEdit={() => setEdit({ table: 'coaching_sessions', title: 'עריכת פגישה', fields: SESSION_FIELDS(packageOptions), initial: { ...s, package_id: s.package_id ?? '' }, id: s.id })}
                    onDelete={() => setToDelete({ table: 'coaching_sessions', id: s.id, what: `את הפגישה מ-${formatDate(s.session_date)}` })}
                  />
                </div>
                {s.status === 'held' && s.recorded && !s.uploaded_to_drive && (
                  <Button size="sm" variant="outline" onClick={() => save('coaching_sessions', { uploaded_to_drive: true }, s.id)}>סמני שעלתה לדרייב</Button>
                )}
                {s.main_topics && <Field label="תכנים מרכזיים" value={s.main_topics} />}
                {s.insights && <Field label="תובנות" value={s.insights} />}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ---------- payments ---------- */}
        <TabsContent value="payments" className="space-y-3">
          <AddButton label="תשלום חדש" onClick={() => setEdit({
            table: 'coaching_payments', title: 'תשלום חדש', fields: PAYMENT_FIELDS,
            initial: { currency: 'ILS', status: 'paid', paid_date: today, package_id: current?.id ?? null },
          })} />
          {payments.length === 0 && <Empty text="עוד לא נרשמו תשלומים." />}
          {[...payments]
            .sort((a, b) => (b.paid_date ?? b.due_date ?? '').localeCompare(a.paid_date ?? a.due_date ?? ''))
            .map((p) => {
              const late = p.status === 'pending' && p.due_date && p.due_date < today;
              return (
                <Card key={p.id}>
                  <CardContent className="p-4 flex items-start justify-between gap-2">
                    <div className="text-sm space-y-1">
                      <div>
                        <span className="font-medium">{formatMoney(p.amount, p.currency)}</span>
                        {' · '}{methodLabel(p.method)}{' · '}
                        {p.status === 'paid'
                          ? <span className="text-green-700 dark:text-green-400">שולם ב-{formatDate(p.paid_date)}</span>
                          : <span className={late ? 'text-red-600' : 'text-amber-700 dark:text-amber-400'}>
                              {late ? 'באיחור, היה צפוי ב-' : 'צפוי ב-'}{formatDate(p.due_date)}
                            </span>}
                      </div>
                      {p.status === 'paid' && (
                        <div className={p.receipt_issued ? 'text-muted-foreground' : 'text-amber-700 dark:text-amber-400'}>
                          {p.receipt_issued ? `קבלה הופקה${p.receipt_number ? ` (מס' ${p.receipt_number})` : ''}` : 'עוד לא הופקה קבלה'}
                        </div>
                      )}
                      {p.note && <div className="text-muted-foreground">{p.note}</div>}
                      {p.status === 'pending' && (
                        <Button size="sm" variant="outline" onClick={() => save('coaching_payments', { status: 'paid', paid_date: today }, p.id)}>
                          סמני ששולם היום
                        </Button>
                      )}
                      {p.status === 'paid' && !p.receipt_issued && (
                        <Button size="sm" variant="outline" onClick={() => setEdit({
                          table: 'coaching_payments', title: 'הופקה קבלה', id: p.id,
                          fields: [{ key: 'receipt_number', label: 'מספר קבלה (לא חובה)', type: 'text' }],
                          initial: { receipt_number: '' },
                          after: async () => { await save('coaching_payments', { receipt_issued: true }, p.id); },
                        })}>
                          סמני שהופקה קבלה
                        </Button>
                      )}
                    </div>
                    <RowActions
                      onEdit={() => setEdit({ table: 'coaching_payments', title: 'עריכת תשלום', fields: PAYMENT_FIELDS, initial: p, id: p.id })}
                      onDelete={() => setToDelete({ table: 'coaching_payments', id: p.id, what: `את התשלום של ${formatMoney(p.amount, p.currency)}` })}
                    />
                  </CardContent>
                </Card>
              );
            })}
        </TabsContent>

        {/* ---------- tasks ---------- */}
        <TabsContent value="tasks" className="space-y-3">
          <AddButton label="משימה חדשה" onClick={() => setEdit({
            table: 'coaching_tasks', title: 'משימה חדשה', fields: TASK_FIELDS(sessionOptions),
            initial: { session_id: sessions.find((s) => s.status === 'held')?.id ?? '', done: false },
          })} />
          {tasks.length === 0 && <Empty text="עוד לא נרשמו משימות." />}
          {tasks.map((t) => {
            const late = !t.done && t.due_date && t.due_date < today;
            const from = sessions.find((s) => s.id === t.session_id);
            return (
              <Card key={t.id}>
                <CardContent className="p-4 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      className="mt-0.5"
                      checked={t.done}
                      onCheckedChange={(c) => save('coaching_tasks', { done: c === true, done_at: c === true ? new Date().toISOString() : null }, t.id)}
                      aria-label="בוצעה"
                    />
                    <div className="text-sm space-y-0.5">
                      <div className={t.done ? 'line-through text-muted-foreground' : 'font-medium'}>{t.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {from && `מהפגישה ב-${formatDate(from.session_date)}`}
                        {t.due_date && <span className={late ? 'text-red-600' : undefined}>{from ? ' · ' : ''}יעד: {formatDate(t.due_date)}</span>}
                      </div>
                      {t.note && <div className="text-muted-foreground whitespace-pre-wrap">{t.note}</div>}
                    </div>
                  </div>
                  <RowActions
                    onEdit={() => setEdit({ table: 'coaching_tasks', title: 'עריכת משימה', fields: TASK_FIELDS(sessionOptions), initial: { ...t, session_id: t.session_id ?? '' }, id: t.id })}
                    onDelete={() => setToDelete({ table: 'coaching_tasks', id: t.id, what: `את המשימה "${t.title}"` })}
                  />
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* ---------- clinic status ---------- */}
        <TabsContent value="clinic" className="space-y-3">
          <AddButton label="עדכון מצב הקליניקה" onClick={() => setEdit({
            table: 'coaching_clinic_snapshots', title: 'מצב הקליניקה', fields: SNAPSHOT_FIELDS,
            initial: { ...(snapshots[0] ? { ...snapshots[0], id: undefined } : {}), snapshot_date: today },
          })} />
          <p className="text-xs text-muted-foreground">כל עדכון נשמר בנפרד, כך שאפשר לראות איך הקליניקה השתנתה לאורך הליווי.</p>
          {snapshots.length === 0 && <Empty text="עוד לא נרשם מצב הקליניקה." />}
          {snapshots.map((s, i) => (
            <Card key={s.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium text-sm">
                    {formatDate(s.snapshot_date)}{i === 0 && <span className="text-muted-foreground font-normal"> · העדכני</span>}
                  </div>
                  <RowActions
                    onEdit={() => setEdit({ table: 'coaching_clinic_snapshots', title: 'עריכת מצב הקליניקה', fields: SNAPSHOT_FIELDS, initial: s, id: s.id })}
                    onDelete={() => setToDelete({ table: 'coaching_clinic_snapshots', id: s.id, what: `את העדכון מ-${formatDate(s.snapshot_date)}` })}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
                  <div>מטופלים בשבוע: {s.weekly_clients ?? '—'}</div>
                  <div>מחיר לפגישה: {formatMoney(s.session_fee)}</div>
                </div>
                {s.niche && <Field label="נישה" value={s.niche} />}
                {s.referral_sources && <Field label="מאיפה מגיעים מטופלים" value={s.referral_sources} />}
                {s.main_blocker && <Field label="החסם המרכזי" value={s.main_blocker} />}
                {s.notes && <Field label="הערות" value={s.notes} />}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ---------- cards ---------- */}
        <TabsContent value="packages" className="space-y-3">
          {!current && <AddButton label="כרטיסיה חדשה" onClick={() => openNewPackage()} />}
          {packages.length === 0 && <Empty text="עוד אין כרטיסיות." />}
          {packages.map((p) => {
            const u = packageUsage(p, data.sessions, data.packages);
            return (
              <Card key={p.id}>
                <CardContent className="p-4 flex items-start justify-between gap-2">
                  <div className="text-sm space-y-0.5">
                    <div className="font-medium">
                      {p.title} · {p.status === 'active' ? 'פעילה' : `הסתיימה${p.end_decision ? ` (${END_DECISION_LABEL[p.end_decision]})` : ''}`}
                    </div>
                    <div className="text-muted-foreground">
                      היו {u.held} מתוך {p.sessions_included} · {formatMoney(p.total_price, p.currency)}
                      {p.start_date && ` · מ-${formatDate(p.start_date)}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {p.status === 'ended' && !current && (
                      <Button size="sm" variant="ghost" onClick={() => save('coaching_packages', { status: 'active', end_decision: null }, p.id)}>החזרה לפעילה</Button>
                    )}
                    <RowActions
                      onEdit={() => setEdit({ table: 'coaching_packages', title: 'עריכת כרטיסיה', fields: PACKAGE_FIELDS, initial: p, id: p.id })}
                      onDelete={() => setToDelete({ table: 'coaching_packages', id: p.id, what: `את "${p.title}" (הפגישות והתשלומים יישארו, בלי שיוך לכרטיסיה)` })}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>
      </Tabs>

      {edit && (
        <RecordDialog
          open
          onOpenChange={(o) => !o && setEdit(null)}
          title={edit.title}
          fields={edit.fields}
          initial={edit.initial}
          onSubmit={async (v) => {
            const values = edit.table === 'coaching_clients' ? v : withClient(v);
            const id = await save(edit.table, values, edit.id);
            if (id && edit.after) await edit.after(id);
            return !!id;
          }}
        />
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">למחוק?</AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              המחיקה תסיר {toDelete?.what}. אי אפשר לבטל אותה.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-start">
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!toDelete) return;
                const ok = await remove(toDelete.table, toDelete.id);
                if (ok && toDelete.table === 'coaching_clients') navigate('/admin/coaching');
                setToDelete(null);
              }}
            >
              מחיקה
            </AlertDialogAction>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <Button size="sm" onClick={onClick}><Plus className="w-4 h-4 ml-1" />{label}</Button>;
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground py-2">{text}</p>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-sm">
      <span className="text-muted-foreground">{label}: </span>
      <span className="whitespace-pre-wrap">{value}</span>
    </div>
  );
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0">
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit} aria-label="עריכה"><Pencil className="w-4 h-4" /></Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={onDelete} aria-label="מחיקה"><Trash2 className="w-4 h-4" /></Button>
    </div>
  );
}
