// /admin/coaching — Eliana's private 1:1 coaching records (admin only).
// /admin/coaching/:clientId — one therapist's file.
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useCoachingData } from '@/hooks/useCoachingData';
import {
  attentionItems, clientRows, CLIENT_STATUS_LABEL, formatDate, formatMoney, todayISO, type AttentionKind,
} from '@/lib/coaching';
import { CardChip } from '@/components/admin/coaching/CardProgress';
import { RecordDialog } from '@/components/admin/coaching/RecordDialog';
import { CLIENT_FIELDS } from '@/components/admin/coaching/coachingFields';
import { CoachingClientFile } from '@/components/admin/coaching/CoachingClientFile';
import { AlertTriangle, CalendarClock, CalendarDays, CreditCard, ListTodo, Plus, Receipt, Ticket, Video } from 'lucide-react';

const ATTENTION_ICON: Record<AttentionKind, typeof Ticket> = {
  card_ending: Ticket,
  payment_overdue: AlertTriangle,
  payment_soon: CreditCard,
  receipt_missing: Receipt,
  recording: Video,
  task_overdue: ListTodo,
  quiet: CalendarClock,
};

export default function CoachingAdmin() {
  const { loading: authLoading, user } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { clientId } = useParams();
  const coaching = useCoachingData(!!user && isAdmin);

  if (authLoading || adminLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">טוען…</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex flex-col bg-background" dir="rtl">
      <Header />
      <main className="flex-1 pt-20 pb-16">
        <div className="container mx-auto px-4 max-w-6xl space-y-6">
          {coaching.error && (
            <Card><CardContent className="p-4 text-sm text-destructive">שגיאה בטעינה: {(coaching.error as Error).message}</CardContent></Card>
          )}
          {!coaching.data && coaching.isLoading && (
            <Card><CardContent className="p-8 text-center text-muted-foreground">טוען נתונים…</CardContent></Card>
          )}
          {coaching.data &&
            (clientId ? (
              <CoachingClientFile clientId={clientId} data={coaching.data} save={coaching.save} remove={coaching.remove} />
            ) : (
              <Overview coaching={coaching} />
            ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Overview({ coaching }: { coaching: ReturnType<typeof useCoachingData> }) {
  const data = coaching.data!;
  const navigate = useNavigate();
  const today = todayISO();
  const [search, setSearch] = useState('');
  const [showEnded, setShowEnded] = useState(false);
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => clientRows(data, today), [data, today]);
  const attention = useMemo(() => attentionItems(data, today), [data, today]);
  const visibleRows = rows
    .filter((r) => showEnded || r.client.status !== 'ended')
    .filter((r) => !search.trim() || [r.client.full_name, r.client.email, r.client.phone, r.client.profession]
      .some((x) => x?.toLowerCase().includes(search.trim().toLowerCase())));

  return (
    <>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-serif font-semibold text-foreground">ליווים אישיים</h1>
          <p className="text-sm text-muted-foreground mt-1">המטפלים בליווי, הכרטיסיות, התשלומים והמשימות. גלוי רק לאדמין.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link to="/admin/calendar"><CalendarDays className="w-4 h-4 ml-1" />היומן</Link></Button>
          <Button onClick={() => setAdding(true)}><Plus className="w-4 h-4 ml-1" />מטפל חדש</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">מה דורש ממני תשומת לב</CardTitle>
        </CardHeader>
        <CardContent>
          {attention.length === 0 ? (
            <p className="text-sm text-muted-foreground">אין כרגע שום דבר שדורש טיפול.</p>
          ) : (
            <ul className="divide-y divide-border">
              {attention.map((a, i) => {
                const Icon = ATTENTION_ICON[a.kind];
                const urgent = a.kind === 'payment_overdue' || (a.kind === 'card_ending' && a.priority <= 1);
                return (
                  <li key={`${a.kind}-${a.refId ?? a.clientId}-${i}`}>
                    <Link to={`/admin/coaching/${a.clientId}`} className="flex items-start gap-3 py-2.5 hover:bg-accent/40 rounded-md px-2 -mx-2">
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${urgent ? 'text-red-600' : a.kind === 'card_ending' ? 'text-amber-600' : 'text-muted-foreground'}`} />
                      <span className="text-sm"><span className="font-medium">{a.clientName}</span> · {a.text}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-lg">המטפלים</CardTitle>
            <div className="flex items-center gap-3 flex-wrap">
              <label className="flex items-center gap-1.5 text-sm text-muted-foreground cursor-pointer">
                <input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} />
                להציג גם ליווים שהסתיימו
              </label>
              <Input placeholder="חיפוש…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-48" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {visibleRows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              {rows.length === 0 ? 'עוד אין מטפלים. אפשר להוסיף את הראשון בכפתור "מטפל חדש".' : 'אין תוצאות.'}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">שם</TableHead>
                  <TableHead className="text-right">כרטיסיה</TableHead>
                  <TableHead className="text-right">פגישה אחרונה</TableHead>
                  <TableHead className="text-right">תשלומים</TableHead>
                  <TableHead className="text-right">משימות פתוחות</TableHead>
                  <TableHead className="text-right">סטטוס</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.map((r) => (
                  <TableRow key={r.client.id} className="cursor-pointer" onClick={() => navigate(`/admin/coaching/${r.client.id}`)}>
                    <TableCell>
                      <div className="font-medium">{r.client.full_name}</div>
                      {r.client.profession && <div className="text-xs text-muted-foreground">{r.client.profession}</div>}
                    </TableCell>
                    <TableCell><CardChip usage={r.usage} /></TableCell>
                    <TableCell className="text-sm">{formatDate(r.lastSession)}</TableCell>
                    <TableCell className="text-sm">
                      <div>שולם {formatMoney(r.payments.paid)}</div>
                      {r.payments.nextPending && (
                        <div className={`text-xs ${r.payments.overdue.length ? 'text-red-600' : 'text-muted-foreground'}`}>
                          הבא: {formatMoney(r.payments.nextPending.amount, r.payments.nextPending.currency)} ב-{formatDate(r.payments.nextPending.due_date)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{r.openTasks || '—'}</TableCell>
                    <TableCell className="text-sm">{CLIENT_STATUS_LABEL[r.client.status] ?? r.client.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <RecordDialog
        open={adding}
        onOpenChange={setAdding}
        title="מטפל חדש"
        fields={CLIENT_FIELDS}
        initial={{ status: 'active' }}
        onSubmit={async (v) => {
          const id = await coaching.save('coaching_clients', v);
          if (id) navigate(`/admin/coaching/${id}`);
          return !!id;
        }}
      />
    </>
  );
}
