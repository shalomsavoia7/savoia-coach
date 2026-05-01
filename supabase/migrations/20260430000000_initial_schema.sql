-- ============================================================================
-- SAVOIA COACH — סכמת מסד נתונים מלאה
-- PostgreSQL / Supabase
-- ============================================================================
-- כולל:
--   • טבלאות עם יחסים מלאים
--   • Row Level Security (RLS) לכל הטבלאות
--   • טריגרים ליצירה אוטומטית של פרופיל בעת הרשמה
--   • Storage buckets (תמונות, סרטונים, צ'קאין)
--   • אינדקסים לביצועים
-- ============================================================================

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

create type user_role as enum ('trainer', 'student');
create type muscle_group as enum (
  'chest',       -- חזה
  'back',        -- גב
  'shoulders',   -- כתפיים
  'biceps',      -- ביצפס
  'triceps',     -- טריצפס
  'legs',        -- רגליים
  'glutes',      -- ישבן
  'core',        -- בטן/ליבה
  'cardio',      -- אירובי
  'full_body'    -- גוף מלא
);
create type equipment_type as enum (
  'bodyweight',  -- משקל גוף
  'barbell',     -- מוט
  'dumbbell',    -- משקולות יד
  'machine',     -- מכונה
  'cable',       -- כבל
  'kettlebell',  -- קטלבל
  'band',        -- גומיה
  'other'
);
create type workout_status as enum ('draft', 'active', 'archived');
create type session_status as enum ('pending', 'in_progress', 'completed', 'skipped');
create type message_type as enum ('text', 'image', 'video', 'workout_share');

-- ============================================================================
-- 2. PROFILES (משתמשים)
-- ============================================================================
-- Extends Supabase auth.users with role and trainer-student relationships.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'student',
  full_name text not null,
  phone text,
  avatar_url text,
  date_of_birth date,
  gender text check (gender in ('male', 'female', 'other')),
  height_cm numeric(5,2),
  -- For students: which trainer they belong to
  trainer_id uuid references public.profiles(id) on delete set null,
  -- General notes the trainer keeps about a student
  trainer_notes text,
  -- Student goal description
  goal text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_trainer on public.profiles(trainer_id) where trainer_id is not null;
create index idx_profiles_role on public.profiles(role);

-- Auto-update timestamps
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'student')
  );
  return new;
end $$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. EXERCISES (ספריית תרגילים של המאמן)
-- ============================================================================

create table public.exercises (
  id uuid primary key default uuid_generate_v4(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  instructions text,
  youtube_url text,
  thumbnail_url text,
  muscle_group muscle_group not null,
  secondary_muscles muscle_group[],
  equipment equipment_type not null default 'bodyweight',
  difficulty smallint check (difficulty between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_exercises_trainer on public.exercises(trainer_id);
create index idx_exercises_muscle on public.exercises(muscle_group);

create trigger trg_exercises_updated
  before update on public.exercises
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. WORKOUT PLANS (תוכניות אימון)
-- ============================================================================

create table public.workout_plans (
  id uuid primary key default uuid_generate_v4(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  status workout_status not null default 'draft',
  -- How many days per week the plan covers
  days_per_week smallint check (days_per_week between 1 and 7),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_plans_trainer on public.workout_plans(trainer_id);
create index idx_plans_student on public.workout_plans(student_id);
create index idx_plans_status on public.workout_plans(status);

create trigger trg_plans_updated
  before update on public.workout_plans
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. WORKOUT DAYS (ימי אימון בתוך תוכנית — Day A / Day B …)
-- ============================================================================

create table public.workout_days (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid not null references public.workout_plans(id) on delete cascade,
  name text not null,                  -- "אימון A — דחיפה"
  day_order smallint not null,         -- 1, 2, 3...
  notes text,
  created_at timestamptz not null default now()
);

create index idx_workout_days_plan on public.workout_days(plan_id);
create unique index uq_workout_days_order on public.workout_days(plan_id, day_order);

-- ============================================================================
-- 6. PLAN EXERCISES (תרגילים מתוך תוכנית — סטים, חזרות, משקל, מנוחה)
-- ============================================================================

create table public.plan_exercises (
  id uuid primary key default uuid_generate_v4(),
  workout_day_id uuid not null references public.workout_days(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  exercise_order smallint not null,
  sets smallint not null check (sets > 0),
  reps text not null,                  -- "8-12" / "AMRAP" / "30 שניות"
  target_weight_kg numeric(6,2),
  rest_seconds smallint,
  tempo text,                          -- "3-1-1-0"
  notes text,
  superset_group smallint,             -- תרגילים עם אותו ערך = סופרסט
  created_at timestamptz not null default now()
);

create index idx_plan_exercises_day on public.plan_exercises(workout_day_id);

-- ============================================================================
-- 7. WORKOUT SESSIONS (אימון שהתבצע — מעקב בפועל של המתאמן)
-- ============================================================================

create table public.workout_sessions (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  workout_day_id uuid not null references public.workout_days(id) on delete restrict,
  status session_status not null default 'pending',
  started_at timestamptz,
  completed_at timestamptz,
  duration_minutes integer,
  notes text,
  rpe smallint check (rpe between 1 and 10),    -- מאמץ נתפס
  created_at timestamptz not null default now()
);

create index idx_sessions_student on public.workout_sessions(student_id);
create index idx_sessions_day on public.workout_sessions(workout_day_id);
create index idx_sessions_date on public.workout_sessions(created_at desc);

-- ============================================================================
-- 8. SET LOGS (כל סט שהתבצע — חזרות וקרגו בפועל)
-- ============================================================================

create table public.set_logs (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  plan_exercise_id uuid not null references public.plan_exercises(id) on delete restrict,
  set_number smallint not null,
  reps_done smallint not null,
  weight_kg numeric(6,2),
  rir smallint,                       -- "Reps in reserve"
  is_warmup boolean not null default false,
  performed_at timestamptz not null default now()
);

create index idx_set_logs_session on public.set_logs(session_id);
create index idx_set_logs_exercise on public.set_logs(plan_exercise_id);

-- ============================================================================
-- 9. WEEKLY CHECK-INS (צ'קאין שבועי)
-- ============================================================================

create table public.checkins (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  checkin_date date not null,
  weight_kg numeric(5,2),
  body_fat_percent numeric(4,2),
  waist_cm numeric(5,2),
  chest_cm numeric(5,2),
  hip_cm numeric(5,2),
  arm_cm numeric(5,2),
  thigh_cm numeric(5,2),
  energy_level smallint check (energy_level between 1 and 10),
  sleep_hours numeric(3,1),
  mood smallint check (mood between 1 and 10),
  notes text,
  trainer_feedback text,
  created_at timestamptz not null default now()
);

create unique index uq_checkin_per_week on public.checkins(student_id, checkin_date);
create index idx_checkins_student on public.checkins(student_id, checkin_date desc);

-- Photos attached to a check-in (front/side/back)
create table public.checkin_photos (
  id uuid primary key default uuid_generate_v4(),
  checkin_id uuid not null references public.checkins(id) on delete cascade,
  photo_url text not null,
  pose text check (pose in ('front', 'side', 'back', 'other')),
  created_at timestamptz not null default now()
);

create index idx_checkin_photos on public.checkin_photos(checkin_id);

-- ============================================================================
-- 10. CHAT (תקשורת מאמן ↔ מתאמן)
-- ============================================================================

create table public.conversations (
  id uuid primary key default uuid_generate_v4(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (trainer_id, student_id)
);

create index idx_conversations_trainer on public.conversations(trainer_id);
create index idx_conversations_student on public.conversations(student_id);

create table public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  message_type message_type not null default 'text',
  content text not null,
  attachment_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_messages_conversation on public.messages(conversation_id, created_at desc);
create index idx_messages_unread on public.messages(conversation_id) where read_at is null;

-- Bump conversation activity on every message
create or replace function public.bump_conversation()
returns trigger language plpgsql as $$
begin
  update public.conversations
    set last_message_at = new.created_at
    where id = new.conversation_id;
  return new;
end $$;

create trigger trg_bump_conversation
  after insert on public.messages
  for each row execute function public.bump_conversation();

-- ============================================================================
-- 11. NUTRITION (תזונה בסיסית)
-- ============================================================================

create table public.nutrition_plans (
  id uuid primary key default uuid_generate_v4(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  daily_calories integer,
  protein_g integer,
  carbs_g integer,
  fat_g integer,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_nutrition_student on public.nutrition_plans(student_id);

create trigger trg_nutrition_updated
  before update on public.nutrition_plans
  for each row execute function public.set_updated_at();

create table public.nutrition_meals (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid not null references public.nutrition_plans(id) on delete cascade,
  meal_order smallint not null,
  name text not null,                -- "ארוחת בוקר", "ארוחת צהריים"...
  time_of_day time,
  description text,
  calories integer,
  protein_g integer,
  carbs_g integer,
  fat_g integer
);

create index idx_meals_plan on public.nutrition_meals(plan_id);

-- ============================================================================
-- 12. ROW LEVEL SECURITY
-- ============================================================================

alter table public.profiles            enable row level security;
alter table public.exercises           enable row level security;
alter table public.workout_plans       enable row level security;
alter table public.workout_days        enable row level security;
alter table public.plan_exercises      enable row level security;
alter table public.workout_sessions    enable row level security;
alter table public.set_logs            enable row level security;
alter table public.checkins            enable row level security;
alter table public.checkin_photos      enable row level security;
alter table public.conversations       enable row level security;
alter table public.messages            enable row level security;
alter table public.nutrition_plans     enable row level security;
alter table public.nutrition_meals     enable row level security;

-- Helper: is the current user a trainer?
create or replace function public.is_trainer()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'trainer'
  );
$$;

-- Helper: is `student_uuid` a student of the current user?
create or replace function public.is_my_student(student_uuid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = student_uuid and trainer_id = auth.uid()
  );
$$;

-- ----- profiles -----
create policy "Users read own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Trainers read their students"
  on public.profiles for select
  using (trainer_id = auth.uid());

create policy "Students read their trainer"
  on public.profiles for select
  using (
    role = 'trainer'
    and id = (select trainer_id from public.profiles where id = auth.uid())
  );

create policy "Users update own profile"
  on public.profiles for update
  using (id = auth.uid());

create policy "Trainers update their students"
  on public.profiles for update
  using (trainer_id = auth.uid());

-- ----- exercises (only trainers manage their library) -----
create policy "Trainers manage own exercises"
  on public.exercises for all
  using (trainer_id = auth.uid())
  with check (trainer_id = auth.uid());

create policy "Students read trainer exercises"
  on public.exercises for select
  using (
    trainer_id = (select trainer_id from public.profiles where id = auth.uid())
  );

-- ----- workout_plans -----
create policy "Trainers manage their plans"
  on public.workout_plans for all
  using (trainer_id = auth.uid())
  with check (trainer_id = auth.uid());

create policy "Students read their plans"
  on public.workout_plans for select
  using (student_id = auth.uid());

-- ----- workout_days -----
create policy "Access workout_days through plan"
  on public.workout_days for all
  using (
    exists (
      select 1 from public.workout_plans p
      where p.id = workout_days.plan_id
      and (p.trainer_id = auth.uid() or p.student_id = auth.uid())
    )
  );

-- ----- plan_exercises -----
create policy "Access plan_exercises through plan"
  on public.plan_exercises for all
  using (
    exists (
      select 1 from public.workout_days d
      join public.workout_plans p on p.id = d.plan_id
      where d.id = plan_exercises.workout_day_id
      and (p.trainer_id = auth.uid() or p.student_id = auth.uid())
    )
  );

-- ----- workout_sessions -----
create policy "Students manage own sessions"
  on public.workout_sessions for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Trainers read student sessions"
  on public.workout_sessions for select
  using (public.is_my_student(student_id));

-- ----- set_logs -----
create policy "Access set_logs through session"
  on public.set_logs for all
  using (
    exists (
      select 1 from public.workout_sessions s
      where s.id = set_logs.session_id
      and (s.student_id = auth.uid() or public.is_my_student(s.student_id))
    )
  );

-- ----- checkins -----
create policy "Students manage own checkins"
  on public.checkins for all
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Trainers read student checkins"
  on public.checkins for select
  using (public.is_my_student(student_id));

create policy "Trainers add feedback to checkins"
  on public.checkins for update
  using (public.is_my_student(student_id));

-- ----- checkin_photos -----
create policy "Access checkin_photos through checkin"
  on public.checkin_photos for all
  using (
    exists (
      select 1 from public.checkins c
      where c.id = checkin_photos.checkin_id
      and (c.student_id = auth.uid() or public.is_my_student(c.student_id))
    )
  );

-- ----- conversations -----
create policy "Participants read conversations"
  on public.conversations for select
  using (trainer_id = auth.uid() or student_id = auth.uid());

create policy "Trainers create conversations"
  on public.conversations for insert
  with check (trainer_id = auth.uid() and public.is_my_student(student_id));

-- ----- messages -----
create policy "Participants read messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
      and (c.trainer_id = auth.uid() or c.student_id = auth.uid())
    )
  );

create policy "Participants send messages"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
      and (c.trainer_id = auth.uid() or c.student_id = auth.uid())
    )
  );

create policy "Senders update own messages"
  on public.messages for update
  using (sender_id = auth.uid());

-- ----- nutrition_plans -----
create policy "Trainers manage nutrition plans"
  on public.nutrition_plans for all
  using (trainer_id = auth.uid())
  with check (trainer_id = auth.uid());

create policy "Students read their nutrition plan"
  on public.nutrition_plans for select
  using (student_id = auth.uid());

-- ----- nutrition_meals -----
create policy "Access meals through plan"
  on public.nutrition_meals for all
  using (
    exists (
      select 1 from public.nutrition_plans p
      where p.id = nutrition_meals.plan_id
      and (p.trainer_id = auth.uid() or p.student_id = auth.uid())
    )
  );

-- ============================================================================
-- 13. STORAGE BUCKETS
-- ============================================================================
-- Run these as Supabase admin (Dashboard → Storage)

-- avatars        : public bucket for profile pictures
-- exercise-media : public bucket for exercise thumbnails / clips
-- checkin-photos : private bucket for progress photos
-- chat-media     : private bucket for chat attachments

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('exercise-media', 'exercise-media', true),
  ('checkin-photos', 'checkin-photos', false),
  ('chat-media', 'chat-media', false)
on conflict (id) do nothing;

-- Avatar policies
create policy "Avatars publicly readable"
  on storage.objects for select using (bucket_id = 'avatars');

create policy "Users upload own avatar"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Check-in photos: only the student and their trainer
create policy "Checkin photos visible to owner and trainer"
  on storage.objects for select using (
    bucket_id = 'checkin-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_my_student(((storage.foldername(name))[1])::uuid)
    )
  );

create policy "Students upload own checkin photos"
  on storage.objects for insert with check (
    bucket_id = 'checkin-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 14. HELPFUL VIEWS
-- ============================================================================

-- Quick-stat view for the trainer dashboard
create or replace view public.trainer_dashboard_stats as
select
  p.id as trainer_id,
  count(distinct s.id) filter (where s.active) as active_students,
  count(distinct ws.id) filter (where ws.completed_at >= now() - interval '7 days') as workouts_this_week,
  count(distinct c.id) filter (where c.checkin_date >= current_date - interval '7 days') as checkins_this_week
from public.profiles p
left join public.profiles s on s.trainer_id = p.id
left join public.workout_sessions ws on ws.student_id = s.id
left join public.checkins c on c.student_id = s.id
where p.role = 'trainer'
group by p.id;

-- ============================================================================
-- DONE
-- ============================================================================
-- Next steps:
-- 1) Run this script in Supabase SQL Editor
-- 2) Create the first trainer user via Authentication → Users → Add user,
--    then UPDATE public.profiles SET role = 'trainer' WHERE id = '<uuid>';
-- 3) Generate TS types:
--    npx supabase gen types typescript --project-id <id> > src/lib/types/database.ts
-- ============================================================================
