import type { FieldSpec } from './RecordDialog';
import { PAYMENT_METHODS } from '@/lib/coaching';

const PATIENT_PRIVACY_HINT = 'בלי שמות או פרטים מזהים של מטופלים, רק תיאור כללי.';

export const CLIENT_FIELDS: FieldSpec[] = [
  { key: 'full_name', label: 'שם מלא', type: 'text', required: true },
  { key: 'phone', label: 'טלפון', type: 'tel' },
  { key: 'email', label: 'אימייל', type: 'email' },
  { key: 'profession', label: 'מקצוע', type: 'text' },
  { key: 'city', label: 'עיר', type: 'text' },
  {
    key: 'status', label: 'סטטוס', type: 'select', required: true,
    options: [{ value: 'active', label: 'פעיל' }, { value: 'paused', label: 'מושהה' }, { value: 'ended', label: 'הסתיים' }],
  },
  { key: 'source', label: 'איך הגיע אלייך', type: 'text', hint: 'למשל: האתגר, האבחון, הפניה מ...' },
  { key: 'drive_folder_url', label: 'קישור לתיקייה בדרייב', type: 'url' },
  { key: 'notes', label: 'הערות', type: 'textarea' },
];

export const PACKAGE_FIELDS: FieldSpec[] = [
  { key: 'title', label: 'שם הכרטיסיה', type: 'text', required: true, hint: 'למשל: כרטיסיית 10 פגישות' },
  { key: 'sessions_included', label: 'כמה פגישות כלולות', type: 'number', required: true },
  { key: 'total_price', label: 'מחיר כולל (₪)', type: 'number' },
  { key: 'start_date', label: 'תאריך התחלה', type: 'date' },
];

export const SESSION_FIELDS = (packageOptions: { value: string; label: string }[]): FieldSpec[] => [
  { key: 'session_date', label: 'תאריך הפגישה', type: 'date', required: true },
  {
    key: 'status', label: 'האם הפגישה התקיימה', type: 'select', required: true,
    options: [{ value: 'held', label: 'התקיימה (נספרת בכרטיסיה)' }, { value: 'cancelled', label: 'בוטלה (לא נספרת)' }],
  },
  { key: 'package_id', label: 'כרטיסיה', type: 'select', options: packageOptions },
  { key: 'recorded', label: 'הפגישה הוקלטה', type: 'checkbox', showIf: (v) => v.status === 'held' },
  { key: 'uploaded_to_drive', label: 'ההקלטה עלתה לדרייב', type: 'checkbox', showIf: (v) => v.status === 'held' && !!v.recorded },
  { key: 'recording_url', label: 'קישור להקלטה', type: 'url', showIf: (v) => v.status === 'held' && !!v.recorded },
  { key: 'main_topics', label: 'תכנים מרכזיים שעלו', type: 'textarea', hint: PATIENT_PRIVACY_HINT },
  { key: 'insights', label: 'תובנות / הערות שלי', type: 'textarea', hint: PATIENT_PRIVACY_HINT },
];

export const PAYMENT_FIELDS: FieldSpec[] = [
  { key: 'amount', label: 'סכום', type: 'number', required: true },
  {
    key: 'currency', label: 'מטבע', type: 'select', required: true,
    options: [{ value: 'ILS', label: '₪ שקל' }, { value: 'USD', label: '$ דולר' }],
  },
  { key: 'method', label: 'אמצעי תשלום', type: 'select', options: PAYMENT_METHODS },
  {
    key: 'status', label: 'מצב', type: 'select', required: true,
    options: [{ value: 'paid', label: 'שולם' }, { value: 'pending', label: 'עוד לא שולם (תשלום עתידי)' }],
  },
  { key: 'due_date', label: 'מתי התשלום צפוי', type: 'date', showIf: (v) => v.status === 'pending' },
  { key: 'paid_date', label: 'תאריך התשלום', type: 'date', showIf: (v) => v.status === 'paid' },
  { key: 'receipt_issued', label: 'הופקה קבלה', type: 'checkbox', showIf: (v) => v.status === 'paid' },
  { key: 'receipt_number', label: 'מספר קבלה', type: 'text', showIf: (v) => v.status === 'paid' && !!v.receipt_issued },
  { key: 'note', label: 'הערה', type: 'text', hint: 'למשל: תשלום 2 מתוך 3' },
];

export const TASK_FIELDS = (sessionOptions: { value: string; label: string }[]): FieldSpec[] => [
  { key: 'title', label: 'המשימה', type: 'text', required: true },
  { key: 'session_id', label: 'נקבעה בפגישה', type: 'select', options: sessionOptions },
  { key: 'due_date', label: 'תאריך יעד', type: 'date' },
  { key: 'done', label: 'בוצעה', type: 'checkbox' },
  { key: 'note', label: 'הערה', type: 'textarea' },
];

export const SNAPSHOT_FIELDS: FieldSpec[] = [
  { key: 'snapshot_date', label: 'נכון לתאריך', type: 'date', required: true },
  { key: 'weekly_clients', label: 'כמה מטופלים בשבוע', type: 'number' },
  { key: 'session_fee', label: 'מחיר לפגישה (₪)', type: 'number' },
  { key: 'niche', label: 'נישה / קהל יעד', type: 'text' },
  { key: 'referral_sources', label: 'מאיפה מגיעים מטופלים', type: 'textarea' },
  { key: 'main_blocker', label: 'החסם המרכזי כרגע', type: 'textarea' },
  { key: 'notes', label: 'הערות', type: 'textarea', hint: PATIENT_PRIVACY_HINT },
];
