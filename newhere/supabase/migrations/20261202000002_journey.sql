-- NewHere. — Personal journey: onboarding answers, task states, task history, reminders.
-- Task templates and rules live in the versioned @newhere/domain catalogue (see docs/DECISIONS.md, ADR-004);
-- the database stores only user state plus the template id + version it refers to.

create table public.onboarding_answers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Validated by @newhere/validation (onboardingProfileSchema) before writing.
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  engine_version integer not null check (engine_version > 0),
  updated_at timestamptz not null default now()
);
comment on column public.onboarding_answers.answers is 'Voluntary onboarding answers. Sensitive (may contain residence status). Never log.';

create table public.user_journeys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  engine_version integer not null,
  generated_at timestamptz not null default now()
);

create table public.user_tasks (
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id text not null check (template_id ~ '^[a-z0-9_]{2,80}$'),
  template_version integer not null default 1,
  status public.task_status not null default 'not_started',
  note text check (char_length(note) <= 2000),
  updated_at timestamptz not null default now(),
  primary key (user_id, template_id)
);
create index user_tasks_user_status_idx on public.user_tasks (user_id, status);

create table public.task_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id text not null,
  from_status public.task_status,
  to_status public.task_status not null,
  created_at timestamptz not null default now()
);
create index task_events_user_idx on public.task_events (user_id, created_at desc);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_template_id text check (task_template_id ~ '^[a-z0-9_]{2,80}$'),
  title text not null check (char_length(title) between 1 and 120),
  due_date date not null,
  days_before smallint[] not null check (
    cardinality(days_before) between 1 and 8 and 0 <= all (days_before) and 365 >= all (days_before)
  ),
  hour smallint not null default 9 check (hour between 0 and 23),
  minute smallint not null default 0 check (minute between 0 and 59),
  deadline_kind public.deadline_kind not null default 'personal',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reminders_user_due_idx on public.reminders (user_id, due_date);

create trigger onboarding_answers_updated_at before update on public.onboarding_answers for each row execute function public.set_updated_at();
create trigger reminders_updated_at before update on public.reminders for each row execute function public.set_updated_at();
-- user_tasks.updated_at is set by the client (last-write-wins sync), not overwritten here.

-- Record every status change (history for the user, never visible to others).
create or replace function public.record_task_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.task_events (user_id, template_id, from_status, to_status)
    values (new.user_id, new.template_id, case when tg_op = 'UPDATE' then old.status end, new.status);
  end if;
  return new;
end;
$$;
create trigger user_tasks_event after insert or update on public.user_tasks
  for each row execute function public.record_task_event();

alter table public.onboarding_answers enable row level security;
alter table public.user_journeys enable row level security;
alter table public.user_tasks enable row level security;
alter table public.task_events enable row level security;
alter table public.reminders enable row level security;

create policy "onboarding_answers: own" on public.onboarding_answers
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_journeys: own" on public.user_journeys
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_tasks: own" on public.user_tasks
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "task_events: read own" on public.task_events
  for select to authenticated using (user_id = auth.uid());
create policy "reminders: own" on public.reminders
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.onboarding_answers, public.user_journeys, public.user_tasks, public.task_events, public.reminders from anon;
grant select, insert, update, delete on public.onboarding_answers, public.user_journeys, public.user_tasks, public.reminders to authenticated;
grant select on public.task_events to authenticated;
