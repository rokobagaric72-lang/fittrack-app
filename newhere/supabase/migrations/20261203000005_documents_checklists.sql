-- NewHere. — Document checklists per task and personal document metadata (expiry reminders).
-- Only metadata is stored: type, optional label, expiry date. No files, no document numbers.

-- Separate table (not a user_tasks column) so ticking a document never creates or overwrites a task status.
create table public.task_document_checks (
  user_id uuid not null references auth.users (id) on delete cascade,
  template_id text not null check (template_id ~ '^[a-z0-9_]{2,80}$'),
  checked smallint[] not null default '{}'
    check (cardinality(checked) <= 20 and 0 <= all (checked) and 19 >= all (checked)),
  updated_at timestamptz not null default now(),
  primary key (user_id, template_id)
);
alter table public.task_document_checks enable row level security;
create policy "task_document_checks: own" on public.task_document_checks
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.task_document_checks from anon;
grant select, insert, update, delete on public.task_document_checks to authenticated;

create table public.personal_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('passport', 'visa', 'residence_permit', 'id_card', 'health_insurance_card', 'driving_licence', 'student_id', 'other')),
  label text check (char_length(label) <= 60),
  expiry_date date,
  reminder_id uuid references public.reminders (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.personal_documents is 'Document metadata for expiry reminders. Never store document numbers or scans here.';
create index personal_documents_user_idx on public.personal_documents (user_id, expiry_date);
create trigger personal_documents_updated_at before update on public.personal_documents for each row execute function public.set_updated_at();

alter table public.personal_documents enable row level security;
create policy "personal_documents: own" on public.personal_documents
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.personal_documents from anon;
grant select, insert, update, delete on public.personal_documents to authenticated;

-- Export now includes document metadata.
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
    'document_checks', coalesce((select jsonb_agg(to_jsonb(c)) from public.task_document_checks c where c.user_id = auth.uid()), '[]'::jsonb),
    'task_events', coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at) from public.task_events e where e.user_id = auth.uid()), '[]'::jsonb),
    'reminders', coalesce((select jsonb_agg(to_jsonb(r)) from public.reminders r where r.user_id = auth.uid()), '[]'::jsonb),
    'documents', coalesce((select jsonb_agg(to_jsonb(d)) from public.personal_documents d where d.user_id = auth.uid()), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(to_jsonb(f)) from public.user_feedback f where f.user_id = auth.uid()), '[]'::jsonb)
  );
$$;
