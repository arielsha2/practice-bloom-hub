// /admin/calendar — Eliana's weekly calendar (admin only). One-time and recurring meetings; clicking a meeting
// marks whether it happened and holds a short summary. Ariel's patient calendar will live in separate
// owner-only, encrypted tables, never here.
import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useCoachingData } from '@/hooks/useCoachingData';
import { useCoachingCalendar } from '@/hooks/useCoachingCalendar';
import {
  addDays, DAY_NAMES, endTime, itemsBetween, minutesOf, needsMarking, weekStart, type CalendarItem,
} from '@/lib/calendar';
import { currentPackage, formatDate, packageUsage, todayISO } from '@/lib/coaching';
import { RecordDialog, type FieldSpec } from '@/components/admin/coaching/RecordDialog';
import { AppointmentDialog } from '@/components/admin/calendar/AppointmentDialog';
import { ChevronLeft, ChevronRight, Plus, Repeat } from 'lucide-react';

const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_PX = 56;

const STATUS_STYLE: Record<string, string> = {
  scheduled: 'bg-sky-50 border-sky-300 text-sky-950',
  held: 'bg-emerald-50 border-emerald-400 text-emerald-950',
  cancelled: 'bg-muted border-border text-muted-foreground line-through',
  no_show: 'bg-rose-50 border-rose-300 text-rose-900',
  unmarked: 'bg-amber-50 border-amber-400 text-amber-950',
};

export default function CalendarAdmin() {
  const { loading: authLoading, user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const enabled = !!user && isAdmin;
  const coaching = useCoachingData(enabled);
  const calendar = useCoachingCalendar(enabled);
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
  const unmarked = items.filter((it) => needsMarking(it, today)).length;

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
    {
      key: 'repeat_weeks', label: 'חזרה', type: 'select', required: true,
      options: [{ value: '0', label: 'חד פעמית' }, { value: '1', label: 'קבועה, כל שבוע' }, { value: '2', label: 'קבועה, כל שבועיים' }],
    },
    { key: 'end_date', label: 'עד תאריך (לא חובה)', type: 'date', showIf: (v) => v.repeat_weeks !== '0' },
  ], [clients]);

  if (authLoading || adminLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">טוען…</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const error = (calendar.error ?? coaching.error) as Error | null;

  return (
    <div className="min-h-screen flex flex-col bg-background" dir="rtl">
      <Header />
      <main className="flex-1 pt-20 pb-16">
        <div className="container mx-auto px-4 max-w-6xl space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-serif font-semibold text-foreground">היומן של אליענה</h1>
              <p className="text-sm text-muted-foreground mt-1">
                פגישות הליווי. פגישה שסומנה "התקיימה" נספרת בכרטיסיה של המטפל. <Link to="/admin/coaching" className="text-primary hover:underline">לליווים האישיים</Link>
              </p>
            </div>
            <Button onClick={() => setAdding({ date: today, start_time: '10:00', duration_min: 60, repeat_weeks: '0' })}>
              <Plus className="w-4 h-4 ml-1" />פגישה חדשה
            </Button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="icon" aria-label="השבוע הקודם" onClick={() => setWeek(addDays(week, -7))}><ChevronRight className="w-4 h-4" /></Button>
            <Button variant="outline" size="icon" aria-label="השבוע הבא" onClick={() => setWeek(addDays(week, 7))}><ChevronLeft className="w-4 h-4" /></Button>
            <Button variant="outline" onClick={() => setWeek(weekStart(today))}>היום</Button>
            <span className="font-medium mr-2">{formatDate(days[0])} – {formatDate(days[6])}</span>
            {unmarked > 0 && (
              <span className="text-sm text-amber-700 mr-auto">{unmarked === 1 ? 'פגישה אחת שעברה עוד לא סומנה' : `${unmarked} פגישות שעברו עוד לא סומנו`}</span>
            )}
          </div>

          {error && <Card><CardContent className="p-4 text-sm text-destructive">שגיאה בטעינה: {error.message}</CardContent></Card>}

          <Card className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border sticky top-0 bg-card z-10">
                <div />
                {days.map((d, i) => (
                  <div key={d} className={`text-center py-2 border-r border-border ${d === today ? 'bg-primary/10' : ''}`}>
                    <div className="text-xs text-muted-foreground">{DAY_NAMES[i]}</div>
                    <div className={`text-sm font-medium ${d === today ? 'text-primary' : ''}`}>{formatDate(d).slice(0, 5)}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-[56px_repeat(7,1fr)]">
                <div>
                  {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
                    <div key={h} style={{ height: HOUR_PX }} className="text-[11px] text-muted-foreground text-center pt-0.5 border-b border-border/60">
                      {String(START_HOUR + h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>
                {days.map((d) => (
                  <div
                    key={d}
                    className={`relative border-r border-border cursor-pointer ${d === today ? 'bg-primary/5' : ''}`}
                    style={{ height: (END_HOUR - START_HOUR) * HOUR_PX }}
                    onClick={(e) => {
                      const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                      const hour = START_HOUR + Math.floor(y / HOUR_PX);
                      const half = y % HOUR_PX >= HOUR_PX / 2 ? '30' : '00';
                      setAdding({ date: d, start_time: `${String(hour).padStart(2, '0')}:${half}`, duration_min: 60, repeat_weeks: '0' });
                    }}
                  >
                    {Array.from({ length: END_HOUR - START_HOUR }, (_, h) => (
                      <div key={h} style={{ height: HOUR_PX }} className="border-b border-border/60" />
                    ))}
                    {items.filter((it) => it.date === d).map((it) => {
                      const top = Math.max(0, ((minutesOf(it.start) - START_HOUR * 60) / 60) * HOUR_PX);
                      const height = Math.max(24, (it.duration / 60) * HOUR_PX - 3);
                      const style = needsMarking(it, today) ? STATUS_STYLE.unmarked : STATUS_STYLE[it.status];
                      return (
                        <button
                          key={it.key}
                          type="button"
                          className={`absolute inset-x-1 rounded-md border px-1.5 py-1 text-right text-xs overflow-hidden hover:shadow-md transition-shadow ${style}`}
                          style={{ top, height }}
                          onClick={(e) => { e.stopPropagation(); setOpen(it); }}
                        >
                          <div className="font-medium truncate flex items-center gap-1">
                            {it.series && <Repeat className="w-3 h-3 shrink-0 opacity-60" />}
                            <span className="truncate">{nameOf(it)}</span>
                          </div>
                          <div className="opacity-75">{it.start}–{endTime(it.start, it.duration)}</div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="flex gap-3 flex-wrap text-xs text-muted-foreground">
            {[['scheduled', 'מתוכננת'], ['unmarked', 'עברה ולא סומנה'], ['held', 'התקיימה'], ['no_show', 'אי-הגעה'], ['cancelled', 'בוטלה']].map(([k, l]) => (
              <span key={k} className="flex items-center gap-1.5"><span className={`inline-block w-3 h-3 rounded border ${STATUS_STYLE[k]}`} />{l}</span>
            ))}
          </div>
        </div>
      </main>
      <Footer />

      <AppointmentDialog
        item={open}
        name={open ? nameOf(open) : ''}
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
    </div>
  );
}
