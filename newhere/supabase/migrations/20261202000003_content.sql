-- NewHere. — Knowledge base with editorial workflow and four-eyes review.
-- Published content is public (also for guests). Drafts are visible to editorial staff only.
-- Publishing is only possible through approve_article(), by a reviewer who did not make the last edit.

create table public.official_sources (
  id text primary key check (id ~ '^[a-z0-9_]{2,60}$'),
  name jsonb not null check (jsonb_typeof(name) = 'object' and name ? 'en' and name ? 'de'),
  publisher text not null,
  url text not null check (url ~ '^https://[^\s]+$'),
  kind text not null check (kind in ('law', 'federal', 'state', 'municipal', 'university', 'nonprofit')),
  last_checked_at date,
  -- Set by automated link checks; never overwrites content automatically.
  last_check_failed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.knowledge_articles (
  id text primary key check (id ~ '^[a-z0-9-]{2,80}$'),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  kind text not null check (kind in ('article', 'authority_guide')),
  category text not null check (category in ('authorities', 'residence', 'health', 'housing', 'finance', 'study', 'work', 'family', 'everyday', 'emergency')),
  audiences text[] not null default '{}',
  german_term text,
  country char(2) not null default 'DE',
  state text check (state is null or state ~ '^[A-Z]{2}$'),
  city text,
  valid_from date not null default current_date,
  valid_until date,
  last_reviewed_at date,
  next_review_at date,
  version integer not null default 1,
  status public.review_status not null default 'draft',
  legally_relevant boolean not null default true,
  essential boolean not null default false,
  editor_id uuid references auth.users (id) on delete set null,
  last_edited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (valid_until is null or valid_until >= valid_from)
);
create index knowledge_articles_status_idx on public.knowledge_articles (status, category);
create index knowledge_articles_review_due_idx on public.knowledge_articles (next_review_at) where status = 'published';

create table public.article_translations (
  article_id text not null references public.knowledge_articles (id) on delete cascade,
  locale text not null check (locale ~ '^[a-z]{2}$'),
  title text not null check (char_length(title) between 1 and 200),
  summary text not null check (char_length(summary) <= 600),
  -- Structured body: { sections: [...], guide?: {...} } as in @newhere/domain Article.
  body jsonb not null default '{}'::jsonb check (jsonb_typeof(body) = 'object'),
  machine_translated boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (article_id, locale)
);

create table public.article_sources (
  article_id text not null references public.knowledge_articles (id) on delete cascade,
  source_id text not null references public.official_sources (id) on delete restrict,
  primary key (article_id, source_id)
);

create table public.content_versions (
  id bigint generated always as identity primary key,
  article_id text not null references public.knowledge_articles (id) on delete cascade,
  version integer not null,
  snapshot jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (article_id, version)
);

create table public.content_reviews (
  id bigint generated always as identity primary key,
  article_id text not null references public.knowledge_articles (id) on delete cascade,
  version integer not null,
  reviewer_id uuid references auth.users (id) on delete set null,
  decision text not null check (decision in ('approved', 'changes_requested')),
  comment text check (char_length(comment) <= 2000),
  created_at timestamptz not null default now()
);

create trigger official_sources_updated_at before update on public.official_sources for each row execute function public.set_updated_at();
create trigger article_translations_updated_at before update on public.article_translations for each row execute function public.set_updated_at();

-- ─────────────── Workflow guard ───────────────
create or replace function public.guard_article_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  approving boolean := coalesce(current_setting('newhere.approving', true), '') = 'on';
  content_changed boolean;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.status = 'published' and not approving then
      raise exception 'Articles cannot be created as published. Use approve_article().' using errcode = '42501';
    end if;
    new.last_edited_by := auth.uid();
    return new;
  end if;

  if new.status = 'published' and old.status <> 'published' and not approving then
    raise exception 'Publishing requires approve_article().' using errcode = '42501';
  end if;

  content_changed := (new.kind, new.category, new.audiences, new.german_term, new.state, new.city, new.valid_from, new.valid_until, new.legally_relevant, new.essential)
    is distinct from (old.kind, old.category, old.audiences, old.german_term, old.state, old.city, old.valid_from, old.valid_until, old.legally_relevant, old.essential)
    or coalesce(current_setting('newhere.content_touched', true), '') = 'on';

  if content_changed and not approving then
    new.last_edited_by := auth.uid();
    new.version := old.version + 1;
    -- Any edit to published content sends it back to review.
    if old.status = 'published' then
      new.status := 'pending_review';
    end if;
  end if;
  return new;
end;
$$;
create trigger knowledge_articles_guard before insert or update on public.knowledge_articles
  for each row execute function public.guard_article_change();

-- Translation or source edits count as content edits of the parent article.
create or replace function public.touch_parent_article()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform set_config('newhere.content_touched', 'on', true);
  update public.knowledge_articles set updated_at = now()
   where id = coalesce(new.article_id, old.article_id);
  perform set_config('newhere.content_touched', 'off', true);
  return coalesce(new, old);
end;
$$;
create trigger article_translations_touch after insert or update or delete on public.article_translations
  for each row execute function public.touch_parent_article();
create trigger article_sources_touch after insert or delete on public.article_sources
  for each row execute function public.touch_parent_article();

create or replace function public.audit_article_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    perform public.write_audit('content.status_changed', 'knowledge_articles', new.id,
      jsonb_build_object('from', old.status, 'to', new.status, 'version', new.version));
  end if;
  return new;
end;
$$;
create trigger knowledge_articles_audit after update on public.knowledge_articles
  for each row execute function public.audit_article_status();

-- ─────────────── Workflow functions ───────────────
create or replace function public.submit_article_for_review(p_article_id text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.knowledge_articles set status = 'pending_review'
   where id = p_article_id and status in ('draft', 'needs_update');
  if not found then
    raise exception 'Article not found or not in a submittable state' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.approve_article(p_article_id text, p_comment text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.knowledge_articles;
begin
  if not public.has_any_role(array['content_reviewer', 'super_admin']::public.app_role[]) then
    raise exception 'Only reviewers may approve content' using errcode = '42501';
  end if;
  select * into a from public.knowledge_articles where id = p_article_id for update;
  if not found then raise exception 'Article not found' using errcode = 'P0002'; end if;
  if a.status <> 'pending_review' then
    raise exception 'Only articles pending review can be approved' using errcode = '22023';
  end if;
  if a.last_edited_by = auth.uid() then
    raise exception 'Four-eyes principle: you cannot approve your own changes' using errcode = '42501';
  end if;
  if not exists (select 1 from public.article_translations t where t.article_id = a.id and t.locale = 'en')
     or not exists (select 1 from public.article_translations t where t.article_id = a.id and t.locale = 'de') then
    raise exception 'English and German translations are required' using errcode = '22023';
  end if;
  if a.legally_relevant and not exists (select 1 from public.article_sources s where s.article_id = a.id) then
    raise exception 'Legally relevant content needs at least one official source' using errcode = '22023';
  end if;

  perform set_config('newhere.approving', 'on', true);
  update public.knowledge_articles
     set status = 'published', last_reviewed_at = current_date, next_review_at = current_date + 180
   where id = a.id;
  perform set_config('newhere.approving', 'off', true);

  insert into public.content_reviews (article_id, version, reviewer_id, decision, comment)
  values (a.id, a.version, auth.uid(), 'approved', p_comment);

  insert into public.content_versions (article_id, version, snapshot, created_by)
  select a.id, a.version,
         jsonb_build_object(
           'article', to_jsonb(k),
           'translations', coalesce((select jsonb_agg(to_jsonb(t)) from public.article_translations t where t.article_id = a.id), '[]'::jsonb),
           'sources', coalesce((select jsonb_agg(s.source_id) from public.article_sources s where s.article_id = a.id), '[]'::jsonb)),
         auth.uid()
    from public.knowledge_articles k where k.id = a.id
  on conflict (article_id, version) do nothing;
end;
$$;

create or replace function public.request_article_changes(p_article_id text, p_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v integer;
begin
  if not public.has_any_role(array['content_reviewer', 'super_admin']::public.app_role[]) then
    raise exception 'Only reviewers may request changes' using errcode = '42501';
  end if;
  update public.knowledge_articles set status = 'draft'
   where id = p_article_id and status = 'pending_review'
   returning version into v;
  if not found then raise exception 'Article not pending review' using errcode = '22023'; end if;
  insert into public.content_reviews (article_id, version, reviewer_id, decision, comment)
  values (p_article_id, v, auth.uid(), 'changes_requested', p_comment);
end;
$$;

-- Marks published articles whose review date has passed (run daily via pg_cron or a scheduled function).
create or replace function public.flag_outdated_articles()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  perform set_config('newhere.approving', 'on', true);
  update public.knowledge_articles set status = 'needs_update'
   where status = 'published' and (next_review_at < current_date or valid_until < current_date);
  get diagnostics n = row_count;
  perform set_config('newhere.approving', 'off', true);
  return n;
end;
$$;
revoke execute on function public.flag_outdated_articles() from public, anon, authenticated;

-- ─────────────── RLS ───────────────
alter table public.official_sources enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.article_translations enable row level security;
alter table public.article_sources enable row level security;
alter table public.content_versions enable row level security;
alter table public.content_reviews enable row level security;

create or replace function public.is_content_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_any_role(array['content_editor', 'content_reviewer', 'super_admin']::public.app_role[]);
$$;

create policy "official_sources: public read" on public.official_sources for select to anon, authenticated using (true);
create policy "official_sources: staff write" on public.official_sources for all to authenticated
  using (public.is_content_staff()) with check (public.is_content_staff());

create policy "articles: public reads published" on public.knowledge_articles for select to anon, authenticated
  using (status = 'published' or public.is_content_staff());
create policy "articles: editors insert" on public.knowledge_articles for insert to authenticated
  with check (public.has_any_role(array['content_editor', 'super_admin']::public.app_role[]) and status in ('draft', 'pending_review'));
create policy "articles: staff update" on public.knowledge_articles for update to authenticated
  using (public.is_content_staff()) with check (public.is_content_staff());
create policy "articles: super admin deletes" on public.knowledge_articles for delete to authenticated
  using (public.has_role('super_admin'));

create policy "translations: readable with article" on public.article_translations for select to anon, authenticated
  using (exists (select 1 from public.knowledge_articles a where a.id = article_id));
create policy "translations: editors write" on public.article_translations for all to authenticated
  using (public.has_any_role(array['content_editor', 'super_admin']::public.app_role[]))
  with check (public.has_any_role(array['content_editor', 'super_admin']::public.app_role[]));

create policy "article_sources: readable with article" on public.article_sources for select to anon, authenticated
  using (exists (select 1 from public.knowledge_articles a where a.id = article_id));
create policy "article_sources: editors write" on public.article_sources for all to authenticated
  using (public.has_any_role(array['content_editor', 'super_admin']::public.app_role[]))
  with check (public.has_any_role(array['content_editor', 'super_admin']::public.app_role[]));

create policy "content_versions: staff read" on public.content_versions for select to authenticated using (public.is_content_staff());
create policy "content_reviews: staff read" on public.content_reviews for select to authenticated using (public.is_content_staff());

grant select on public.official_sources, public.knowledge_articles, public.article_translations, public.article_sources to anon, authenticated;
grant insert, update, delete on public.official_sources, public.knowledge_articles, public.article_translations, public.article_sources to authenticated;
grant select on public.content_versions, public.content_reviews to authenticated;
revoke all on public.content_versions, public.content_reviews from anon;
revoke execute on function public.approve_article(text, text), public.request_article_changes(text, text), public.submit_article_for_review(text) from public, anon;
grant execute on function public.submit_article_for_review(text), public.approve_article(text, text), public.request_article_changes(text, text) to authenticated;
