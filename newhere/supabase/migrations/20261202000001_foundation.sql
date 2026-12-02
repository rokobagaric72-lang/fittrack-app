-- NewHere. — Foundation: roles, profiles, preferences, consents.
-- Security model: every table has RLS enabled. Users only ever see their own rows.
-- Staff access is granted through explicit roles (public.user_roles), never by default.

create extension if not exists pgcrypto with schema extensions;

-- ─────────────────────────── Enums ───────────────────────────
create type public.app_role as enum (
  'super_admin',
  'content_editor',
  'content_reviewer',
  'support',
  'moderator',
  'organization_admin'
);

create type public.task_status as enum (
  'not_started',
  'in_progress',
  'waiting_appointment',
  'waiting_documents',
  'completed',
  'not_applicable',
  'needs_verification'
);

create type public.deadline_kind as enum ('legal', 'authority_notified', 'recommended', 'personal', 'ai_unconfirmed');
create type public.review_status as enum ('draft', 'pending_review', 'published', 'needs_update', 'archived');
create type public.theme_preference as enum ('system', 'light', 'dark');

-- ─────────────────────────── Helpers ───────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─────────────────────────── Roles ───────────────────────────
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
comment on table public.user_roles is 'Staff roles (RBAC). Regular users have no rows here.';

-- SECURITY DEFINER so policies can check roles without recursive RLS evaluation.
create or replace function public.has_role(required public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = required
  );
$$;

create or replace function public.has_any_role(required public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role = any (required)
  );
$$;

alter table public.user_roles enable row level security;

create policy "user_roles: read own" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.has_role('super_admin'));
create policy "user_roles: super admin manages" on public.user_roles
  for all to authenticated
  using (public.has_role('super_admin'))
  with check (public.has_role('super_admin'));

-- ─────────────────────────── Audit log ───────────────────────────
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null check (action ~ '^[a-z_]+\.[a-z_]+$'),
  entity text not null,
  entity_id text,
  -- Never store document contents, answers or other personal data here.
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

alter table public.audit_logs enable row level security;
create policy "audit_logs: super admin reads" on public.audit_logs
  for select to authenticated using (public.has_role('super_admin'));
-- No insert/update/delete policies: writes happen only through write_audit().

create or replace function public.write_audit(p_action text, p_entity text, p_entity_id text, p_metadata jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, entity, entity_id, metadata)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
$$;
revoke execute on function public.write_audit(text, text, text, jsonb) from public, anon, authenticated;

create or replace function public.audit_user_roles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit('role.granted', 'user_roles', new.user_id::text, jsonb_build_object('role', new.role));
    return new;
  else
    perform public.write_audit('role.revoked', 'user_roles', old.user_id::text, jsonb_build_object('role', old.role));
    return old;
  end if;
end;
$$;
create trigger user_roles_audit after insert or delete on public.user_roles
  for each row execute function public.audit_user_roles();

-- ─────────────────────────── Profiles & preferences ───────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'en' check (locale ~ '^[a-z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Minimal user profile. No names or contact data are required.';

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme public.theme_preference not null default 'system',
  notifications_enabled boolean not null default false,
  reminder_hour smallint not null default 9 check (reminder_hour between 0 and 23),
  updated_at timestamptz not null default now()
);

create table public.user_consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_type text not null check (consent_type in ('terms_privacy', 'personalization', 'ai_processing', 'document_processing')),
  granted boolean not null,
  policy_version text not null,
  created_at timestamptz not null default now()
);
comment on table public.user_consents is 'Append-only consent history. Latest row per type is authoritative.';
create index user_consents_user_idx on public.user_consents (user_id, consent_type, created_at desc);

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger user_preferences_updated_at before update on public.user_preferences for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_consents enable row level security;

create policy "profiles: own" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "user_preferences: own" on public.user_preferences
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_consents: read own" on public.user_consents
  for select to authenticated using (user_id = auth.uid());
create policy "user_consents: insert own" on public.user_consents
  for insert to authenticated with check (user_id = auth.uid());

-- Create profile + preferences automatically for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Explicit grants (defense in depth on top of RLS): anonymous users get nothing here.
revoke all on public.user_roles, public.audit_logs, public.profiles, public.user_preferences, public.user_consents from anon;
grant select, insert, update, delete on public.user_roles to authenticated;
grant select on public.audit_logs to authenticated;
grant select, insert, update, delete on public.profiles, public.user_preferences to authenticated;
grant select, insert on public.user_consents to authenticated;
