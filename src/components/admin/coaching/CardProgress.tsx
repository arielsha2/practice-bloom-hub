import { cn } from '@/lib/utils';
import type { PackageUsage } from '@/lib/coaching';

const STAGE_STYLE = {
  ok: { bar: 'bg-primary', text: 'text-foreground', chip: 'bg-muted text-foreground' },
  soon: { bar: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400', chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  last: { bar: 'bg-red-500', text: 'text-red-700 dark:text-red-400', chip: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' },
  done: { bar: 'bg-red-500', text: 'text-red-700 dark:text-red-400', chip: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' },
} as const;

export function leftLabel(u: PackageUsage): string {
  if (u.left === 0) return u.over > 0 ? `הסתיימה (+${u.over} מעבר)` : 'הכרטיסיה הסתיימה';
  if (u.left === 1) return 'נשארה פגישה אחת';
  return `נשארו ${u.left} פגישות`;
}

/** Compact chip for the list: "נשארו 3 מתוך 10". */
export function CardChip({ usage }: { usage: PackageUsage | null }) {
  if (!usage) return <span className="text-xs text-muted-foreground">אין כרטיסיה פעילה</span>;
  const s = STAGE_STYLE[usage.stage];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', s.chip)}>
      {usage.left === 0 ? leftLabel(usage) : `${leftLabel(usage)} מתוך ${usage.pkg.sessions_included}`}
    </span>
  );
}

/** Progress bar for the client file. */
export function CardBar({ usage }: { usage: PackageUsage }) {
  const s = STAGE_STYLE[usage.stage];
  const pct = Math.min(100, Math.round((usage.held / usage.pkg.sessions_included) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <span className={cn('text-2xl font-semibold', s.text)}>{leftLabel(usage)}</span>
        <span className="text-sm text-muted-foreground">
          היו {usage.held} מתוך {usage.pkg.sessions_included}
          {usage.cancelled > 0 && ` · ${usage.cancelled} בוטלו (לא נספרו)`}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', s.bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
