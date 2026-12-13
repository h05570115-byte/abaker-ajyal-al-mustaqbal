-- تفعيل جدول إعدادات المسابقة والتحديث اللحظي في Supabase
create table if not exists public.competition_settings (
  id text primary key default 'default',
  title text not null default 'مسابقة عباقرة أجيال المستقبل',
  subtitle text not null default 'منافسة معرفية تفاعلية لجيل يصنع الغد',
  round_label text not null default 'الجولة التمهيدية الكبرى',
  is_live boolean not null default true,
  accepting_answers boolean not null default true,
  question_duration_sec integer not null default 25,
  active_question_index integer not null default 0,
  announcement text not null default 'أهلاً بكم في مسابقة عباقرة أجيال المستقبل',
  updated_at timestamptz not null default now()
);

insert into public.competition_settings (id)
values ('default')
on conflict (id) do nothing;

alter table public.competition_settings enable row level security;

drop policy if exists "Allow public read competition_settings" on public.competition_settings;
create policy "Allow public read competition_settings"
  on public.competition_settings
  for select
  to anon, authenticated
  using (true);

alter publication supabase_realtime add table public.competition_settings;

-- جدول الأسئلة التفاعلية (اختياري لإدارة الأسئلة من قاعدة البيانات)
create table if not exists public.competition_questions (
  id text primary key,
  category text not null default 'عام',
  difficulty text not null default 'متوسط',
  points integer not null default 100,
  question_text text not null,
  options jsonb not null,
  correct_index integer not null default 0,
  hint text not null default '',
  created_at timestamptz not null default now()
);

alter table public.competition_questions enable row level security;

drop policy if exists "Allow public read competition_questions" on public.competition_questions;
create policy "Allow public read competition_questions"
  on public.competition_questions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public insert competition_questions" on public.competition_questions;
create policy "Allow public insert competition_questions"
  on public.competition_questions
  for insert
  to anon, authenticated
  with check (true);
