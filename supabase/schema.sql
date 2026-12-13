-- تفعيل جدول إعدادات المسابقة والتحديث اللحظي في Supabase
create table if not exists public.competition_settings (
  id text primary key default 'default',
  title text not null default 'مسابقة عباقرة أجيال المستقبل',
  subtitle text not null default 'منافسة معرفية تفاعلية لجيل يصنع الغد',
  round_label text not null default 'الجولة الأولى',
  is_live boolean not null default true,
  accepting_answers boolean not null default true,
  question_duration_sec integer not null default 25,
  active_stage_index integer not null default 0,
  active_subject_index integer not null default 0,
  active_round_number integer not null default 1,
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

drop policy if exists "Allow authenticated write competition_settings" on public.competition_settings;
create policy "Allow authenticated write competition_settings"
  on public.competition_settings
  for all
  to authenticated
  using (true)
  with check (true);

alter publication supabase_realtime add table public.competition_settings;

-- جدول المراحل (12 مرحلة) والمواد (6 مواد لكل مرحلة)
create table if not exists public.competition_stages (
  id text primary key,
  stage_number integer unique not null check (stage_number between 1 and 12),
  name text not null,
  subjects jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.competition_stages enable row level security;

drop policy if exists "Allow public read competition_stages" on public.competition_stages;
create policy "Allow public read competition_stages"
  on public.competition_stages
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow authenticated write competition_stages" on public.competition_stages;
create policy "Allow authenticated write competition_stages"
  on public.competition_stages
  for all
  to authenticated
  using (true)
  with check (true);

alter publication supabase_realtime add table public.competition_stages;

-- جدول الأسئلة التفاعلية (جولتان لكل مادة، وكل سؤال بقيمة 5 نقاط وصورة اختيارية)
create table if not exists public.competition_questions (
  id text primary key,
  stage_number integer not null default 1 check (stage_number between 1 and 12),
  subject_number integer not null default 1 check (subject_number between 1 and 6),
  round_number integer not null default 1 check (round_number in (1, 2)),
  category text not null default 'عام',
  difficulty text not null default 'متوسط',
  points integer not null default 5 check (points = 5),
  question_text text not null,
  options jsonb not null,
  correct_index integer not null default 0,
  hint text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.competition_questions enable row level security;

drop policy if exists "Allow public read competition_questions" on public.competition_questions;
create policy "Allow public read competition_questions"
  on public.competition_questions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow authenticated insert competition_questions" on public.competition_questions;
create policy "Allow authenticated insert competition_questions"
  on public.competition_questions
  for insert
  to authenticated
  with check (true);

drop policy if exists "Allow authenticated update competition_questions" on public.competition_questions;
create policy "Allow authenticated update competition_questions"
  on public.competition_questions
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Allow authenticated delete competition_questions" on public.competition_questions;
create policy "Allow authenticated delete competition_questions"
  on public.competition_questions
  for delete
  to authenticated
  using (true);

alter publication supabase_realtime add table public.competition_questions;

-- حاوية صور الأسئلة (Storage Bucket)
insert into storage.buckets (id, name, public)
values ('question-images', 'question-images', true)
on conflict (id) do nothing;

drop policy if exists "Allow public read question-images" on storage.objects;
create policy "Allow public read question-images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'question-images');

drop policy if exists "Allow authenticated upload question-images" on storage.objects;
create policy "Allow authenticated upload question-images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'question-images');
