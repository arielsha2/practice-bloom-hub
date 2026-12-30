-- Recorded lessons of the "המומחים" program (/hamumchim/lessons).
-- Access = an enrollment in the course 'hamumchim' (student_enrollments, added on /admin/users), checked by the database.
-- Safe to run more than once.

insert into public.courses (course_key, name_he, name_en)
values ('hamumchim', 'תוכנית המומחים', 'The Experts Program')
on conflict (course_key) do nothing;

create table if not exists public.expert_lessons (
  id uuid primary key default gen_random_uuid(),
  lesson_number integer not null unique,
  title text not null,
  lesson_date date,
  summary text,
  video_url text,
  -- [{"t": seconds, "title": "..."}], in order
  chapters jsonb not null default '[]'::jsonb,
  practice text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.expert_lessons enable row level security;
revoke all on public.expert_lessons from anon;
grant select, insert, update, delete on public.expert_lessons to authenticated;

drop policy if exists "Admins manage expert lessons" on public.expert_lessons;
create policy "Admins manage expert lessons" on public.expert_lessons
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Enrolled members view published expert lessons" on public.expert_lessons;
create policy "Enrolled members view published expert lessons" on public.expert_lessons
  for select to authenticated
  using (is_published and public.is_enrolled_in_course(auth.uid(), 'hamumchim'));

insert into public.expert_lessons (lesson_number, title, lesson_date, summary, chapters, practice, is_published)
values (
  1,
  'יוצאים לדרך: היסודות של קליניקה מבוקשת',
  '2026-12-30',
  'מפגש הפתיחה: מה החלום המקצועי שלך, איך השיווק עובד מנקודת המבט של המטופל, ומה יחזיק אותך בדרך.',
  '[
    {"t":0,"title":"תרגיל פתיחה: נשימה ומרחב הלב"},
    {"t":648,"title":"להוציא את המומחיות שלך החוצה"},
    {"t":966,"title":"מקום לחלומות וגם לחששות"},
    {"t":1213,"title":"לשווק בדרך שמתאימה לך"},
    {"t":1306,"title":"לפעול לפני שהכול מושלם"},
    {"t":1541,"title":"סוד ההצלחה: סבלנות, וחיזוק חוליה אחר חוליה"},
    {"t":1750,"title":"סבב היכרות"},
    {"t":3717,"title":"החלום המקצועי לטווח הרחוק"},
    {"t":3867,"title":"מפת הדרכים: מסע הלקוח"},
    {"t":4314,"title":"יסודות הקליניקה: לבסס אמון"},
    {"t":4534,"title":"מכירה כהזמנה"},
    {"t":4710,"title":"לתמחר כמו בעלי עסקים"},
    {"t":5091,"title":"מקורות התמיכה ותיקיית המחמאות"},
    {"t":5306,"title":"המודל הפנימי: איזה מטפל אני רוצה להיות"},
    {"t":5616,"title":"ראייה אסטרטגית ויעדים"},
    {"t":5931,"title":"יעד ההכנסה לשנה הקרובה"},
    {"t":6118,"title":"התרגול לשבוע: המטופל האידיאלי והצגה עצמית"},
    {"t":6533,"title":"שאלות, ומה לוקחים מהמפגש"}
  ]'::jsonb,
  E'לתרגל הצגה עצמית שקשורה למטופל האידיאלי שלך: בעל פה, מול מראה או בווידאו.\nלספר על הקליניקה לשלושה אנשים ולבקש מהם פידבק.\nלכתוב מה החלומות המקצועיים שלך לעוד חמש שנים.\nלפתוח תיקיית מחמאות והצלחות.',
  true
)
on conflict (lesson_number) do nothing;
