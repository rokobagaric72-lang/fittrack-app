-- Row-level-security and workflow tests. Synthetic users only.
-- Each block switches identity like PostgREST does: JWT claims + database role.

\o /dev/null
create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.assert(condition boolean, message text) returns void language plpgsql as $$
begin
  if condition is not true then raise exception 'ASSERTION FAILED: %', message; end if;
  raise notice 'ok - %', message;
end $$;

-- Asserts that a statement fails (RLS violation, permission error, constraint, …).
create function tests.assert_fails(statement text, message text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    raise notice 'ok - % [%]', message, sqlerrm;
    return;
  end;
  raise exception 'ASSERTION FAILED (statement succeeded): %', message;
end $$;
grant execute on all functions in schema tests to anon, authenticated;

-- Synthetic users
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.invalid'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.invalid'),
  ('00000000-0000-0000-0000-0000000000e1', 'editor@example.invalid'),
  ('00000000-0000-0000-0000-0000000000e2', 'reviewer@example.invalid'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.invalid');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000e1', 'content_editor'),
  ('00000000-0000-0000-0000-0000000000e2', 'content_reviewer'),
  ('00000000-0000-0000-0000-0000000000ad', 'super_admin');

select tests.assert((select count(*) from public.profiles) = 5, 'profiles are created automatically for new users');

-- ───────── Alice writes her own data ─────────
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;
insert into public.onboarding_answers (user_id, answers, engine_version) values (auth.uid(), '{"purpose":"study"}', 1);
insert into public.user_tasks (user_id, template_id, status) values (auth.uid(), 'register_address', 'in_progress');
update public.user_tasks set status = 'completed' where template_id = 'register_address';
insert into public.reminders (title, due_date, days_before) values ('Bürgeramt', '2027-01-10', '{7,1}');
insert into public.user_consents (user_id, consent_type, granted, policy_version) values (auth.uid(), 'personalization', true, '2026-12');
insert into public.personal_documents (type, expiry_date) values ('residence_permit', '2027-06-30');
insert into public.task_document_checks (user_id, template_id, checked) values (auth.uid(), 'register_address', '{0,2}');
select tests.assert_fails($$ update public.task_document_checks set checked = '{25}' where template_id = 'register_address' $$, 'document checklist indexes are validated');
select tests.assert_fails($$ insert into public.personal_documents (type) values ('bank_statement') $$, 'unknown document types are rejected');
select tests.assert((select count(*) from public.task_events) = 2, 'status changes are recorded as task events');
select tests.assert((select count(*) from public.user_tasks) = 1, 'alice sees her own task');
select tests.assert_fails($$ insert into public.user_tasks (user_id, template_id) values ('00000000-0000-0000-0000-00000000000b', 'x_task') $$, 'alice cannot write rows for bob');
select tests.assert_fails($$ insert into public.reminders (title, due_date, days_before) values ('x', '2027-01-01', '{400}') $$, 'reminder offsets are validated');
select tests.assert_fails($$ insert into public.user_roles (user_id, role) values (auth.uid(), 'super_admin') $$, 'users cannot grant themselves roles');
select tests.assert_fails($$ insert into public.task_events (user_id, template_id, to_status) values (auth.uid(), 'x_task', 'completed') $$, 'task history cannot be forged');
select tests.assert((select count(*) from public.audit_logs) = 0, 'regular users cannot read audit logs');
commit;

-- ───────── Scenario 11: Bob tries to access Alice’s data ─────────
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
select tests.assert((select count(*) from public.user_tasks) = 0, 'bob cannot read alice''s tasks');
select tests.assert((select count(*) from public.onboarding_answers) = 0, 'bob cannot read alice''s onboarding answers');
select tests.assert((select count(*) from public.reminders) = 0, 'bob cannot read alice''s reminders');
select tests.assert((select count(*) from public.task_events) = 0, 'bob cannot read alice''s task history');
select tests.assert((select count(*) from public.personal_documents) = 0, 'bob cannot read alice''s document metadata');
select tests.assert((select count(*) from public.task_document_checks) = 0, 'bob cannot read alice''s document checklists');
select tests.assert((select count(*) from public.user_consents) = 0, 'bob cannot read alice''s consents');
select tests.assert((select count(*) from public.profiles) = 1, 'bob sees only his own profile');
update public.user_tasks set status = 'not_started' where user_id = '00000000-0000-0000-0000-00000000000a';
delete from public.reminders;
select tests.assert(((public.export_my_data()) -> 'tasks') = '[]'::jsonb, 'bob''s export contains none of alice''s data');
commit;
select tests.assert((select status from public.user_tasks where user_id = '00000000-0000-0000-0000-00000000000a') = 'completed', 'bob''s update did not touch alice''s task');
select tests.assert((select count(*) from public.reminders) = 1, 'bob''s delete did not touch alice''s reminder');

-- ───────── Anonymous (guest) access ─────────
begin;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select tests.assert_fails($$ select count(*) from public.user_tasks $$, 'guests cannot query user tables');
select tests.assert_fails($$ select count(*) from public.personal_documents $$, 'guests cannot query document metadata');
select tests.assert_fails($$ select public.export_my_data() $$, 'guests cannot call export');
select tests.assert_fails($$ select public.delete_my_account() $$, 'guests cannot call account deletion');
select tests.assert_fails($$ select public.approve_article('guide-buergeramt') $$, 'guests cannot call approval');
select tests.assert((select count(*) from public.knowledge_articles) = 0, 'guests see no unpublished articles');
select tests.assert((select count(*) from public.official_sources) > 0, 'guests can read official sources');
select tests.assert((select count(*) from public.feature_flags) > 0, 'guests can read feature flags');
commit;

-- ───────── Editorial workflow & four-eyes principle ─────────
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
set local role authenticated;
select tests.assert((select count(*) from public.knowledge_articles) > 0, 'editors see draft content');
select tests.assert_fails($$ insert into public.knowledge_articles (id, slug, kind, category, status) values ('x-pub', 'x-pub', 'article', 'everyday', 'published') $$, 'editors cannot create published articles');
select tests.assert_fails($$ update public.knowledge_articles set status = 'published' where id = 'guide-buergeramt' $$, 'editors cannot publish directly');
select tests.assert_fails($$ select public.approve_article('guide-buergeramt') $$, 'editors cannot approve');
select tests.assert_fails($$ insert into public.official_sources (id, name, publisher, url, kind) values ('bad', '{"en":"x","de":"x"}', 'x', 'http://insecure.example', 'federal') $$, 'source URLs must use https');
update public.article_translations set summary = summary || ' ' where article_id = 'guide-buergeramt' and locale = 'en';
select tests.assert((select last_edited_by from public.knowledge_articles where id = 'guide-buergeramt') = auth.uid(), 'translation edits mark the editor on the article');
commit;

begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
set local role authenticated;
select public.approve_article('guide-buergeramt', 'Checked against BMG');
select tests.assert((select status from public.knowledge_articles where id = 'guide-buergeramt') = 'published', 'reviewer can approve someone else''s change');
select tests.assert((select next_review_at from public.knowledge_articles where id = 'guide-buergeramt') = current_date + 180, 'approval schedules the next review');
select tests.assert((select count(*) from public.content_versions where article_id = 'guide-buergeramt') = 1, 'approval stores a version snapshot');
update public.article_translations set summary = summary || ' [reviewer edit]' where article_id = 'article-emergency' and locale = 'de';
select tests.assert(not exists (select 1 from public.article_translations where summary like '%[reviewer edit]'), 'reviewers cannot edit translations');
commit;

-- A super admin who edits content cannot approve that same change.
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
update public.article_translations set summary = summary || '.' where article_id = 'article-emergency' and locale = 'de';
select tests.assert_fails($$ select public.approve_article('article-emergency') $$, 'nobody can approve their own changes (four-eyes)');
commit;

begin;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select tests.assert((select count(*) from public.knowledge_articles) = 1, 'guests see the published article');
select tests.assert((select count(*) from public.article_translations) = 2, 'guests see translations of published articles only');
commit;

-- Editing published content sends it back to review.
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
set local role authenticated;
update public.article_translations set title = title where article_id = 'guide-buergeramt' and locale = 'de';
select tests.assert((select status from public.knowledge_articles where id = 'guide-buergeramt') = 'pending_review', 'editing published content requires a new review');
commit;

-- ───────── Super admin & audit ─────────
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);
set local role authenticated;
update public.feature_flags set enabled = true where key = 'social_login';
select tests.assert((select count(*) from public.audit_logs where action = 'flag.changed' and entity_id = 'social_login' and metadata ->> 'op' = 'update') = 1, 'feature flag changes are audited');
select tests.assert((select count(*) from public.audit_logs where action = 'role.granted') = 3, 'role grants are audited');
select tests.assert((select count(*) from public.audit_logs where action = 'content.status_changed') >= 2, 'content status changes are audited');
select tests.assert((select count(*) from public.user_tasks) = 0, 'admins have no default access to private user data');
select tests.assert((select count(*) from public.onboarding_answers) = 0, 'admins cannot read onboarding answers');
commit;

begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
set local role authenticated;
update public.feature_flags set enabled = true where key = 'community';
insert into public.user_feedback (message) values ('Synthetic feedback');
select tests.assert_fails($$ insert into public.user_feedback (message, status) values ('Synthetic', 'resolved') $$, 'users cannot pre-resolve feedback');
commit;
select tests.assert((select enabled from public.feature_flags where key = 'community') = false, 'regular users cannot change feature flags');

begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
set local role authenticated;
select tests.assert((select count(*) from public.user_feedback) = 0, 'editors cannot read user feedback');
commit;

-- ───────── Scenario 10: export and account deletion ─────────
begin;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;
select tests.assert(jsonb_array_length(public.export_my_data() -> 'tasks') = 1, 'export contains own tasks');
select tests.assert((public.export_my_data() -> 'onboarding_answers' -> 'answers' ->> 'purpose') = 'study', 'export contains onboarding answers');
select tests.assert(jsonb_array_length(public.export_my_data() -> 'documents') = 1, 'export contains document metadata');
select public.delete_my_account();
commit;

select tests.assert(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'account deletion removes the auth user');
select tests.assert(not exists (select 1 from public.user_tasks where user_id = '00000000-0000-0000-0000-00000000000a'), 'account deletion cascades to tasks');
select tests.assert(not exists (select 1 from public.onboarding_answers where user_id = '00000000-0000-0000-0000-00000000000a'), 'account deletion cascades to answers');
select tests.assert(not exists (select 1 from public.reminders), 'account deletion cascades to reminders');
select tests.assert(not exists (select 1 from public.personal_documents), 'account deletion cascades to document metadata');
select tests.assert(not exists (select 1 from public.task_document_checks), 'account deletion cascades to document checklists');
select tests.assert(not exists (select 1 from public.task_events where user_id = '00000000-0000-0000-0000-00000000000a'), 'account deletion cascades to history');
select tests.assert((select count(*) from public.audit_logs where action = 'account.deleted' and entity_id is null and actor_id is null) = 1, 'deletion audit entry contains no personal identifiers');

-- ───────── Outdated content detection ─────────
update public.knowledge_articles set status = 'pending_review' where id = 'article-banking';
select set_config('newhere.approving', 'on', false);
update public.knowledge_articles set status = 'published', next_review_at = current_date - 1 where id = 'article-banking';
select set_config('newhere.approving', 'off', false);
select tests.assert(public.flag_outdated_articles() = 1, 'overdue reviews are flagged');
select tests.assert((select status from public.knowledge_articles where id = 'article-banking') = 'needs_update', 'flagged content is marked needs_update');

\o
\echo 'ALL DATABASE TESTS PASSED'
