// The week grid shared by both calendars: days Sunday→Saturday, hours down the side. Clicking an empty spot
// asks for a new meeting at that day and half hour; clicking a meeting opens it.
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DAY_NAMES, endTime, minutesOf, needsMarking, type CalendarItem } from '@/lib/calendar';
import { formatDate } from '@/lib/coaching';
import { ChevronLeft, ChevronRight, Repeat } from 'lucide-react';

const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_PX = 56;

export const STATUS_STYLE: Record<string, string> = {
  scheduled: 'bg-sky-50 border-sky-300 text-sky-950',
  held: 'bg-emerald-50 border-emerald-400 text-emerald-950',
  cancelled: 'bg-muted border-border text-muted-foreground line-through',
  no_show: 'bg-rose-50 border-rose-300 text-rose-900',
  unmarked: 'bg-amber-50 border-amber-400 text-amber-950',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyItem = CalendarItem<any, any>;

export function WeekNav({ days, today, unmarked, onPrev, onNext, onToday }: {
  days: string[]; today: string; unmarked: number; onPrev: () => void; onNext: () => void; onToday: () => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button variant="outline" size="icon" aria-label="השבוע הקודם" onClick={onPrev}><ChevronRight className="w-4 h-4" /></Button>
      <Button variant="outline" size="icon" aria-label="השבוע הבא" onClick={onNext}><ChevronLeft className="w-4 h-4" /></Button>
      <Button variant="outline" onClick={onToday}>היום</Button>
      <span className="font-medium mr-2">{formatDate(days[0])} – {formatDate(days[6])}</span>
      {unmarked > 0 && (
        <span className="text-sm text-amber-700 mr-auto">
          {unmarked === 1 ? 'פגישה אחת שעברה עוד לא סומנה' : `${unmarked} פגישות שעברו עוד לא סומנו`}
        </span>
      )}
    </div>
  );
}

export function WeekGrid<T extends AnyItem>({ days, today, items, nameOf, onSlot, onItem }: {
  days: string[];
  today: string;
  items: T[];
  nameOf: (it: T) => string;
  onSlot: (date: string, time: string) => void;
  onItem: (it: T) => void;
}) {
  return (
    <>
      <Card className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border bg-card">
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
                data-day={d}
                className={`relative border-r border-border cursor-pointer ${d === today ? 'bg-primary/5' : ''}`}
                style={{ height: (END_HOUR - START_HOUR) * HOUR_PX }}
                onClick={(e) => {
                  const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                  const hour = START_HOUR + Math.floor(y / HOUR_PX);
                  const half = y % HOUR_PX >= HOUR_PX / 2 ? '30' : '00';
                  onSlot(d, `${String(hour).padStart(2, '0')}:${half}`);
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
                      data-meeting
                      className={`absolute inset-x-1 rounded-md border px-1.5 py-1 text-right text-xs overflow-hidden hover:shadow-md transition-shadow ${style}`}
                      style={{ top, height }}
                      onClick={(e) => { e.stopPropagation(); onItem(it); }}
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
    </>
  );
}

/** Shared "new meeting" repeat options. */
export const REPEAT_OPTIONS = [
  { value: '0', label: 'חד פעמית' },
  { value: '1', label: 'קבועה, כל שבוע' },
  { value: '2', label: 'קבועה, כל שבועיים' },
];
