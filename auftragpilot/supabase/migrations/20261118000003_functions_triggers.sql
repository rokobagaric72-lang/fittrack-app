-- =============================================================================
-- AuftragPilot AI – Funktionen, RPCs und Trigger
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Profil automatisch bei Registrierung anlegen / E-Mail synchron halten
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- workspace_id darf nach Anlage nie geändert werden (Mandantenwechsel verhindern)
-- -----------------------------------------------------------------------------
create or replace function public.prevent_workspace_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'workspace_id ist unveränderlich' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'workspace_members', 'workspace_invitations', 'leads', 'calls', 'appointments',
    'callback_tasks', 'offers', 'notifications', 'notification_preferences',
    'subscriptions', 'integrations', 'integration_secrets', 'assistant_settings'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.prevent_workspace_change()',
      t || '_ws_immutable', t
    );
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- Letzten Owner eines Workspaces schützen
-- -----------------------------------------------------------------------------
create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_count integer;
begin
  if old.role <> 'owner' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'owner' then
    return new;
  end if;
  -- Workspace wird gerade gelöscht (Cascade) → erlauben
  if not exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
    return coalesce(new, old);
  end if;
  select count(*) into owner_count
  from public.workspace_members
  where workspace_id = old.workspace_id and role = 'owner';
  if owner_count <= 1 then
    raise exception 'Der letzte Inhaber eines Workspaces kann nicht entfernt oder herabgestuft werden.'
      using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger workspace_members_protect_last_owner
  before update of role or delete on public.workspace_members
  for each row execute function public.protect_last_owner();

-- -----------------------------------------------------------------------------
-- Interne Hilfen: Benachrichtigungen, Aktivitäten, Labels
-- (nicht für Clients freigegeben)
-- -----------------------------------------------------------------------------
create or replace function public.label_de(kind text, val text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case kind
    when 'lead_status' then case val
      when 'new' then 'Neu' when 'contacted' then 'Kontaktiert'
      when 'appointment_scheduled' then 'Termin vereinbart'
      when 'offer_created' then 'Angebot erstellt' when 'won' then 'Gewonnen'
      when 'lost' then 'Verloren' else val end
    when 'appointment_status' then case val
      when 'proposed' then 'Vorgeschlagen' when 'confirmed' then 'Bestätigt'
      when 'completed' then 'Abgeschlossen' when 'cancelled' then 'Abgesagt' else val end
    when 'offer_status' then case val
      when 'open' then 'Offen' when 'followed_up' then 'Nachgefasst'
      when 'accepted' then 'Angenommen' when 'declined' then 'Abgelehnt' else val end
    else val
  end;
$$;

create or replace function public.notify_workspace(
  p_workspace uuid,
  p_type text,
  p_title text,
  p_body text,
  p_link text,
  p_dedupe text default null,
  p_exclude uuid default null,
  p_only_user uuid default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted integer;
begin
  insert into public.notifications (workspace_id, user_id, type, title, body, link, dedupe_key)
  select p_workspace, m.user_id, p_type, left(p_title, 200), left(p_body, 1000), p_link, p_dedupe
  from public.workspace_members m
  where m.workspace_id = p_workspace
    and (p_exclude is null or m.user_id <> p_exclude)
    and (p_only_user is null or m.user_id = p_only_user)
  on conflict (user_id, dedupe_key) where dedupe_key is not null do nothing;
  get diagnostics inserted = row_count;
  return inserted;
end;
$$;

revoke all on function public.notify_workspace(uuid, text, text, text, text, text, uuid, uuid)
  from public, anon, authenticated;

create or replace function public.add_activity(
  p_workspace uuid, p_lead uuid, p_entity_type text, p_entity_id uuid,
  p_type text, p_message text, p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activities (workspace_id, lead_id, entity_type, entity_id, type, message, metadata, actor_id)
  values (p_workspace, p_lead, p_entity_type, p_entity_id, p_type, left(p_message, 5000),
          coalesce(p_metadata, '{}'::jsonb), (select auth.uid()));
end;
$$;

revoke all on function public.add_activity(uuid, uuid, text, uuid, text, text, jsonb)
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Leads: Aktivität, Nutzung, Benachrichtigungen
-- -----------------------------------------------------------------------------
create or replace function public.leads_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.add_activity(new.workspace_id, new.id, 'lead', new.id, 'lead_created',
    'Lead angelegt (Quelle: ' || case new.source
      when 'phone' then 'Telefon' when 'website' then 'Website'
      when 'manual' then 'manuell' else 'Integration' end || ')');

  if not new.is_demo then
    insert into public.usage_records (workspace_id, metric, source_id) values (new.workspace_id, 'lead', new.id);
  end if;

  if new.urgency in ('high', 'emergency') then
    perform public.notify_workspace(
      new.workspace_id, 'urgent_inquiry',
      case when new.urgency = 'emergency' then 'Notfall-Anfrage: ' else 'Dringende Anfrage: ' end || new.name,
      coalesce(left(new.problem_description, 300), 'Bitte zeitnah prüfen.'),
      '/leads/' || new.id, 'lead-urgent:' || new.id, (select auth.uid()));
  elsif new.source <> 'manual' then
    perform public.notify_workspace(
      new.workspace_id, 'new_inquiry', 'Neue Anfrage: ' || new.name,
      left(new.problem_description, 300), '/leads/' || new.id, 'lead-new:' || new.id, (select auth.uid()));
  end if;

  if new.assigned_to is not null and new.assigned_to is distinct from (select auth.uid()) then
    perform public.notify_workspace(new.workspace_id, 'assignment',
      'Ihnen wurde ein Lead zugewiesen: ' || new.name, null, '/leads/' || new.id,
      'lead-assign:' || new.id || ':' || new.assigned_to, null, new.assigned_to);
  end if;
  return new;
end;
$$;

create trigger leads_after_insert after insert on public.leads
  for each row execute function public.leads_after_insert();

create or replace function public.leads_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    perform public.add_activity(new.workspace_id, new.id, 'lead', new.id, 'lead_status_changed',
      'Status geändert: ' || public.label_de('lead_status', old.status) || ' → ' || public.label_de('lead_status', new.status),
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    perform public.add_activity(new.workspace_id, new.id, 'lead', new.id, 'lead_assigned',
      case when new.assigned_to is null then 'Zuständigkeit entfernt'
        else 'Zuständigkeit geändert: ' || coalesce(
          (select coalesce(p.full_name, p.email) from public.profiles p where p.id = new.assigned_to), 'Mitarbeiter') end,
      jsonb_build_object('assigned_to', new.assigned_to));
    if new.assigned_to is not null and new.assigned_to is distinct from (select auth.uid()) then
      perform public.notify_workspace(new.workspace_id, 'assignment',
        'Ihnen wurde ein Lead zugewiesen: ' || new.name, null, '/leads/' || new.id,
        'lead-assign:' || new.id || ':' || new.assigned_to || ':' || extract(epoch from now())::bigint,
        null, new.assigned_to);
    end if;
  end if;

  if new.urgency = 'emergency' and old.urgency <> 'emergency' then
    perform public.notify_workspace(new.workspace_id, 'urgent_inquiry', 'Notfall-Anfrage: ' || new.name,
      coalesce(left(new.problem_description, 300), 'Bitte sofort prüfen.'),
      '/leads/' || new.id, 'lead-emergency:' || new.id, (select auth.uid()));
  end if;
  return new;
end;
$$;

create trigger leads_after_update after update on public.leads
  for each row execute function public.leads_after_update();

-- -----------------------------------------------------------------------------
-- Anrufe
-- -----------------------------------------------------------------------------
create or replace function public.calls_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text := coalesce(nullif(new.caller_name, ''), new.caller_phone, 'Unbekannt');
begin
  if not new.is_demo then
    insert into public.usage_records (workspace_id, metric, source_id) values (new.workspace_id, 'call', new.id);
  end if;
  if new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'call', new.id, 'call_logged',
      case new.outcome when 'missed' then 'Verpasster Anruf' when 'voicemail' then 'Mailbox-Nachricht'
        else 'Anruf erfasst' end || ' (' || who || ')');
  end if;
  -- Demo-Anrufe durchlaufen dieselbe Kette wie echte Anbieter-Anrufe
  if new.source in ('provider', 'demo') and new.provider is not null then
    perform public.notify_workspace(new.workspace_id, 'new_inquiry',
      case new.outcome when 'missed' then 'Verpasster Anruf: ' else 'Neuer Anruf: ' end || who,
      left(new.summary, 300), '/anrufe/' || new.id, 'call-new:' || new.id);
  end if;
  return new;
end;
$$;

create trigger calls_after_insert after insert on public.calls
  for each row execute function public.calls_after_insert();

create or replace function public.calls_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lead_id is not null and new.lead_id is distinct from old.lead_id then
    perform public.add_activity(new.workspace_id, new.lead_id, 'call', new.id, 'call_logged',
      'Anruf mit Lead verknüpft (' || coalesce(nullif(new.caller_name, ''), new.caller_phone, 'Unbekannt') || ')');
  end if;
  if new.ai_extraction is not null and new.ai_extraction is distinct from old.ai_extraction and not new.is_demo then
    insert into public.usage_records (workspace_id, metric, source_id) values (new.workspace_id, 'ai_extraction', new.id);
  end if;
  return new;
end;
$$;

create trigger calls_after_update after update on public.calls
  for each row execute function public.calls_after_update();

-- -----------------------------------------------------------------------------
-- Termine
-- -----------------------------------------------------------------------------
create or replace function public.appointments_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.lead_id is not null then
      perform public.add_activity(new.workspace_id, new.lead_id, 'appointment', new.id, 'appointment_created',
        'Termin angelegt: ' || new.title || ' (' || public.label_de('appointment_status', new.status) || ')');
    end if;
  elsif new.status is distinct from old.status and new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'appointment', new.id, 'appointment_status_changed',
      'Termin „' || new.title || '“: ' || public.label_de('appointment_status', old.status)
        || ' → ' || public.label_de('appointment_status', new.status),
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  if new.assigned_to is not null
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to)
     and new.assigned_to is distinct from (select auth.uid()) then
    perform public.notify_workspace(new.workspace_id, 'assignment',
      'Ihnen wurde ein Termin zugewiesen: ' || new.title, null, '/termine?termin=' || new.id,
      'appt-assign:' || new.id || ':' || new.assigned_to, null, new.assigned_to);
  end if;
  return new;
end;
$$;

create trigger appointments_after_change after insert or update on public.appointments
  for each row execute function public.appointments_after_change();

-- -----------------------------------------------------------------------------
-- Rückrufe
-- -----------------------------------------------------------------------------
create or replace function public.callback_tasks_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' and old.status <> 'done' then
    new.completed_at = now();
  elsif new.status <> 'done' then
    new.completed_at = null;
  end if;
  if new.due_at is distinct from old.due_at then
    new.reminder_sent_at = null;
  end if;
  return new;
end;
$$;

create trigger callback_tasks_before_update before update on public.callback_tasks
  for each row execute function public.callback_tasks_before_update();

create or replace function public.callback_tasks_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'callback_task', new.id, 'callback_created',
      'Rückruf geplant: ' || new.title);
  elsif tg_op = 'UPDATE' and new.status = 'done' and old.status <> 'done' and new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'callback_task', new.id, 'callback_completed',
      'Rückruf erledigt: ' || new.title);
  end if;
  if new.assigned_to is not null
     and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to)
     and new.assigned_to is distinct from (select auth.uid()) then
    perform public.notify_workspace(new.workspace_id, 'assignment',
      'Ihnen wurde ein Rückruf zugewiesen: ' || new.title, null, '/rueckrufe',
      'cb-assign:' || new.id || ':' || new.assigned_to, null, new.assigned_to);
  end if;
  return new;
end;
$$;

create trigger callback_tasks_after_change after insert or update on public.callback_tasks
  for each row execute function public.callback_tasks_after_change();

-- -----------------------------------------------------------------------------
-- Angebote
-- -----------------------------------------------------------------------------
create or replace function public.offers_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'offer', new.id, 'offer_created',
      'Angebot erfasst: ' || new.title || ' (' || to_char(new.amount_cents / 100.0, 'FM999G999G990D00') || ' €)');
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.lead_id is not null then
    perform public.add_activity(new.workspace_id, new.lead_id, 'offer', new.id, 'offer_status_changed',
      'Angebot „' || new.title || '“: ' || public.label_de('offer_status', old.status)
        || ' → ' || public.label_de('offer_status', new.status),
      jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end;
$$;

create trigger offers_after_change after insert or update on public.offers
  for each row execute function public.offers_after_change();

-- -----------------------------------------------------------------------------
-- RPC: Workspace anlegen (Onboarding)
-- -----------------------------------------------------------------------------
create or replace function public.create_workspace(
  p_name text,
  p_contact_name text,
  p_email text,
  p_phone text,
  p_trade text,
  p_timezone text default 'Europe/Berlin'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ws uuid;
  owned integer;
begin
  if uid is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  select count(*) into owned from public.workspace_members where user_id = uid and role = 'owner';
  if owned >= 5 then
    raise exception 'Maximale Anzahl an Workspaces erreicht' using errcode = 'P0001';
  end if;
  if p_timezone is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Ungültige Zeitzone' using errcode = '22023';
  end if;

  insert into public.workspaces (name, contact_name, email, phone, trade, timezone, created_by, onboarding_completed_at)
  values (trim(p_name), nullif(trim(p_contact_name), ''), nullif(lower(trim(p_email)), ''),
          nullif(trim(p_phone), ''), coalesce(p_trade, 'shk'), p_timezone, uid, now())
  returning id into ws;

  insert into public.workspace_members (workspace_id, user_id, role) values (ws, uid, 'owner');

  insert into public.assistant_settings (workspace_id, business_name, greeting)
  values (ws, trim(p_name),
    'Guten Tag, Sie sind verbunden mit ' || trim(p_name) || '. Wie können wir Ihnen helfen?');

  insert into public.subscriptions (workspace_id, plan, status, trial_ends_at)
  values (ws, 'starter', 'trialing', now() + interval '14 days');

  insert into public.integrations (workspace_id, kind) values
    (ws, 'telephony'), (ws, 'n8n'), (ws, 'calendar');

  insert into public.notification_preferences (workspace_id, user_id) values (ws, uid);

  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id)
  values (ws, uid, 'workspace.created', 'workspace', ws);

  return ws;
end;
$$;

revoke all on function public.create_workspace(text, text, text, text, text, text) from public, anon;
grant execute on function public.create_workspace(text, text, text, text, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: Einladung annehmen
-- -----------------------------------------------------------------------------
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  user_email text;
  inv public.workspace_invitations;
begin
  if uid is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  select lower(email) into user_email from auth.users where id = uid;

  select * into inv from public.workspace_invitations
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and accepted_at is null and revoked_at is null and expires_at > now()
  for update;

  if inv.id is null then
    raise exception 'Einladung ungültig oder abgelaufen' using errcode = 'P0002';
  end if;
  if lower(inv.email) <> user_email then
    raise exception 'Diese Einladung gilt für eine andere E-Mail-Adresse' using errcode = '42501';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role)
  on conflict (workspace_id, user_id) do nothing;

  insert into public.notification_preferences (workspace_id, user_id)
  values (inv.workspace_id, uid) on conflict do nothing;

  update public.workspace_invitations set accepted_at = now() where id = inv.id;

  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, metadata)
  values (inv.workspace_id, uid, 'member.joined', 'workspace_member', uid, jsonb_build_object('role', inv.role));

  return inv.workspace_id;
end;
$$;

revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: Audit-Log schreiben (nur Mitglieder, Akteur = angemeldeter Nutzer)
-- -----------------------------------------------------------------------------
create or replace function public.log_audit(
  p_workspace uuid, p_action text, p_entity_type text default null,
  p_entity_id uuid default null, p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_workspace_member(p_workspace) then
    raise exception 'Kein Zugriff' using errcode = '42501';
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_workspace, (select auth.uid()), left(p_action, 100), left(p_entity_type, 50), p_entity_id,
          coalesce(p_metadata, '{}'::jsonb));
end;
$$;

revoke all on function public.log_audit(uuid, text, text, uuid, jsonb) from public, anon;
grant execute on function public.log_audit(uuid, text, text, uuid, jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- Erinnerungen (nur Service-Role / Cron)
-- -----------------------------------------------------------------------------
create or replace function public.run_due_reminders()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n_callbacks integer := 0;
  n_offers integer := 0;
  n_appointments integer := 0;
begin
  -- Fällige Rückrufe (inkl. 15 Minuten Vorlauf)
  for r in
    select c.* from public.callback_tasks c
    where c.status = 'open' and c.reminder_sent_at is null and c.due_at <= now() + interval '15 minutes'
    for update skip locked
  loop
    perform public.notify_workspace(r.workspace_id, 'callback_due', 'Rückruf fällig: ' || r.title,
      coalesce(r.contact_name || ' · ', '') || coalesce(r.phone, ''), '/rueckrufe',
      'callback-due:' || r.id || ':' || extract(epoch from r.due_at)::bigint, null, r.assigned_to);
    update public.callback_tasks set reminder_sent_at = now() where id = r.id;
    n_callbacks := n_callbacks + 1;
  end loop;

  -- Fällige Angebots-Nachfassaktionen (Datum in Workspace-Zeitzone)
  for r in
    select o.* from public.offers o
    join public.workspaces w on w.id = o.workspace_id
    where o.status in ('open', 'followed_up')
      and o.follow_up_date is not null
      and o.follow_up_date <= (now() at time zone w.timezone)::date
      and o.reminder_sent_for is distinct from o.follow_up_date
    for update of o skip locked
  loop
    perform public.notify_workspace(r.workspace_id, 'offer_follow_up_due',
      'Nachfassen fällig: ' || r.title, r.customer_name, '/angebote?angebot=' || r.id,
      'offer-due:' || r.id || ':' || r.follow_up_date);
    update public.offers set reminder_sent_for = r.follow_up_date where id = r.id;
    n_offers := n_offers + 1;
  end loop;

  -- Termin-Erinnerungen
  for r in
    select a.* from public.appointments a
    where a.status in ('proposed', 'confirmed') and a.reminder_at is not null
      and a.reminder_sent_at is null and a.reminder_at <= now()
    for update skip locked
  loop
    perform public.notify_workspace(r.workspace_id, 'appointment_reminder', 'Terminerinnerung: ' || r.title,
      null, '/termine?termin=' || r.id, 'appt-reminder:' || r.id, null, r.assigned_to);
    update public.appointments set reminder_sent_at = now() where id = r.id;
    n_appointments := n_appointments + 1;
  end loop;

  return jsonb_build_object('callbacks', n_callbacks, 'offers', n_offers, 'appointments', n_appointments);
end;
$$;

revoke all on function public.run_due_reminders() from public, anon, authenticated;
grant execute on function public.run_due_reminders() to service_role;

-- -----------------------------------------------------------------------------
-- Aufbewahrung / Löschkonzept (nur Service-Role / Cron)
-- -----------------------------------------------------------------------------
create or replace function public.purge_expired_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n_transcripts integer;
  n_calls integer;
  n_leads integer;
  n_notifications integer;
  n_webhooks integer;
begin
  -- 1) Transkripte nach transcript_retention_days entfernen
  update public.calls c set transcript = null
  from public.workspaces w
  where w.id = c.workspace_id and c.transcript is not null
    and c.started_at < now() - make_interval(days => w.transcript_retention_days);
  get diagnostics n_transcripts = row_count;

  -- 2) Anrufe nach data_retention_days löschen
  delete from public.calls c using public.workspaces w
  where w.id = c.workspace_id and c.started_at < now() - make_interval(days => w.data_retention_days);
  get diagnostics n_calls = row_count;

  -- 3) Abgeschlossene Leads (gewonnen/verloren) nach data_retention_days löschen
  delete from public.leads l using public.workspaces w
  where w.id = l.workspace_id and l.status in ('won', 'lost')
    and l.updated_at < now() - make_interval(days => w.data_retention_days);
  get diagnostics n_leads = row_count;

  -- 4) Gelesene Benachrichtigungen nach 90 Tagen
  delete from public.notifications where read_at is not null and created_at < now() - interval '90 days';
  get diagnostics n_notifications = row_count;

  -- 5) Webhook-Protokoll nach 90 Tagen
  delete from public.webhook_events where received_at < now() - interval '90 days';
  get diagnostics n_webhooks = row_count;

  return jsonb_build_object(
    'transcripts_cleared', n_transcripts, 'calls_deleted', n_calls, 'leads_deleted', n_leads,
    'notifications_deleted', n_notifications, 'webhook_events_deleted', n_webhooks);
end;
$$;

revoke all on function public.purge_expired_data() from public, anon, authenticated;
grant execute on function public.purge_expired_data() to service_role;

-- Interne Hilfsfunktionen nicht über die API aufrufbar machen
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_user_email_change() from public, anon, authenticated;
revoke all on function public.protect_last_owner() from public, anon, authenticated;
