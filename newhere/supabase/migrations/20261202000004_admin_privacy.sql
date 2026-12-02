-- NewHere. — Feature flags, user feedback, data export and account deletion.

create table public.feature_flags (
  key text primary key check (key ~ '^[a-z0-9_]{2,60}$'),
  enabled boolean not null default false,
  description text not null default '',
  updated_at timestamptz not null default now()
);
create trigger feature_flags_updated_at before update on public.feature_flags for each row execute function public.set_updated_at();

create or replace function public.audit_feature_flags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.write_audit('flag.changed', 'feature_flags', coalesce(new.key, old.key),
    jsonb_build_object('enabled', case when tg_op = 'DELETE' then null else new.enabled end, 'op', lower(tg_op)));
  return coalesce(new, old);
end;
$$;
create trigger feature_flags_audit after insert or update or delete on public.feature_flags
  for each row execute function public.audit_feature_flags();

alter table public.feature_flags enable row level security;
create policy "feature_flags: public read" on public.feature_flags for select to anon, authenticated using (true);
create policy "feature_flags: super admin writes" on public.feature_flags for all to authenticated
  using (public.has_role('super_admin')) with check (public.has_role('super_admin'));
grant select on public.feature_flags to anon, authenticated;
grant insert, update, delete on public.feature_flags to authenticated;

insert into public.feature_flags (key, enabled, description) values
  ('ai_assistant', false, 'Phase 2: NewHere AI chat (requires AI provider + privacy review)'),
  ('letter_scanner', false, 'Phase 2: AI letter scanner (requires DPIA)'),
  ('cloud_documents', false, 'Phase 3: cloud storage of original documents (requires security review)'),
  ('community', false, 'Phase 4: community & buddy system (requires moderation)'),
  ('social_login', false, 'Google / Apple sign-in (requires provider configuration)')
on conflict (key) do nothing;

create table public.user_feedback (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users (id) on delete cascade,
  message text not null check (char_length(message) between 3 and 2000),
  context text check (char_length(context) <= 120),
  app_version text check (char_length(app_version) <= 40),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);
create index user_feedback_status_idx on public.user_feedback (status, created_at desc);

alter table public.user_feedback enable row level security;
create policy "feedback: insert own" on public.user_feedback for insert to authenticated with check (user_id = auth.uid() and status = 'new');
create policy "feedback: read own or support" on public.user_feedback for select to authenticated
  using (user_id = auth.uid() or public.has_any_role(array['support', 'super_admin']::public.app_role[]));
create policy "feedback: support updates" on public.user_feedback for update to authenticated
  using (public.has_any_role(array['support', 'super_admin']::public.app_role[]))
  with check (public.has_any_role(array['support', 'super_admin']::public.app_role[]));
revoke all on public.user_feedback from anon;
grant select, insert, update on public.user_feedback to authenticated;

-- ─────────────── GDPR: export (Art. 15/20) ───────────────
-- SECURITY INVOKER: RLS guarantees that only the caller's own rows are returned.
create or replace function public.export_my_data()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'exported_at', now(),
    'user_id', auth.uid(),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = auth.uid()),
    'preferences', (select to_jsonb(p) from public.user_preferences p where p.user_id = auth.uid()),
    'onboarding_answers', (select to_jsonb(o) from public.onboarding_answers o where o.user_id = auth.uid()),
    'consents', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from public.user_consents c where c.user_id = auth.uid()), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(to_jsonb(t)) from public.user_tasks t where t.user_id = auth.uid()), '[]'::jsonb),
    'task_events', coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at) from public.task_events e where e.user_id = auth.uid()), '[]'::jsonb),
    'reminders', coalesce((select jsonb_agg(to_jsonb(r)) from public.reminders r where r.user_id = auth.uid()), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(to_jsonb(f)) from public.user_feedback f where f.user_id = auth.uid()), '[]'::jsonb)
  );
$$;
revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- ─────────────── GDPR: erasure (Art. 17) ───────────────
-- Deletes the auth user; all personal tables cascade. The audit entry contains no personal data.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
  insert into public.audit_logs (actor_id, action, entity, entity_id, metadata)
  values (null, 'account.deleted', 'auth.users', null, '{}'::jsonb);
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
