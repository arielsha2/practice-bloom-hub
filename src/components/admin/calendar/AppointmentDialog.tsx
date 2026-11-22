// What opens when a meeting in the week grid is clicked: did it happen, a short summary, and (for this
// occurrence only) a different day or time. A held meeting with a coaching therapist counts on their card.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { APPT_STATUS_LABEL, DAY_NAMES, endTime, weekday, type ApptStatus, type CalendarItem } from '@/lib/calendar';
import { formatDate, type PackageUsage } from '@/lib/coaching';
import { CardChip } from '@/components/admin/coaching/CardProgress';
import type { OccurrencePatch } from '@/hooks/useCoachingCalendar';
import { Repeat } from 'lucide-react';

const STATUS_ORDER: ApptStatus[] = ['held', 'cancelled', 'no_show', 'scheduled'];
const STATUS_HINT: Record<ApptStatus, string> = {
  held: 'נספרת בכרטיסיה',
  cancelled: 'לא נספרת',
  no_show: 'לא נספרת',
  scheduled: 'עוד לא סומנה',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyItem = CalendarItem<any, any>;

interface Props<T extends AnyItem> {
  item: T | null;
  name: string;
  href?: string;                       // where the name links to (the therapist file)
  countsOnCard?: boolean;              // show "counts / does not count" under each status
  summaryNote: string;
  usage?: PackageUsage | null;         // the therapist's current card, when this is a coaching meeting
  onClose: () => void;
  onSave: (item: T, p: OccurrencePatch) => Promise<boolean>;
  onDeleteSingle: (item: T) => Promise<boolean>;
  onEndSeries: (item: T) => Promise<boolean>;
}

export function AppointmentDialog<T extends AnyItem>({ item, name, href, countsOnCard, summaryNote, usage, onClose, onSave, onDeleteSingle, onEndSeries }: Props<T>) {
  const [status, setStatus] = useState<ApptStatus>('scheduled');
  const [summary, setSummary] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return;
    setStatus(item.status);
    setSummary(item.summary ?? '');
    setDate(item.date);
    setTime(item.start);
    setDuration(item.duration);
    setMoving(false);
  }, [item]);

  if (!item) return null;
  const isSeries = !!item.series;
  const interval = item.series?.interval_weeks ?? 1;

  async function run(fn: () => Promise<boolean>) {
    setBusy(true);
    const ok = await fn();
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">
            {href ? <Link to={href} className="hover:underline">{name}</Link> : name}
          </DialogTitle>
        </DialogHeader>

        <div className="text-sm text-muted-foreground space-y-1">
          <div>
            יום {DAY_NAMES[weekday(item.date)]}, {formatDate(item.date)} · {item.start}–{endTime(item.start, item.duration)}
          </div>
          {isSeries && (
            <div className="flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5" />
              פגישה קבועה, {interval === 1 ? 'כל שבוע' : `כל ${interval} שבועות`}
            </div>
          )}
          {usage && <div className="pt-1"><CardChip usage={usage} /></div>}
        </div>

        <div className="space-y-2">
          <Label>האם הפגישה התקיימה</Label>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_ORDER.map((s) => (
              <Button
                key={s}
                type="button"
                variant={status === s ? 'default' : 'outline'}
                className="h-auto py-2 flex flex-col items-center"
                onClick={() => setStatus(s)}
              >
                <span>{APPT_STATUS_LABEL[s]}</span>
                {countsOnCard && <span className="text-[11px] opacity-75 font-normal">{STATUS_HINT[s]}</span>}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="appt-summary">סיכום קצר</Label>
          <Textarea id="appt-summary" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            {summaryNote}
          </p>
        </div>

        {!moving ? (
          <button type="button" className="text-sm text-primary hover:underline text-right" onClick={() => setMoving(true)}>
            שינוי יום או שעה{isSeries ? ' (רק לפגישה הזו)' : ''}
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1"><Label>תאריך</Label><Input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="space-y-1"><Label>שעה</Label><Input type="time" dir="ltr" value={time} onChange={(e) => setTime(e.target.value)} /></div>
            <div className="space-y-1"><Label>דקות</Label><Input type="number" dir="ltr" value={duration} onChange={(e) => setDuration(Number(e.target.value) || 60)} /></div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between flex-wrap">
          <div className="flex gap-2">
            <Button
              disabled={busy || !date || !time}
              onClick={() => run(() => onSave(item, {
                status, summary: summary.trim() || null, appt_date: date, start_time: time, duration_min: duration,
              }))}
            >
              {busy ? 'שומר…' : 'שמירה'}
            </Button>
            <Button variant="outline" onClick={onClose}>ביטול</Button>
          </div>
          {isSeries ? (
            <Button
              variant="ghost"
              className="text-destructive"
              disabled={busy}
              onClick={() => {
                if (confirm(`להפסיק את הפגישה הקבועה מ-${formatDate(item.originalDate ?? item.date)} והלאה? פגישות שכבר סומנו יישארו.`)) {
                  run(() => onEndSeries(item));
                }
              }}
            >
              הפסקת הפגישה הקבועה מכאן והלאה
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="text-destructive"
              disabled={busy}
              onClick={() => {
                const extra = countsOnCard && item.appt?.session_id ? ' היא תימחק גם מתיק המטפל ולא תיספר בכרטיסיה.' : '';
                if (confirm(`למחוק את הפגישה?${extra}`)) run(() => onDeleteSingle(item));
              }}
            >
              מחיקת הפגישה
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
