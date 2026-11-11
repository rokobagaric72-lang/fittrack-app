-- =====================================================================
-- MOKKABAZ – Migration 3: Row Level Security & Rechte
-- =====================================================================

-- ---------- RLS überall aktivieren -----------------------------------
alter table public.profiles            enable row level security;
alter table public.rewards             enable row level security;
alter table public.settings            enable row level security;
alter table public.loyalty_cards       enable row level security;
alter table public.customer_rewards    enable row level security;
alter table public.promotions          enable row level security;
alter table public.scan_sessions       enable row level security;
alter table public.stamp_transactions  enable row level security;
alter table public.notifications       enable row level security;
alter table public.push_subscriptions  enable row level security;
alter table public.audit_log           enable row level security;

-- ---------- Tabellenrechte: Clients standardmäßig nur lesen ----------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.rewards, public.promotions, public.settings to anon, authenticated;
grant select on public.profiles, public.loyalty_cards, public.customer_rewards,
                public.stamp_transactions, public.notifications to authenticated;

-- Kunden dürfen nur diese Profilfelder selbst ändern (Spaltenrechte).
-- Rolle, Sperre, Empfehlungsstatus etc. sind dadurch unveränderbar.
grant update (full_name, birthday, marketing_consent) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- scan_sessions, push_subscriptions, audit_log: kein Client-Zugriff.

-- ---------- Policies ---------------------------------------------------
create policy "profiles: eigenes Profil lesen" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: eigenes Profil ändern" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "cards: eigene Karte lesen" on public.loyalty_cards
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "customer_rewards: eigene Prämien lesen" on public.customer_rewards
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "stamp_tx: eigene Historie lesen" on public.stamp_transactions
  for select to authenticated using (customer_id = (select auth.uid()));

create policy "notifications: eigene lesen" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: eigene als gelesen markieren" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "rewards: aktive öffentlich" on public.rewards
  for select to anon, authenticated using (active);

create policy "promotions: laufende öffentlich" on public.promotions
  for select to anon, authenticated using (active and ends_at > now());

create policy "settings: öffentlich lesbar" on public.settings
  for select to anon, authenticated using (true);

-- ---------- Funktionen: nur service_role -------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.staff_open_card(uuid, text, text, text, text),
  public.staff_award_stamps(uuid, uuid, integer, uuid, text),
  public.staff_redeem_reward(uuid, uuid, uuid, text),
  public.admin_adjust_stamps(uuid, uuid, integer, text, text),
  public.admin_set_blocked(uuid, uuid, boolean, text, text),
  public.admin_set_role(uuid, uuid, public.app_role, text),
  public.admin_grant_reward(uuid, uuid, uuid, text, text),
  public.admin_cancel_reward(uuid, uuid, text, text),
  public.grant_birthday_rewards(),
  public.dashboard_stats(integer),
  public._audit(uuid, text, text, text, jsonb, text)
to service_role;

-- Trigger-Funktionen laufen als Definer; touch/immutable brauchen keine Grants.

-- Zukünftige Funktionen nicht automatisch für Clients freigeben
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
