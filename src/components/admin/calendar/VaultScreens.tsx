// The screens in front of the encrypted calendar: first-time setup, unlock, "forgot my password" with the
// recovery key, and showing a recovery key once (copy / send to my own e-mail from my own mail client).
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { passwordProblem } from '@/lib/vault';
import { UNLOCK_HOURS } from '@/lib/vaultSession';
import { Copy, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

function PasswordPair({ value, confirm, onValue, onConfirm, label = 'סיסמת הצפנה' }: {
  value: string; confirm: string; onValue: (v: string) => void; onConfirm: (v: string) => void; label?: string;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="vault-pw">{label}</Label>
        <Input id="vault-pw" type="password" autoComplete="new-password" value={value} onChange={(e) => onValue(e.target.value)} />
        <p className="text-xs text-muted-foreground">לפחות 10 תווים. משפט קצר שקל לזכור עובד הכי טוב.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="vault-pw2">שוב, לאימות</Label>
        <Input id="vault-pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => onConfirm(e.target.value)} />
      </div>
    </>
  );
}

const pairError = (a: string, b: string) => passwordProblem(a) ?? (a !== b ? 'שתי הסיסמאות לא זהות' : null);

export function SetupScreen({ onSetup }: { onSetup: (password: string) => Promise<unknown> }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Card className="max-w-xl">
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5" />הגדרת היומן המוצפן</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm">
        <ul className="list-disc pr-5 space-y-1 text-muted-foreground">
          <li>שמות המטופלים, הטלפונים, ההערות וסיכומי הפגישות מוצפנים במכשיר שלך לפני שהם נשמרים. בשרת נשמר רק טקסט מוצפן.</li>
          <li>רק המשתמש שלך יכול לגשת לנתונים האלה, גם לא משתמשי אדמין אחרים.</li>
          <li>סיסמת ההצפנה נפרדת מסיסמת הכניסה לאתר, והיא לא נשלחת לשום מקום. אם היא נשכחת, פותחים עם מפתח שחזור שיוצג לך מיד אחרי ההגדרה.</li>
        </ul>
        <PasswordPair value={pw} confirm={pw2} onValue={setPw} onConfirm={setPw2} />
        {err && <p className="text-destructive">{err}</p>}
        <Button
          disabled={busy}
          onClick={async () => {
            const e = pairError(pw, pw2);
            if (e) { setErr(e); return; }
            setErr(null);
            setBusy(true);
            await onSetup(pw);
            setBusy(false);
          }}
        >
          {busy ? 'מכין…' : 'יצירת היומן המוצפן'}
        </Button>
      </CardContent>
    </Card>
  );
}

export function UnlockScreen({ onUnlock, onRecover }: {
  onUnlock: (password: string) => Promise<boolean>;
  onRecover: (recoveryKey: string, newPassword: string) => Promise<'ok' | 'bad_key' | 'error'>;
}) {
  const [mode, setMode] = useState<'unlock' | 'recover'>('unlock');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [rk, setRk] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (mode === 'recover') {
    return (
      <Card className="max-w-xl">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><KeyRound className="w-5 h-5" />שחזור עם מפתח השחזור</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">את מפתח השחזור קיבלת בהגדרה הראשונה (אם שלחת אותו לעצמך, הוא במייל שלך, בנושא "מפתח השחזור ליומן המטופלים"). אחרי השחזור בוחרים סיסמת הצפנה חדשה. הנתונים נשארים כמו שהם.</p>
          <div className="space-y-1.5">
            <Label htmlFor="vault-rk">מפתח השחזור</Label>
            <Input id="vault-rk" dir="ltr" className="font-mono text-right" placeholder="XXXX-XXXX-XXXX-…" value={rk} onChange={(e) => setRk(e.target.value)} />
          </div>
          <PasswordPair value={pw} confirm={pw2} onValue={setPw} onConfirm={setPw2} label="סיסמת הצפנה חדשה" />
          {err && <p className="text-destructive">{err}</p>}
          <div className="flex gap-2">
            <Button
              disabled={busy || !rk.trim()}
              onClick={async () => {
                const e = pairError(pw, pw2);
                if (e) { setErr(e); return; }
                setBusy(true);
                const r = await onRecover(rk, pw);
                setBusy(false);
                setErr(r === 'bad_key' ? 'מפתח השחזור לא מתאים. כדאי לבדוק שהועתק במלואו.' : r === 'error' ? 'השחזור נכשל, אפשר לנסות שוב.' : null);
              }}
            >
              {busy ? 'בודק…' : 'שחזור והגדרת סיסמה חדשה'}
            </Button>
            <Button variant="outline" onClick={() => { setMode('unlock'); setErr(null); }}>חזרה</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-md">
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Lock className="w-5 h-5" />היומן נעול</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm">
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await onUnlock(pw);
            setBusy(false);
            if (!ok) setErr('הסיסמה לא נכונה');
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="vault-unlock">סיסמת ההצפנה</Label>
            <Input id="vault-unlock" type="password" autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(null); }} />
          </div>
          {err && <p className="text-destructive">{err}</p>}
          <Button type="submit" disabled={busy || !pw}>{busy ? 'פותח…' : 'פתיחה'}</Button>
        </form>
        <p className="text-xs text-muted-foreground">במכשיר הזה היומן יישאר פתוח עד {UNLOCK_HOURS} שעות, או עד שנועלים אותו או יוצאים מהאתר.</p>
        <button type="button" className="text-primary hover:underline" onClick={() => { setMode('recover'); setErr(null); setPw(''); }}>
          שכחתי את סיסמת ההצפנה
        </button>
      </CardContent>
    </Card>
  );
}

/** Shows a recovery key once. The e-mail goes out from the user's own mail app (mailto), never through our server. */
export function RecoveryKeyScreen({ recoveryKey, email, onDone }: { recoveryKey: string; email: string | null; onDone: () => void }) {
  const [saved, setSaved] = useState(false);
  const subject = 'מפתח השחזור ליומן המטופלים';
  const body = [
    'מפתח השחזור ליומן המטופלים המוצפן ב-therapykeys:',
    '',
    recoveryKey,
    '',
    'משתמשים בו רק אם שוכחים את סיסמת ההצפנה: במסך "היומן נעול" לוחצים על "שכחתי את סיסמת ההצפנה".',
    'לא להעביר את ההודעה הזו לאף אחד.',
  ].join('\n');
  const mailto = `mailto:${email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <Card className="max-w-xl border-amber-400">
      <CardHeader><CardTitle className="text-lg flex items-center gap-2"><KeyRound className="w-5 h-5" />מפתח השחזור שלך</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p>זה הדרך היחידה לפתוח את היומן אם סיסמת ההצפנה נשכחת. הוא מוצג עכשיו פעם אחת בלבד, ולא נשמר אצלנו.</p>
        <div dir="ltr" className="font-mono text-lg tracking-wider text-center bg-muted rounded-md py-3 select-all" data-recovery-key>{recoveryKey}</div>
        <div className="flex gap-2 flex-wrap">
          <Button asChild variant="outline"><a href={mailto}><Mail className="w-4 h-4 ml-1" />שליחה למייל שלי</a></Button>
          <Button
            variant="outline"
            onClick={async () => {
              try { await navigator.clipboard.writeText(recoveryKey); toast.success('הועתק'); } catch { toast.error('ההעתקה לא הצליחה, אפשר לסמן ולהעתיק ידנית'); }
            }}
          >
            <Copy className="w-4 h-4 ml-1" />העתקה
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          "שליחה למייל שלי" פותח את תוכנת המייל שלך עם הודעה מוכנה{email ? ` אל ${email}` : ''}. ההודעה נשלחת ממך אליך, לא דרך האתר.
        </p>
        <div className="flex items-center gap-2">
          <Checkbox id="rk-saved" checked={saved} onCheckedChange={(c) => setSaved(c === true)} />
          <Label htmlFor="rk-saved" className="cursor-pointer">שמרתי את מפתח השחזור במקום בטוח</Label>
        </div>
        <Button disabled={!saved} onClick={onDone}>המשך ליומן</Button>
      </CardContent>
    </Card>
  );
}
