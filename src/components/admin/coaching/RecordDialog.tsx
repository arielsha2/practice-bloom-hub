// One generic add/edit dialog for every coaching record: the caller passes a list of fields and gets back the values.
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

export type FieldSpec = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'time' | 'number' | 'select' | 'checkbox' | 'url' | 'email' | 'tel';
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  /** Show the field only when this returns true for the current values. */
  showIf?: (v: Record<string, unknown>) => boolean;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: FieldSpec[];
  initial: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<boolean>;
}

export function RecordDialog({ open, onOpenChange, title, fields, initial, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(initial);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (k: string, v: unknown) => setValues((prev) => ({ ...prev, [k]: v }));
  const visible = fields.filter((f) => !f.showIf || f.showIf(values));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const missing = visible.find((f) => f.required && (values[f.key] === '' || values[f.key] == null));
    if (missing) {
      setError(`חסר: ${missing.label}`);
      return;
    }
    // Empty strings become null; numbers are parsed; hidden fields are left as they were.
    const out: Record<string, unknown> = {};
    for (const f of visible) {
      const v = values[f.key];
      if (f.type === 'checkbox') out[f.key] = !!v;
      else if (v === '' || v == null) out[f.key] = null;
      else if (f.type === 'number') out[f.key] = Number(v);
      else out[f.key] = typeof v === 'string' ? v.trim() : v;
    }
    setSaving(true);
    const ok = await onSubmit(out);
    setSaving(false);
    if (ok) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {visible.map((f) => {
            const v = values[f.key];
            const id = `fld-${f.key}`;
            if (f.type === 'checkbox') {
              return (
                <div key={f.key} className="flex items-center gap-2">
                  <Checkbox id={id} checked={!!v} onCheckedChange={(c) => set(f.key, c === true)} />
                  <Label htmlFor={id} className="cursor-pointer">{f.label}</Label>
                </div>
              );
            }
            return (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={id}>
                  {f.label}
                  {f.required && <span className="text-destructive"> *</span>}
                </Label>
                {f.type === 'textarea' ? (
                  <Textarea id={id} rows={4} value={(v as string) ?? ''} onChange={(e) => set(f.key, e.target.value)} />
                ) : f.type === 'select' ? (
                  <select
                    id={id}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={(v as string) ?? ''}
                    onChange={(e) => set(f.key, e.target.value)}
                  >
                    {(!f.required || !v) && <option value="" disabled={f.required}>{f.required ? 'בחירה…' : '—'}</option>}
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={id}
                    type={f.type}
                    dir={['url', 'email', 'tel', 'number', 'date', 'time'].includes(f.type) ? 'ltr' : undefined}
                    className={['url', 'email', 'tel', 'number', 'date', 'time'].includes(f.type) ? 'text-right' : undefined}
                    value={v == null ? '' : String(v)}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )}
                {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
              </div>
            );
          })}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2 sm:justify-start">
            <Button type="submit" disabled={saving}>{saving ? 'שומר…' : 'שמירה'}</Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>ביטול</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
