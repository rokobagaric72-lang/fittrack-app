-- =====================================================================
-- MOKKABAZ – Migration 4: Apple Wallet
-- Wallet-Pässe haben einen statischen Barcode (kein Rotieren möglich).
-- Schutz: eigener signierter Wallet-Token mit Versionsnummer (bei Verlust
-- per Admin widerrufbar), jede Nutzung erzeugt eine neue Scan-Sitzung,
-- Sperrzeit und Audit-Log greifen wie gewohnt.
-- =====================================================================

alter table public.loyalty_cards
  add column wallet_version    integer not null default 1 check (wallet_version >= 1),
  add column wallet_auth_token text unique check (wallet_auth_token is null or char_length(wallet_auth_token) >= 32);

-- Geräte, auf denen der Pass installiert ist (Apple Web-Service-Protokoll)
create table public.wallet_registrations (
  device_library_id  text not null check (char_length(device_library_id) <= 128),
  pass_type_id       text not null check (char_length(pass_type_id) <= 128),
  card_id            uuid not null references public.loyalty_cards (id) on delete cascade,
  push_token         text not null check (char_length(push_token) <= 256),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  primary key (device_library_id, pass_type_id, card_id)
);
create index wallet_registrations_card_idx on public.wallet_registrations (card_id);
alter table public.wallet_registrations enable row level security;
revoke all on public.wallet_registrations from anon, authenticated;

-- Scan-Methode "wallet" zulassen
alter table public.scan_sessions drop constraint scan_sessions_method_check;
alter table public.scan_sessions add constraint scan_sessions_method_check check (method in ('qr', 'code', 'wallet'));

-- staff_open_card: Methode 'wallet' sucht wie 'qr' über die public_id
create or replace function public.staff_open_card(
  p_staff_id     uuid,
  p_method       text,
  p_lookup       text,
  p_nonce        text,
  p_ip           text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role     public.app_role := public._actor_role(p_staff_id);
  v_card     public.loyalty_cards%rowtype;
  v_profile  public.profiles%rowtype;
  v_session  public.scan_sessions%rowtype;
  v_settings public.settings%rowtype;
  v_cooldown integer := 0;
  v_rewards  jsonb;
begin
  if v_role is null or v_role not in ('staff', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_method not in ('qr', 'code', 'wallet') or p_nonce is null or length(p_nonce) < 16 then
    return jsonb_build_object('ok', false, 'error', 'invalid_request');
  end if;

  if p_method in ('qr', 'wallet') then
    select * into v_card from public.loyalty_cards where public_id = p_lookup;
  else
    select * into v_card from public.loyalty_cards where short_code = upper(trim(p_lookup));
  end if;
  if not found then
    perform public._audit(p_staff_id, 'scan.unknown_card', 'card', null,
      jsonb_build_object('method', p_method), p_ip);
    return jsonb_build_object('ok', false, 'error', 'card_not_found');
  end if;

  select * into v_session from public.scan_sessions where token_nonce = p_nonce;
  if found then
    if v_session.staff_id is distinct from p_staff_id or v_session.card_id <> v_card.id
       or v_session.expires_at < now() then
      perform public._audit(p_staff_id, 'scan.replay_rejected', 'card', v_card.id::text,
        jsonb_build_object('session', v_session.id), p_ip);
      return jsonb_build_object('ok', false, 'error', 'token_used');
    end if;
  else
    insert into public.scan_sessions (card_id, staff_id, token_nonce, method, expires_at)
    values (v_card.id, p_staff_id, p_nonce, p_method, now() + interval '5 minutes')
    on conflict (token_nonce) do nothing
    returning * into v_session;
    if v_session.id is null then
      return jsonb_build_object('ok', false, 'error', 'token_used');
    end if;
    perform public._audit(p_staff_id, 'scan.opened', 'card', v_card.id::text,
      jsonb_build_object('method', p_method, 'session', v_session.id), p_ip);
  end if;

  select * into v_profile from public.profiles where id = v_card.customer_id;
  select * into v_settings from public.settings where id;

  if v_card.last_stamp_at is not null then
    v_cooldown := greatest(0, ceil(extract(epoch from
      (v_card.last_stamp_at + make_interval(secs => v_settings.scan_cooldown_seconds)) - now()))::integer);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', cr.id, 'title', cr.title, 'description', cr.description,
           'source', cr.source, 'earned_at', cr.earned_at, 'expires_at', cr.expires_at)
           order by cr.earned_at), '[]'::jsonb)
    into v_rewards
    from public.customer_rewards cr
   where cr.customer_id = v_card.customer_id and cr.status = 'available'
     and (cr.expires_at is null or cr.expires_at > now());

  return jsonb_build_object(
    'ok', true,
    'session', jsonb_build_object('id', v_session.id, 'expires_at', v_session.expires_at,
                                  'stamped', v_session.stamped_at is not null,
                                  'stamp_count', v_session.stamp_count),
    'customer', jsonb_build_object(
      'name', coalesce(nullif(v_profile.full_name, ''), 'Gast'),
      'member_since', v_profile.created_at,
      'blocked', v_profile.is_blocked),
    'card', jsonb_build_object(
      'short_code', v_card.short_code,
      'stamps', v_card.stamps,
      'required', public._card_required(),
      'lifetime_stamps', v_card.lifetime_stamps,
      'last_stamp_at', v_card.last_stamp_at,
      'cooldown_seconds', v_cooldown),
    'max_stamps_per_scan', v_settings.max_stamps_per_scan,
    'rewards', v_rewards);
end $$;

revoke execute on function public.staff_open_card(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.staff_open_card(uuid, text, text, text, text) to service_role;

-- Admin: Wallet-Pass widerrufen (z. B. Handy verloren) → alter Barcode ungültig
create function public.admin_revoke_wallet(p_admin_id uuid, p_customer_id uuid, p_ip text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_card public.loyalty_cards%rowtype;
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  update public.loyalty_cards set wallet_version = wallet_version + 1
   where customer_id = p_customer_id returning * into v_card;
  if v_card.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  perform public._audit(p_admin_id, 'wallet.revoked', 'profile', p_customer_id::text,
    jsonb_build_object('version', v_card.wallet_version), p_ip);
  return jsonb_build_object('ok', true, 'version', v_card.wallet_version);
end $$;

revoke execute on function public.admin_revoke_wallet(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_revoke_wallet(uuid, uuid, text) to service_role;
