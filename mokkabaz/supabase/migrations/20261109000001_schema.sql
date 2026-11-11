-- =====================================================================
-- MOKKABAZ – Digitale Stempelkarte
-- Migration 1: Schema, Tabellen, Indizes
-- =====================================================================
-- Grundsatz: Clients (anon/authenticated) dürfen nur LESEN, und zwar nur
-- eigene Daten (RLS). Jede schreibende Geschäftslogik (Stempel, Prämien,
-- Sperren, Rollen) läuft ausschließlich serverseitig über SECURITY DEFINER
-- Funktionen, die nur die service_role ausführen darf.
-- =====================================================================

-- ---------- Enums ----------------------------------------------------
create type public.app_role as enum ('customer', 'staff', 'admin');

create type public.reward_status as enum ('available', 'redeemed', 'expired', 'cancelled');

create type public.reward_source as enum ('stamps', 'birthday', 'referral', 'welcome', 'manual', 'promotion');

create type public.stamp_kind as enum (
  'scan',             -- Stempel durch Mitarbeiter-Scan
  'manual_add',       -- Admin: manuell hinzugefügt
  'manual_remove',    -- Admin: manuell entfernt
  'promotion_bonus',  -- Bonusstempel durch Aktion
  'referral_bonus',   -- Empfehlungsprogramm
  'welcome_bonus',    -- Willkommensstempel bei Registrierung
  'reward_unlocked'   -- Stempel in Prämie umgewandelt (negativ)
);

-- ---------- Profile --------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text not null,
  full_name            text not null default '' check (char_length(full_name) <= 120),
  role                 public.app_role not null default 'customer',
  birthday             date check (birthday is null or birthday between date '1900-01-01' and current_date),
  referral_code        text not null unique,
  referred_by          uuid references public.profiles (id) on delete set null,
  referral_rewarded    boolean not null default false,
  marketing_consent    boolean not null default false,
  push_consent         boolean not null default false,
  privacy_accepted_at  timestamptz,
  is_blocked           boolean not null default false,
  blocked_reason       text,
  blocked_at           timestamptz,
  last_visit_at        timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint profiles_no_self_referral check (referred_by is null or referred_by <> id)
);
create index profiles_role_idx on public.profiles (role);
create index profiles_email_idx on public.profiles (lower(email));
create index profiles_name_idx on public.profiles (lower(full_name));

-- ---------- Belohnungen (Katalog) -----------------------------------
create table public.rewards (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(title) between 2 and 80),
  description      text not null default '' check (char_length(description) <= 300),
  stamps_required  integer not null default 10 check (stamps_required between 1 and 50),
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------- Einstellungen (Singleton) -------------------------------
create table public.settings (
  id                     boolean primary key default true check (id),
  primary_reward_id      uuid references public.rewards (id) on delete set null,
  scan_cooldown_seconds  integer not null default 300 check (scan_cooldown_seconds between 0 and 86400),
  max_stamps_per_scan    integer not null default 5 check (max_stamps_per_scan between 1 and 20),
  reward_validity_days   integer check (reward_validity_days is null or reward_validity_days between 1 and 3650),
  welcome_bonus_stamps   integer not null default 1 check (welcome_bonus_stamps between 0 and 10),
  referral_enabled       boolean not null default true,
  referral_bonus_stamps  integer not null default 2 check (referral_bonus_stamps between 0 and 10),
  birthday_enabled       boolean not null default true,
  birthday_reward_id     uuid references public.rewards (id) on delete set null,
  updated_at             timestamptz not null default now(),
  updated_by             uuid references public.profiles (id) on delete set null
);
insert into public.settings (id) values (true);

-- ---------- Stempelkarte ---------------------------------------------
create table public.loyalty_cards (
  id                uuid primary key default gen_random_uuid(),
  customer_id       uuid not null unique references public.profiles (id) on delete cascade,
  -- Zufällige, nicht erratbare ID – nur diese steht (signiert) im QR-Code.
  public_id         text not null unique check (public_id ~ '^[0-9a-f]{32}$'),
  -- Kurzcode für manuelle Eingabe, falls die Kamera streikt (z. B. "7F3A-92QD").
  short_code        text not null unique check (short_code ~ '^[0-9A-F]{4}-[0-9A-F]{4}$'),
  stamps            integer not null default 0 check (stamps >= 0),
  lifetime_stamps   integer not null default 0 check (lifetime_stamps >= 0),
  rewards_earned    integer not null default 0,
  rewards_redeemed  integer not null default 0,
  last_stamp_at     timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------- Prämien eines Kunden (Gutscheine) ------------------------
create table public.customer_rewards (
  id               uuid primary key default gen_random_uuid(),
  customer_id      uuid not null references public.profiles (id) on delete cascade,
  reward_id        uuid references public.rewards (id) on delete set null,
  title            text not null,
  description      text not null default '',
  source           public.reward_source not null,
  status           public.reward_status not null default 'available',
  earned_at        timestamptz not null default now(),
  expires_at       timestamptz,
  redeemed_at      timestamptz,
  redeemed_by      uuid references public.profiles (id) on delete set null,
  note             text,
  birthday_year    integer,
  constraint customer_rewards_redeemed_consistency
    check ((status = 'redeemed') = (redeemed_at is not null))
);
create index customer_rewards_customer_idx on public.customer_rewards (customer_id, status);
-- Geburtstagsprämie höchstens einmal pro Jahr
create unique index customer_rewards_birthday_once
  on public.customer_rewards (customer_id, birthday_year) where source = 'birthday';

-- ---------- Aktionen / Bonusstempel ----------------------------------
create table public.promotions (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 2 and 80),
  description  text not null default '' check (char_length(description) <= 300),
  bonus_stamps integer not null default 1 check (bonus_stamps between 1 and 10),
  starts_at    timestamptz not null default now(),
  ends_at      timestamptz not null,
  -- Wochentage 0=So … 6=Sa (Europe/Berlin); null = jeden Tag
  weekdays     smallint[] check (weekdays is null or weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint promotions_period check (ends_at > starts_at)
);

-- ---------- Scan-Sitzungen (Replay-Schutz) ---------------------------
-- Jeder signierte QR-Token enthält eine Nonce. Sie kann genau einmal eine
-- Scan-Sitzung erzeugen; jede Sitzung kann genau einmal Stempel vergeben.
create table public.scan_sessions (
  id           uuid primary key default gen_random_uuid(),
  card_id      uuid not null references public.loyalty_cards (id) on delete cascade,
  staff_id     uuid references public.profiles (id) on delete set null,
  token_nonce  text not null unique,
  method       text not null check (method in ('qr', 'code')),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  stamped_at   timestamptz,
  stamp_count  integer
);
create index scan_sessions_card_idx on public.scan_sessions (card_id, created_at desc);

-- ---------- Stempeltransaktionen (Ledger) ----------------------------
create table public.stamp_transactions (
  id                  uuid primary key default gen_random_uuid(),
  card_id             uuid not null references public.loyalty_cards (id) on delete cascade,
  customer_id         uuid not null references public.profiles (id) on delete cascade,
  delta               integer not null check (delta <> 0),
  kind                public.stamp_kind not null,
  balance_after       integer not null check (balance_after >= 0),
  actor_id            uuid references public.profiles (id) on delete set null,
  scan_session_id     uuid references public.scan_sessions (id) on delete set null,
  idempotency_key     uuid unique,
  promotion_id        uuid references public.promotions (id) on delete set null,
  customer_reward_id  uuid references public.customer_rewards (id) on delete set null,
  note                text,
  created_at          timestamptz not null default now()
);
create index stamp_tx_customer_idx on public.stamp_transactions (customer_id, created_at desc);
create index stamp_tx_created_idx on public.stamp_transactions (created_at desc);
create index stamp_tx_kind_idx on public.stamp_transactions (kind, created_at);

-- ---------- In-App-Benachrichtigungen --------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null default 'info',
  title       text not null,
  body        text not null default '',
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------- Web-Push-Abos (nur mit Einwilligung) ---------------------
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- ---------- Audit-Log (append-only) ----------------------------------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  actor_role   public.app_role,
  action       text not null,
  target_type  text,
  target_id    text,
  details      jsonb not null default '{}'::jsonb,
  ip           text,
  created_at   timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_target_idx on public.audit_log (target_type, target_id);
create index audit_log_actor_idx on public.audit_log (actor_id);

create function public.audit_log_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Erlaubt: Entkopplung gelöschter Benutzer (DSGVO, on delete set null)
  if tg_op = 'UPDATE'
     and new.actor_id is null and old.actor_id is not null
     and (new.action, new.target_type, new.target_id, new.details, new.created_at)
         is not distinct from (old.action, old.target_type, old.target_id, old.details, old.created_at) then
    return new;
  end if;
  raise exception 'audit_log is append-only';
end $$;

create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

-- ---------- updated_at-Trigger ---------------------------------------
create function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger rewards_touch before update on public.rewards
  for each row execute function public.touch_updated_at();
create trigger promotions_touch before update on public.promotions
  for each row execute function public.touch_updated_at();
create trigger cards_touch before update on public.loyalty_cards
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();
