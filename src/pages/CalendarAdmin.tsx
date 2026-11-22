// /admin/calendar — weekly calendars (admin only).
//   ?cal=coaching (default): Eliana's coaching calendar, shared by the admins, linked to the coaching cards.
//   ?cal=private: the signed-in user's own end-to-end encrypted patient calendar (Ariel's). Only that user can
//                 read it, other admins included; see components/admin/calendar/PrivateCalendar.
import { useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useCoachingData } from '@/hooks/useCoachingData';
import { useCoachingCalendar } from '@/hooks/useCoachingCalendar';
import { addDays, itemsBetween, needsMarking, weekStart, type CalendarItem } from '@/lib/calendar';
import { currentPackage, packageUsage, todayISO } from '@/lib/coaching';
import { RecordDialog, type FieldSpec } from '@/components/admin/coaching/RecordDialog';
import { AppointmentDialog } from '@/components/admin/calendar/AppointmentDialog';
import { REPEAT_OPTIONS, WeekGrid, WeekNav } from '@/components/admin/calendar/WeekGrid';
import { PrivateCalendar } from '@/components/admin/calendar/PrivateCalendar';
import { Lock, Plus } from 'lucide-react';

export default function CalendarAdmin() {
  const { loading: authLoading, user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const tab = params.get('cal') === 'private' ? 'private' : 'coaching';

  if (authLoading || adminLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">טוען…</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col bg-background" dir="rtl">
      <Header />
      <main className="flex-1 pt-20 pb-16">
        <div className="container mx-auto px-4 max-w-6xl space-y-4">
          <div className="flex gap-1 border-b border-border">
            {([['coaching', 'היומן של אליענה'], ['private', 'היומן הפרטי שלי']] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setParams(k === 'coaching' ? {} : { cal: k }, { replace: true })}
                className={`px-4 py-2 text-sm -mb-px border-b-2 flex items-center gap-1.5 ${tab === k ? 'border-primary text-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                {k === 'private' && <Lock className="w-3.5 h-3.5" />}{label}
              </button>
            ))}
          </div>
          {tab === 'coaching' ? (
            <CoachingCalendar />
          ) : (
            <>
              <div>
                <h1 className="text-3xl font-serif font-semibold text-foreground">היומן הפרטי שלי</h1>
                <p className="text-sm text-muted-foreground mt-1">מוצפן במכשיר שלך. רק המשתמש שלך יכול לראות אותו, גם לא משתמשי אדמין אחרים.</p>
              </div>
              <PrivateCalendar userId={user.id} email={user.email ?? null} />
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function CoachingCalendar() {
  const coaching = useCoachingData(true);
  const calendar = useCoachingCalendar(true);
  const today = todayISO();
  const [week, setWeek] = useState(() => weekStart(today));
  const [open, setOpen] = useState<CalendarItem | null>(null);
  const [adding, setAdding] = useState<Record<string, unknown> | null>(null);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const items = useMemo(
    () => (calendar.data ? itemsBetween(days[0], days[6], calendar.data.series, calendar.data.appointments) : []),
    [calendar.data, days],
  );
  const clients = coaching.data?.clients ?? [];
  const nameOf = (it: CalendarItem) => (it.clientId ? clients.find((c) => c.id === it.clientId)?.full_name ?? '—' : it.title ?? '—');

  const usageFor = (clientId: string | null) => {
    if (!clientId || !coaching.data) return null;
    const pkg = currentPackage(clientId, coaching.data.packages);
    return pkg ? packageUsage(pkg, coaching.data.sessions, coaching.data.packages) : null;
  };

  const newFields: FieldSpec[] = useMemo(() => [
    {
      key: 'client_id', label: 'מטפל בליווי', type: 'select',
      options: clients.filter((c) => c.status !== 'ended').map((c) => ({ value: c.id, label: c.full_name })),
      hint: 'לפגישה שאינה ליווי, להשאיר ריק ולמלא כותרת.',
    },
    { key: 'title', label: 'כותרת', type: 'text', showIf: (v) => !v.client_id },
    { key: 'date', label: 'תאריך', type: 'date', required: true },
    { key: 'start_time', label: 'שעה', type: 'time', required: true },
    { key: 'duration_min', label: 'משך בדקות', type: 'number', required: true },
    { key: 'repeat_weeks', label: 'חזרה', type: 'select', required: true, options: REPEAT_OPTIONS },
    { key: 'end_date', label: 'עד תאריך (לא חובה)', type: 'date', showIf: (v) => v.repeat_weeks !== '0' },
  ], [clients]);

  const error = (calendar.error ?? coaching.error) as Error | null;
  const startAdding = (date: string, time: string) => setAdding({ date, start_time: time, duration_min: 60, repeat_weeks: '0' });

  return (
    <>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-serif font-semibold text-foreground">היומן של אליענה</h1>
          <p className="text-sm text-muted-foreground mt-1">
            פגישות הליווי. פגישה שסומנה "התקיימה" נספרת בכרטיסיה של המטפל. <Link to="/admin/coaching" className="text-primary hover:underline">לליווים האישיים</Link>
          </p>
        </div>
        <Button onClick={() => startAdding(today, '10:00')}><Plus className="w-4 h-4 ml-1" />פגישה חדשה</Button>
      </div>

      <WeekNav
        days={days} today={today} unmarked={items.filter((it) => needsMarking(it, today)).length}
        onPrev={() => setWeek(addDays(week, -7))} onNext={() => setWeek(addDays(week, 7))} onToday={() => setWeek(weekStart(today))}
      />
      {error && <Card><CardContent className="p-4 text-sm text-destructive">שגיאה בטעינה: {error.message}</CardContent></Card>}

      <WeekGrid days={days} today={today} items={items} nameOf={nameOf} onSlot={startAdding} onItem={setOpen} />

      <AppointmentDialog
        item={open}
        name={open ? nameOf(open) : ''}
        href={open?.clientId ? `/admin/coaching/${open.clientId}` : undefined}
        countsOnCard={!!open?.clientId}
        summaryNote={`בלי שמות או פרטים מזהים של מטופלים, רק תיאור כללי.${open?.clientId ? ' הסיכום נשמר גם בתיק המטפל.' : ''}`}
        usage={usageFor(open?.clientId ?? null)}
        onClose={() => setOpen(null)}
        onSave={calendar.saveOccurrence}
        onDeleteSingle={(it) => (it.appt ? calendar.deleteSingle(it.appt) : Promise.resolve(true))}
        onEndSeries={(it) => calendar.endSeries(it.series!, it.originalDate ?? it.date)}
      />

      <RecordDialog
        open={!!adding}
        onOpenChange={(o) => !o && setAdding(null)}
        title="פגישה חדשה"
        fields={newFields}
        initial={adding ?? {}}
        onSubmit={async (v) => {
          if (!v.client_id && !v.title) {
            toast.error('צריך לבחור מטפל או למלא כותרת');
            return false;
          }
          const repeat = Number(v.repeat_weeks ?? 0);
          return calendar.create({
            client_id: (v.client_id as string) ?? null,
            title: (v.title as string) ?? null,
            date: v.date as string,
            start_time: v.start_time as string,
            duration_min: Number(v.duration_min) || 60,
            repeat_weeks: repeat,
            end_date: repeat > 0 ? ((v.end_date as string) ?? null) : null,
          });
        }}
      />
    </>
  );
}
