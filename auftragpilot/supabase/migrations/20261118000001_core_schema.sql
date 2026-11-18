-- =============================================================================
-- AuftragPilot AI – Kernschema
-- Alle Geschäftstabellen besitzen eine workspace_id. Zeitpunkte werden als
-- timestamptz (UTC) gespeichert; Anzeige erfolgt in der Workspace-Zeitzone.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Hilfsfunktion: updated_at pflegen
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles: 1:1 zu auth.users
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- workspaces: ein Betrieb = ein Mandant
-- -----------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  contact_name text check (char_length(contact_name) <= 120),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  trade text not null default 'shk'
    check (trade in ('shk', 'sanitaer', 'heizung', 'klima', 'sonstiges')),
  timezone text not null default 'Europe/Berlin' check (char_length(timezone) <= 64),
  street text check (char_length(street) <= 160),
  postal_code text check (char_length(postal_code) <= 10),
  city text check (char_length(city) <= 120),
  -- {"mon":[{"open":"07:00","close":"17:00"}], ...}
  opening_hours jsonb not null default '{}'::jsonb,
  -- Aufbewahrung (DSGVO): Transkripte und Gesamtdaten
  transcript_retention_days integer not null default 30
    check (transcript_retention_days between 1 and 365),
  data_retention_days integer not null default 730
    check (data_retention_days between 30 and 3650),
  onboarding_completed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- workspace_members: Rollen owner (Unternehmer) / member (Mitarbeiter)
-- -----------------------------------------------------------------------------
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);
create trigger workspace_members_updated_at before update on public.workspace_members
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- workspace_invitations: Token wird nur als SHA-256-Hash gespeichert
-- -----------------------------------------------------------------------------
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (char_length(email) <= 254),
  role text not null default 'member' check (role in ('owner', 'member')),
  token_hash text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index workspace_invitations_ws_idx on public.workspace_invitations (workspace_id);
create unique index workspace_invitations_open_unique
  on public.workspace_invitations (workspace_id, lower(email))
  where accepted_at is null and revoked_at is null;

-- -----------------------------------------------------------------------------
-- leads (CRM)
-- -----------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 254),
  street text check (char_length(street) <= 160),
  postal_code text check (char_length(postal_code) <= 10),
  city text check (char_length(city) <= 120),
  trade text not null default 'sonstiges'
    check (trade in ('sanitaer', 'heizung', 'klima', 'sonstiges')),
  problem_description text check (char_length(problem_description) <= 5000),
  urgency text not null default 'normal'
    check (urgency in ('low', 'normal', 'high', 'emergency')),
  source text not null default 'manual'
    check (source in ('phone', 'website', 'manual', 'integration')),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'appointment_scheduled', 'offer_created', 'won', 'lost')),
  assigned_to uuid,
  -- KI-Kennzeichnung: menschliche Prüfung erforderlich / unsichere Felder
  needs_review boolean not null default false,
  uncertain_fields text[] not null default '{}',
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  -- verantwortlicher Mitarbeiter muss Mitglied desselben Workspaces sein
  foreign key (workspace_id, assigned_to)
    references public.workspace_members (workspace_id, user_id)
    on delete set null (assigned_to)
);
create index leads_ws_created_idx on public.leads (workspace_id, created_at desc);
create index leads_ws_status_idx on public.leads (workspace_id, status);
create index leads_assigned_idx on public.leads (assigned_to);
create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- calls (Anrufe)
-- -----------------------------------------------------------------------------
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid,
  direction text not null default 'inbound' check (direction in ('inbound', 'outbound')),
  caller_name text check (char_length(caller_name) <= 160),
  caller_phone text check (char_length(caller_phone) <= 40),
  started_at timestamptz not null default now(),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 86400),
  status text not null default 'new'
    check (status in ('new', 'processed', 'callback_required', 'closed')),
  outcome text not null default 'answered'
    check (outcome in ('answered', 'missed', 'voicemail')),
  summary text check (char_length(summary) <= 10000),
  -- Transkript nur bei dokumentierter, rechtmäßiger Erfassung
  transcript text check (char_length(transcript) <= 100000),
  transcript_consent boolean not null default false,
  source text not null default 'manual' check (source in ('manual', 'provider', 'demo')),
  provider text check (char_length(provider) <= 40),
  external_call_id text check (char_length(external_call_id) <= 200),
  ai_extraction jsonb,
  needs_review boolean not null default false,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  constraint calls_transcript_requires_consent
    check (transcript is null or transcript_consent),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete set null (lead_id)
);
create index calls_ws_started_idx on public.calls (workspace_id, started_at desc);
create index calls_ws_status_idx on public.calls (workspace_id, status);
create index calls_lead_idx on public.calls (lead_id);
create unique index calls_external_unique
  on public.calls (workspace_id, provider, external_call_id)
  where external_call_id is not null;
create trigger calls_updated_at before update on public.calls
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- appointments (Termine)
-- "confirmed" (gebucht) nur mit dokumentierter Kundenbestätigung
-- -----------------------------------------------------------------------------
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 5000),
  location text check (char_length(location) <= 300),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'proposed'
    check (status in ('proposed', 'confirmed', 'completed', 'cancelled')),
  customer_confirmed_at timestamptz,
  assigned_to uuid,
  reminder_at timestamptz,
  reminder_sent_at timestamptz,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  constraint appointments_time_order check (ends_at > starts_at),
  constraint appointments_confirmation_required
    check (status not in ('confirmed', 'completed') or customer_confirmed_at is not null),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete set null (lead_id),
  foreign key (workspace_id, assigned_to)
    references public.workspace_members (workspace_id, user_id) on delete set null (assigned_to)
);
create index appointments_ws_starts_idx on public.appointments (workspace_id, starts_at);
create index appointments_lead_idx on public.appointments (lead_id);
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- callback_tasks (Rückrufe)
-- -----------------------------------------------------------------------------
create table public.callback_tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid,
  call_id uuid,
  title text not null check (char_length(title) between 1 and 160),
  contact_name text check (char_length(contact_name) <= 160),
  phone text check (char_length(phone) <= 40),
  notes text check (char_length(notes) <= 5000),
  due_at timestamptz not null,
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'emergency')),
  status text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  assigned_to uuid,
  reminder_sent_at timestamptz,
  completed_at timestamptz,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete set null (lead_id),
  foreign key (workspace_id, call_id)
    references public.calls (workspace_id, id) on delete set null (call_id),
  foreign key (workspace_id, assigned_to)
    references public.workspace_members (workspace_id, user_id) on delete set null (assigned_to)
);
create index callback_tasks_ws_due_idx on public.callback_tasks (workspace_id, status, due_at);
create index callback_tasks_lead_idx on public.callback_tasks (lead_id);
create trigger callback_tasks_updated_at before update on public.callback_tasks
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- offers (Angebots-Nachverfolgung)
-- -----------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid,
  customer_name text not null check (char_length(customer_name) between 1 and 160),
  title text not null check (char_length(title) between 1 and 200),
  amount_cents bigint not null check (amount_cents between 0 and 100000000000),
  currency text not null default 'EUR' check (currency = 'EUR'),
  offer_date date not null default current_date,
  follow_up_date date,
  status text not null default 'open'
    check (status in ('open', 'followed_up', 'accepted', 'declined')),
  follow_up_draft text check (char_length(follow_up_draft) <= 5000),
  last_followed_up_at timestamptz,
  reminder_sent_for date,
  notes text check (char_length(notes) <= 5000),
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete set null (lead_id)
);
create index offers_ws_status_idx on public.offers (workspace_id, status, follow_up_date);
create index offers_lead_idx on public.offers (lead_id);
create trigger offers_updated_at before update on public.offers
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- activities (Aktivitätshistorie, unveränderlich)
-- -----------------------------------------------------------------------------
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  lead_id uuid,
  entity_type text not null
    check (entity_type in ('lead', 'call', 'appointment', 'callback_task', 'offer', 'workspace')),
  entity_id uuid,
  type text not null check (type in (
    'note', 'lead_created', 'lead_status_changed', 'lead_assigned', 'call_logged',
    'appointment_created', 'appointment_status_changed', 'callback_created',
    'callback_completed', 'offer_created', 'offer_status_changed', 'ai_extraction'
  )),
  message text not null check (char_length(message) between 1 and 5000),
  metadata jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id) on delete cascade
);
create index activities_ws_created_idx on public.activities (workspace_id, created_at desc);
create index activities_lead_idx on public.activities (lead_id, created_at desc);

-- -----------------------------------------------------------------------------
-- notifications (In-App, pro Nutzer)
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in (
    'new_inquiry', 'urgent_inquiry', 'callback_due', 'offer_follow_up_due',
    'appointment_reminder', 'integration_error', 'assignment', 'system'
  )),
  title text not null check (char_length(title) <= 200),
  body text check (char_length(body) <= 1000),
  link text check (char_length(link) <= 300 and link like '/%'),
  dedupe_key text check (char_length(dedupe_key) <= 200),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, workspace_id, created_at desc);
-- NULL-Werte gelten als verschieden → nur gesetzte dedupe_keys sind eindeutig
create unique index notifications_dedupe_unique
  on public.notifications (user_id, dedupe_key);

-- -----------------------------------------------------------------------------
-- notification_preferences (E-Mail nur nach ausdrücklicher Zustimmung)
-- -----------------------------------------------------------------------------
create table public.notification_preferences (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  email_new_inquiry boolean not null default false,
  email_urgent boolean not null default false,
  email_callbacks_due boolean not null default false,
  email_consent_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id),
  constraint notification_prefs_consent check (
    email_consent_at is not null
    or not (email_new_inquiry or email_urgent or email_callbacks_due)
  )
);
create trigger notification_preferences_updated_at before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- subscriptions (nur über Stripe-Webhook / Service-Role beschreibbar)
-- -----------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  plan text not null default 'starter' check (plan in ('starter', 'professional', 'business')),
  status text not null default 'trialing' check (status in (
    'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused'
  )),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  trial_ends_at timestamptz,
  livemode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- integrations (nicht geheime Konfiguration + Status)
-- -----------------------------------------------------------------------------
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  kind text not null check (kind in ('telephony', 'n8n', 'calendar')),
  provider text not null default 'none' check (char_length(provider) <= 40),
  status text not null default 'not_connected'
    check (status in ('not_connected', 'demo', 'configured', 'connected', 'error')),
  config jsonb not null default '{}'::jsonb,
  secret_hint text check (char_length(secret_hint) <= 12),
  last_event_at timestamptz,
  last_tested_at timestamptz,
  last_error_at timestamptz,
  last_error_message text check (char_length(last_error_message) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, kind)
);
create trigger integrations_updated_at before update on public.integrations
  for each row execute function public.set_updated_at();

-- Geheimnisse: AES-256-GCM-verschlüsselt (App-Schlüssel), ohne RLS-Policies
create table public.integration_secrets (
  integration_id uuid primary key references public.integrations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  webhook_secret_encrypted text,
  api_key_encrypted text,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- webhook_events: Idempotenz + Fehlerprotokoll (kein Roh-Payload, nur Hash)
-- -----------------------------------------------------------------------------
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete cascade,
  integration_id uuid references public.integrations (id) on delete set null,
  source text not null check (source in ('telephony', 'stripe', 'n8n')),
  provider text not null check (char_length(provider) <= 40),
  event_id text not null check (char_length(event_id) <= 200),
  event_type text check (char_length(event_type) <= 100),
  status text not null default 'received'
    check (status in ('received', 'processed', 'failed', 'rejected')),
  error_message text check (char_length(error_message) <= 500),
  payload_sha256 text,
  attempts integer not null default 1,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source, provider, event_id)
);
create index webhook_events_ws_idx on public.webhook_events (workspace_id, received_at desc);
create index webhook_events_status_idx on public.webhook_events (status, received_at desc);

-- -----------------------------------------------------------------------------
-- assistant_settings (KI-Telefonassistent)
-- -----------------------------------------------------------------------------
create table public.assistant_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  business_name text check (char_length(business_name) <= 120),
  greeting text check (char_length(greeting) <= 1000),
  ai_disclosure text not null default
    'Hinweis: Sie sprechen mit einem KI-gestützten Telefonassistenten. Ihre Angaben werden zur Bearbeitung Ihrer Anfrage an unseren Betrieb weitergegeben.'
    check (char_length(ai_disclosure) between 20 and 1000),
  language text not null default 'de-DE' check (language in ('de-DE', 'en-US', 'tr-TR')),
  behavior text check (char_length(behavior) <= 3000),
  emergency_rules text check (char_length(emergency_rules) <= 3000),
  emergency_keywords text[] not null default
    array['Rohrbruch', 'Wasserschaden', 'Gasgeruch', 'Heizungsausfall', 'kein Warmwasser', 'Überschwemmung'],
  faqs jsonb not null default '[]'::jsonb check (jsonb_typeof(faqs) = 'array'),
  escalation_phone text check (char_length(escalation_phone) <= 40),
  notify_on_emergency boolean not null default true,
  record_transcripts boolean not null default false,
  mode text not null default 'off' check (mode in ('off', 'demo', 'live')),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger assistant_settings_updated_at before update on public.assistant_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- usage_records (Nutzungsmessung, per Trigger befüllt)
-- -----------------------------------------------------------------------------
create table public.usage_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  metric text not null check (metric in ('call', 'lead', 'ai_extraction', 'webhook_event')),
  quantity integer not null default 1 check (quantity > 0),
  source_id uuid,
  occurred_at timestamptz not null default now()
);
create index usage_records_ws_idx on public.usage_records (workspace_id, metric, occurred_at desc);

-- -----------------------------------------------------------------------------
-- audit_logs (wichtige Aktionen; keine Inhaltsdaten in metadata)
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) <= 100),
  entity_type text check (char_length(entity_type) <= 50),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_ws_idx on public.audit_logs (workspace_id, created_at desc);
