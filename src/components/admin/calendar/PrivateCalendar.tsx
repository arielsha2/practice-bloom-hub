// The signed-in user's own encrypted patient calendar (Ariel's). Everything here is decrypted in this browser;
// see usePrivateCalendar and lib/vault. Nothing on this screen is visible to any other user, admins included.
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { addDays, itemsBetween, needsMarking, weekStart } from '@/lib/calendar';
import { todayISO } from '@/lib/coaching';
import { usePrivateCalendar, type Patient, type PrivateItem } from '@/hooks/usePrivateCalendar';
import { RecordDialog, type FieldSpec } from '@/components/admin/coaching/RecordDialog';
import { AppointmentDialog } from './AppointmentDialog';
import { REPEAT_OPTIONS, WeekGrid, WeekNav } from './WeekGrid';
import { RecoveryKeyScreen, SetupScreen, UnlockScreen } from './VaultScreens';
import { KeyRound, Lock, Plus, Users } from 'lucide-react';

const PATIENT_FIELDS = (editing: boolean): FieldSpec[] => [
  { key: 'name', label: 'שם', type: 'text', required: true },
  { key: 'phone', label: 'טלפון', type: 'tel' },
  { key: 'notes', label: 'הערות', type: 'textarea' },
  ...(editing ? [{ key: 'active', label: 'פעיל (מופיע ברשימה לשיבוץ)', type: 'checkbox' as const }] : []),
];

export function PrivateCalendar({ userId, email }: { userId: string; email: string | null }) {
  const cal = usePrivateCalendar(userId);
  const today = todayISO();
  const [week, setWeek] = useState(() => weekStart(today));
  const [open, setOpen] = useState<PrivateItem | null>(null);
  const [adding, setAdding] = useState<Record<string, unknown> | null>(null);
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [patientsOpen, setPatientsOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | 'new' | null>(null);
  const [rotateOpen, setRotateOpen] = useState(false);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const data = cal.data.data;
  const items = useMemo(
    () => (data ? itemsBetween(days[0], days[6], data.series, data.appointments) : []),
    [data, days],
  );
  const patients = data?.patients ?? [];
  const nameOf = (it: PrivateItem) => patients.find((p) => p.id === it.clientId)?.name ?? '—';

  if (cal.vault.isLoading || !cal.checkedDevice) {
    return <Card><CardContent className="p-8 text-center text-muted-foreground">טוען…</CardContent></Card>;
  }
  if (cal.vault.error) {
    return <Card><CardContent className="p-4 text-sm text-destructive">שגיאה בטעינה: {(cal.vault.error as Error).message}</CardContent></Card>;
  }
  if (shownKey) {
    return <RecoveryKeyScreen recoveryKey={shownKey} email={email} onDone={() => setShownKey(null)} />;
  }
  if (!cal.vault.data) {
    return <SetupScreen onSetup={async (pw) => { const k = await cal.setup(pw); if (k) setShownKey(k); }} />;
  }
  if (!cal.unlocked) {
    return <UnlockScreen onUnlock={cal.unlock} onRecover={cal.recover} />;
  }

  const active = patients.filter((p) => p.active);
  const newFields: FieldSpec[] = [
    { key: 'patient_id', label: 'מטופל', type: 'select', required: true, options: active.map((p) => ({ value: p.id, label: p.name })) },
    { key: 'date', label: 'תאריך', type: 'date', required: true },
    { key: 'start_time', label: 'שעה', type: 'time', required: true },
    { key: 'duration_min', label: 'משך בדקות', type: 'number', required: true },
    { key: 'repeat_weeks', label: 'חזרה', type: 'select', required: true, options: REPEAT_OPTIONS },
    { key: 'end_date', label: 'עד תאריך (לא חובה)', type: 'date', showIf: (v) => v.repeat_weeks !== '0' },
  ];
  const startAdding = (date: string, time: string) => {
    if (!active.length) { toast.message('קודם מוסיפים מטופל ברשימת המטופלים'); setPatientsOpen(true); return; }
    setAdding({ date, start_time: time, duration_min: 50, repeat_weeks: '0' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Button onClick={() => startAdding(today, '10:00')}><Plus className="w-4 h-4 ml-1" />פגישה חדשה</Button>
        <Button variant="outline" onClick={() => setPatientsOpen(true)}><Users className="w-4 h-4 ml-1" />המטופלים ({active.length})</Button>
        <Button variant="ghost" onClick={() => setRotateOpen(true)}><KeyRound className="w-4 h-4 ml-1" />מפתח שחזור חדש</Button>
        <Button variant="ghost" onClick={cal.lock}><Lock className="w-4 h-4 ml-1" />נעילה</Button>
      </div>

      <WeekNav
        days={days} today={today} unmarked={items.filter((it) => needsMarking(it, today)).length}
        onPrev={() => setWeek(addDays(week, -7))} onNext={() => setWeek(addDays(week, 7))} onToday={() => setWeek(weekStart(today))}
      />
      {cal.data.error && <Card><CardContent className="p-4 text-sm text-destructive">שגיאה בטעינה: {(cal.data.error as Error).message}</CardContent></Card>}
      {data && data.unreadable > 0 && (
        <Card><CardContent className="p-4 text-sm text-destructive">{data.unreadable} רשומות לא נפתחו עם המפתח הנוכחי.</CardContent></Card>
      )}

      <WeekGrid days={days} today={today} items={items} nameOf={nameOf} onSlot={startAdding} onItem={setOpen} />

      <AppointmentDialog
        item={open}
        name={open ? nameOf(open) : ''}
        summaryNote="הסיכום מוצפן במכשיר שלך ורק המשתמש שלך יכול לקרוא אותו."
        onClose={() => setOpen(null)}
        onSave={cal.saveOccurrence}
        onDeleteSingle={cal.deleteSingle}
        onEndSeries={cal.endSeries}
      />

      <RecordDialog
        open={!!adding}
        onOpenChange={(o) => !o && setAdding(null)}
        title="פגישה חדשה"
        fields={newFields}
        initial={adding ?? {}}
        onSubmit={async (v) => {
          const repeat = Number(v.repeat_weeks ?? 0);
          return cal.create({
            patient_id: v.patient_id as string,
            date: v.date as string,
            start_time: v.start_time as string,
            duration_min: Number(v.duration_min) || 50,
            repeat_weeks: repeat,
            end_date: repeat > 0 ? ((v.end_date as string) ?? null) : null,
          });
        }}
      />

      <Dialog open={patientsOpen} onOpenChange={setPatientsOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle className="text-right">המטופלים שלי</DialogTitle></DialogHeader>
          <Button variant="outline" onClick={() => setEditPatient('new')}><Plus className="w-4 h-4 ml-1" />מטופל חדש</Button>
          {patients.length === 0 ? (
            <p className="text-sm text-muted-foreground">עוד אין מטופלים.</p>
          ) : (
            <ul className="divide-y divide-border">
              {patients.map((p) => (
                <li key={p.id}>
                  <button type="button" className="w-full text-right py-2 hover:bg-accent/40 rounded px-2" onClick={() => setEditPatient(p)}>
                    <span className={p.active ? 'font-medium' : 'text-muted-foreground'}>{p.name}</span>
                    {p.phone && <span className="text-xs text-muted-foreground mr-2" dir="ltr">{p.phone}</span>}
                    {!p.active && <span className="text-xs text-muted-foreground mr-2">(לא פעיל)</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">השמות, הטלפונים וההערות מוצפנים במכשיר שלך לפני השמירה.</p>
        </DialogContent>
      </Dialog>

      <RecordDialog
        open={!!editPatient}
        onOpenChange={(o) => !o && setEditPatient(null)}
        title={editPatient === 'new' ? 'מטופל חדש' : 'עריכת מטופל'}
        fields={PATIENT_FIELDS(editPatient !== 'new')}
        initial={editPatient && editPatient !== 'new' ? { ...editPatient } : {}}
        onSubmit={async (v) => {
          const f = { name: v.name as string, phone: (v.phone as string) ?? null, notes: (v.notes as string) ?? null };
          return editPatient && editPatient !== 'new'
            ? cal.savePatient(f, editPatient.id, !!v.active)
            : cal.savePatient(f);
        }}
      />

      <RotateRecoveryDialog
        open={rotateOpen}
        onOpenChange={setRotateOpen}
        onRotate={async (pw) => {
          const k = await cal.newRecovery(pw);
          if (k) { setRotateOpen(false); setShownKey(k); }
          return !!k;
        }}
      />
    </div>
  );
}

function RotateRecoveryDialog({ open, onOpenChange, onRotate }: {
  open: boolean; onOpenChange: (o: boolean) => void; onRotate: (password: string) => Promise<boolean>;
}) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); setPw(''); setErr(null); }}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader><DialogTitle className="text-right">מפתח שחזור חדש</DialogTitle></DialogHeader>
        <form
          className="space-y-3 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await onRotate(pw);
            setBusy(false);
            if (!ok) setErr('הסיסמה לא נכונה');
          }}
        >
          <p className="text-muted-foreground">למקרה שמפתח השחזור הקודם אבד. המפתח הקודם יפסיק לעבוד.</p>
          <div className="space-y-1.5">
            <Label htmlFor="rot-pw">סיסמת ההצפנה הנוכחית</Label>
            <Input id="rot-pw" type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(null); }} />
          </div>
          {err && <p className="text-destructive">{err}</p>}
          <Button type="submit" disabled={busy || !pw}>{busy ? 'יוצר…' : 'יצירת מפתח חדש'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
