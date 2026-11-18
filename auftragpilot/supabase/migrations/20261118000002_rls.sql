-- =============================================================================
-- AuftragPilot AI – Row Level Security
-- Grundsatz: Ein Nutzer sieht ausschließlich Daten von Workspaces, in denen er
-- Mitglied ist. Rollenabhängige Rechte (owner/member) werden hier erzwungen.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Hilfsfunktionen (security definer, um Rekursion in Policies zu vermeiden)
-- -----------------------------------------------------------------------------
create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_workspace_owner(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

create or replace function public.shares_workspace_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members a
    join public.workspace_members b on a.workspace_id = b.workspace_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;

revoke all on function public.is_workspace_member(uuid) from public, anon;
revoke all on function public.is_workspace_owner(uuid) from public, anon;
revoke all on function public.shares_workspace_with(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated, service_role;
grant execute on function public.is_workspace_owner(uuid) to authenticated, service_role;
grant execute on function public.shares_workspace_with(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- RLS aktivieren (alle Tabellen)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;
alter table public.leads enable row level security;
alter table public.calls enable row level security;
alter table public.appointments enable row level security;
alter table public.callback_tasks enable row level security;
alter table public.offers enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.subscriptions enable row level security;
alter table public.integrations enable row level security;
alter table public.integration_secrets enable row level security;
alter table public.webhook_events enable row level security;
alter table public.assistant_settings enable row level security;
alter table public.usage_records enable row level security;
alter table public.audit_logs enable row level security;

-- Anonyme Nutzer haben keinerlei Tabellenzugriff
revoke all on all tables in schema public from anon;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_workspace_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Nur unkritische Spalten änderbar (is_platform_admin/email nicht!)
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- workspaces (Anlage nur über RPC create_workspace)
-- -----------------------------------------------------------------------------
create policy workspaces_select on public.workspaces for select to authenticated
  using (public.is_workspace_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (public.is_workspace_owner(id)) with check (public.is_workspace_owner(id));
create policy workspaces_delete on public.workspaces for delete to authenticated
  using (public.is_workspace_owner(id));
revoke insert, update on public.workspaces from authenticated;
grant update (
  name, contact_name, email, phone, trade, timezone, street, postal_code, city,
  opening_hours, transcript_retention_days, data_retention_days, onboarding_completed_at
) on public.workspaces to authenticated;

-- -----------------------------------------------------------------------------
-- workspace_members (Verwaltung nur durch Owner)
-- -----------------------------------------------------------------------------
create policy members_select on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy members_update on public.workspace_members for update to authenticated
  using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));
create policy members_delete on public.workspace_members for delete to authenticated
  using (public.is_workspace_owner(workspace_id) or user_id = (select auth.uid()));
-- Anlage nur via RPC (create_workspace / accept_invitation)
revoke insert on public.workspace_members from authenticated;
revoke update on public.workspace_members from authenticated;
grant update (role) on public.workspace_members to authenticated;

-- -----------------------------------------------------------------------------
-- workspace_invitations (nur Owner)
-- -----------------------------------------------------------------------------
create policy invitations_owner_all on public.workspace_invitations for all to authenticated
  using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

-- -----------------------------------------------------------------------------
-- Geschäftstabellen: Mitglieder lesen/schreiben; Löschen teils nur Owner
-- -----------------------------------------------------------------------------
-- leads
create policy leads_select on public.leads for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy leads_insert on public.leads for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy leads_update on public.leads for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy leads_delete on public.leads for delete to authenticated
  using (public.is_workspace_owner(workspace_id));

-- calls
create policy calls_select on public.calls for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy calls_insert on public.calls for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and source in ('manual', 'demo'));
create policy calls_update on public.calls for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy calls_delete on public.calls for delete to authenticated
  using (public.is_workspace_owner(workspace_id));

-- appointments
create policy appointments_select on public.appointments for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy appointments_insert on public.appointments for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy appointments_update on public.appointments for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy appointments_delete on public.appointments for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- callback_tasks
create policy callbacks_select on public.callback_tasks for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy callbacks_insert on public.callback_tasks for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy callbacks_update on public.callback_tasks for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy callbacks_delete on public.callback_tasks for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- offers
create policy offers_select on public.offers for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy offers_insert on public.offers for insert to authenticated
  with check (public.is_workspace_member(workspace_id));
create policy offers_update on public.offers for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy offers_delete on public.offers for delete to authenticated
  using (public.is_workspace_owner(workspace_id));

-- activities: lesen für Mitglieder; Nutzer dürfen nur eigene Notizen anlegen
create policy activities_select on public.activities for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy activities_insert_note on public.activities for insert to authenticated
  with check (
    public.is_workspace_member(workspace_id)
    and type = 'note'
    and actor_id = (select auth.uid())
  );
revoke update, delete on public.activities from authenticated;

-- notifications: nur eigene; nur read_at änderbar
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- notification_preferences: nur eigene Zeile
create policy notif_prefs_select on public.notification_preferences for select to authenticated
  using (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id));
create policy notif_prefs_insert on public.notification_preferences for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id));
create policy notif_prefs_update on public.notification_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id));

-- subscriptions: nur lesen (Schreiben ausschließlich Stripe-Webhook/Service-Role)
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.is_workspace_member(workspace_id));
revoke insert, update, delete on public.subscriptions from authenticated;

-- integrations: Mitglieder lesen Status, Owner verwalten
create policy integrations_select on public.integrations for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy integrations_owner_write on public.integrations for update to authenticated
  using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));
revoke insert, delete on public.integrations from authenticated;

-- integration_secrets: KEINE Policies → für anon/authenticated unsichtbar
revoke all on public.integration_secrets from authenticated;

-- webhook_events: Owner dürfen Protokoll lesen
create policy webhook_events_select on public.webhook_events for select to authenticated
  using (workspace_id is not null and public.is_workspace_owner(workspace_id));
revoke insert, update, delete on public.webhook_events from authenticated;

-- assistant_settings
create policy assistant_select on public.assistant_settings for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy assistant_update on public.assistant_settings for update to authenticated
  using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));
revoke insert, delete on public.assistant_settings from authenticated;

-- usage_records: nur lesen
create policy usage_select on public.usage_records for select to authenticated
  using (public.is_workspace_member(workspace_id));
revoke insert, update, delete on public.usage_records from authenticated;

-- audit_logs: Owner lesen; Schreiben nur über log_audit()
create policy audit_select on public.audit_logs for select to authenticated
  using (workspace_id is not null and public.is_workspace_owner(workspace_id));
revoke insert, update, delete on public.audit_logs from authenticated;
