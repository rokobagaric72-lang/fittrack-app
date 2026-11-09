-- =====================================================================
-- MOKKABAZ – Migration 2: Geschäftslogik (atomar, serverseitig)
-- Alle Funktionen sind SECURITY DEFINER mit leerem search_path und
-- werden in Migration 3 ausschließlich für service_role freigegeben.
-- Rückgabe: jsonb mit {ok: true, ...} oder {ok: false, error: '<code>'}.
-- =====================================================================

-- ---------- Hilfsfunktionen ------------------------------------------
create function public._random_hex(p_len integer)
returns text language sql volatile set search_path = '' as $$
  select substr(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 1, p_len);
$$;

create function public._audit(
  p_actor uuid, p_action text, p_target_type text, p_target_id text,
  p_details jsonb default '{}'::jsonb, p_ip text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (actor_id, actor_role, action, target_type, target_id, details, ip)
  values (
    p_actor,
    (select role from public.profiles where id = p_actor),
    p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb), p_ip
  );
end $$;

create function public._actor_role(p_actor uuid)
returns public.app_role language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = p_actor and not is_blocked;
$$;

create function public._notify(p_user uuid, p_kind text, p_title text, p_body text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body) values (p_user, p_kind, p_title, p_body);
$$;

create function public._card_required()
returns integer language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select r.stamps_required from public.settings s
       join public.rewards r on r.id = s.primary_reward_id and r.active
      where s.id),
    10);
$$;

-- ---------- Kern: Stempel buchen + Prämien freischalten -------------
-- Sperrt die Karte (FOR UPDATE), bucht den Ledger-Eintrag und wandelt
-- volle Karten automatisch in Prämien um. Wird nur intern aufgerufen.
create function public._apply_stamps(
  p_card_id     uuid,
  p_delta       integer,
  p_kind        public.stamp_kind,
  p_actor       uuid,
  p_note        text default null,
  p_scan_session uuid default null,
  p_idem        uuid default null,
  p_promotion   uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_card      public.loyalty_cards%rowtype;
  v_settings  public.settings%rowtype;
  v_reward    public.rewards%rowtype;
  v_cr_id     uuid;
  v_new       jsonb := '[]'::jsonb;
begin
  select * into v_card from public.loyalty_cards where id = p_card_id for update;
  if not found then
    raise exception 'card_not_found';
  end if;
  if v_card.stamps + p_delta < 0 then
    raise exception 'negative_balance';
  end if;

  update public.loyalty_cards
     set stamps          = stamps + p_delta,
         lifetime_stamps = lifetime_stamps + greatest(p_delta, 0),
         last_stamp_at   = case when p_kind = 'scan' then now() else last_stamp_at end
   where id = p_card_id
  returning * into v_card;

  insert into public.stamp_transactions
    (card_id, customer_id, delta, kind, balance_after, actor_id, note, scan_session_id, idempotency_key, promotion_id)
  values
    (v_card.id, v_card.customer_id, p_delta, p_kind, v_card.stamps, p_actor, p_note, p_scan_session, p_idem, p_promotion);

  if p_delta > 0 then
    select * into v_settings from public.settings where id;
    select * into v_reward from public.rewards where id = v_settings.primary_reward_id and active;
    if found then
      while v_card.stamps >= v_reward.stamps_required loop
        insert into public.customer_rewards (customer_id, reward_id, title, description, source, expires_at)
        values (
          v_card.customer_id, v_reward.id, v_reward.title, v_reward.description, 'stamps',
          case when v_settings.reward_validity_days is null then null
               else now() + make_interval(days => v_settings.reward_validity_days) end)
        returning id into v_cr_id;

        update public.loyalty_cards
           set stamps = stamps - v_reward.stamps_required,
               rewards_earned = rewards_earned + 1
         where id = p_card_id
        returning * into v_card;

        insert into public.stamp_transactions
          (card_id, customer_id, delta, kind, balance_after, actor_id, customer_reward_id, note)
        values
          (v_card.id, v_card.customer_id, -v_reward.stamps_required, 'reward_unlocked', v_card.stamps, p_actor, v_cr_id,
           'Karte voll – Prämie freigeschaltet');

        perform public._notify(v_card.customer_id, 'reward',
          'Ihre Prämie ist da! ☕',
          format('Ihre Stempelkarte ist voll: „%s“ wartet beim nächsten Besuch auf Sie.', v_reward.title));

        v_new := v_new || jsonb_build_object('id', v_cr_id, 'title', v_reward.title);
      end loop;
    end if;
  end if;

  return jsonb_build_object('stamps', v_card.stamps, 'lifetime_stamps', v_card.lifetime_stamps, 'new_rewards', v_new);
end $$;

-- ---------- Neuer Benutzer: Profil + Karte ---------------------------
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_meta      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_ref_code  text := upper(nullif(trim(v_meta ->> 'referral_code'), ''));
  v_referrer  uuid;
  v_settings  public.settings%rowtype;
  v_card_id   uuid;
  v_birthday  date;
  v_try       integer := 0;
begin
  select * into v_settings from public.settings where id;

  if v_ref_code is not null and v_settings.referral_enabled then
    select id into v_referrer from public.profiles where referral_code = v_ref_code and not is_blocked;
  end if;

  begin
    v_birthday := nullif(v_meta ->> 'birthday', '')::date;
    if v_birthday > current_date or v_birthday < date '1900-01-01' then v_birthday := null; end if;
  exception when others then
    v_birthday := null;
  end;

  -- Rolle wird NIE aus Metadaten übernommen: jeder Neuling ist Kunde.
  loop
    begin
      insert into public.profiles (id, email, full_name, birthday, referral_code, referred_by,
                                   marketing_consent, privacy_accepted_at)
      values (
        new.id,
        coalesce(new.email, ''),
        left(trim(coalesce(v_meta ->> 'full_name', '')), 120),
        v_birthday,
        'MKB' || upper(public._random_hex(6)),
        v_referrer,
        coalesce((v_meta ->> 'marketing_consent')::boolean, false),
        case when coalesce((v_meta ->> 'privacy_accepted')::boolean, false) then now() end
      );
      exit;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise; end if;
    end;
  end loop;

  v_try := 0;
  loop
    begin
      insert into public.loyalty_cards (customer_id, public_id, short_code)
      values (
        new.id,
        public._random_hex(32),
        upper(public._random_hex(4)) || '-' || upper(public._random_hex(4))
      )
      returning id into v_card_id;
      exit;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise; end if;
    end;
  end loop;

  if v_settings.welcome_bonus_stamps > 0 then
    perform public._apply_stamps(v_card_id, v_settings.welcome_bonus_stamps, 'welcome_bonus', null,
                                 'Willkommen bei Mokkabaz!');
  end if;

  perform public._notify(new.id, 'welcome', 'Willkommen bei Mokkabaz',
    'Zeigen Sie bei jedem Einkauf Ihren QR-Code an der Kasse und sammeln Sie Stempel.');
  perform public._audit(new.id, 'customer.registered', 'profile', new.id::text,
    jsonb_build_object('referred_by', v_referrer));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- ---------- Mitarbeiter: Karte per QR/Code öffnen --------------------
-- Der QR-Token wird VOR dem Aufruf serverseitig (HMAC + Ablaufzeit)
-- geprüft. Hier wird die Nonce verbraucht: derselbe Token kann nur eine
-- Scan-Sitzung erzeugen (Replay-Schutz). Erneutes Scannen desselben Codes
-- durch denselben Mitarbeiter liefert dieselbe Sitzung zurück.
create function public.staff_open_card(
  p_staff_id     uuid,
  p_method       text,      -- 'qr' | 'code'
  p_lookup       text,      -- public_id (qr) oder short_code (code)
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
  if p_method not in ('qr', 'code') or p_nonce is null or length(p_nonce) < 16 then
    return jsonb_build_object('ok', false, 'error', 'invalid_request');
  end if;

  if p_method = 'qr' then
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

-- ---------- Mitarbeiter: Stempel vergeben ----------------------------
create function public.staff_award_stamps(
  p_staff_id         uuid,
  p_session_id       uuid,
  p_count            integer,
  p_idempotency_key  uuid,
  p_ip               text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role      public.app_role := public._actor_role(p_staff_id);
  v_session   public.scan_sessions%rowtype;
  v_card      public.loyalty_cards%rowtype;
  v_profile   public.profiles%rowtype;
  v_settings  public.settings%rowtype;
  v_promo     record;
  v_result    jsonb;
  v_bonus     jsonb := '[]'::jsonb;
  v_new       jsonb := '[]'::jsonb;
  v_prev      public.stamp_transactions%rowtype;
  v_cooldown  integer;
  v_scans     integer;
  v_ref_card  uuid;
begin
  if v_role is null or v_role not in ('staff', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  -- Idempotenz: dieselbe Anfrage (z. B. Doppelklick / Netzwerk-Retry)
  -- liefert das ursprüngliche Ergebnis, ohne erneut zu buchen.
  select * into v_prev from public.stamp_transactions where idempotency_key = p_idempotency_key;
  if found then
    select * into v_card from public.loyalty_cards where id = v_prev.card_id;
    return jsonb_build_object('ok', true, 'duplicate', true, 'transaction_id', v_prev.id,
      'stamps', v_card.stamps, 'required', public._card_required(),
      'awarded', v_prev.delta, 'bonus', '[]'::jsonb, 'new_rewards', '[]'::jsonb);
  end if;

  select * into v_settings from public.settings where id;
  if p_count is null or p_count < 1 or p_count > v_settings.max_stamps_per_scan then
    return jsonb_build_object('ok', false, 'error', 'invalid_count', 'max', v_settings.max_stamps_per_scan);
  end if;

  select * into v_session from public.scan_sessions where id = p_session_id for update;
  if not found or v_session.staff_id is distinct from p_staff_id then
    return jsonb_build_object('ok', false, 'error', 'session_not_found');
  end if;
  if v_session.stamped_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_stamped');
  end if;
  if v_session.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'session_expired');
  end if;

  select * into v_card from public.loyalty_cards where id = v_session.card_id for update;
  select * into v_profile from public.profiles where id = v_card.customer_id;
  if v_profile.is_blocked then
    perform public._audit(p_staff_id, 'stamp.rejected_blocked', 'card', v_card.id::text, '{}'::jsonb, p_ip);
    return jsonb_build_object('ok', false, 'error', 'customer_blocked');
  end if;

  if v_card.last_stamp_at is not null
     and v_card.last_stamp_at + make_interval(secs => v_settings.scan_cooldown_seconds) > now() then
    v_cooldown := ceil(extract(epoch from
      (v_card.last_stamp_at + make_interval(secs => v_settings.scan_cooldown_seconds)) - now()))::integer;
    perform public._audit(p_staff_id, 'stamp.rejected_cooldown', 'card', v_card.id::text,
      jsonb_build_object('retry_after', v_cooldown), p_ip);
    return jsonb_build_object('ok', false, 'error', 'cooldown', 'retry_after', v_cooldown);
  end if;

  select count(*) into v_scans from public.stamp_transactions
   where card_id = v_card.id and kind = 'scan';

  v_result := public._apply_stamps(v_card.id, p_count, 'scan', p_staff_id, null, v_session.id, p_idempotency_key);
  v_new := v_new || (v_result -> 'new_rewards');

  -- Aktive Aktionen: Bonusstempel einmal pro Besuch
  for v_promo in
    select p.* from public.promotions p
     where p.active and now() between p.starts_at and p.ends_at
       and (p.weekdays is null
            or extract(dow from (now() at time zone 'Europe/Berlin'))::smallint = any (p.weekdays))
     order by p.starts_at
  loop
    v_result := public._apply_stamps(v_card.id, v_promo.bonus_stamps, 'promotion_bonus', p_staff_id,
                                     v_promo.title, v_session.id, null, v_promo.id);
    v_new := v_new || (v_result -> 'new_rewards');
    v_bonus := v_bonus || jsonb_build_object('title', v_promo.title, 'stamps', v_promo.bonus_stamps);
  end loop;

  -- Empfehlungsprogramm: beim ersten echten Besuch erhalten beide Bonusstempel
  if v_scans = 0 and v_profile.referred_by is not null and not v_profile.referral_rewarded
     and v_settings.referral_enabled and v_settings.referral_bonus_stamps > 0 then
    v_result := public._apply_stamps(v_card.id, v_settings.referral_bonus_stamps, 'referral_bonus', p_staff_id,
                                     'Empfehlungsbonus');
    v_new := v_new || (v_result -> 'new_rewards');
    v_bonus := v_bonus || jsonb_build_object('title', 'Empfehlungsbonus', 'stamps', v_settings.referral_bonus_stamps);

    select lc.id into v_ref_card from public.loyalty_cards lc
      join public.profiles p on p.id = lc.customer_id
     where lc.customer_id = v_profile.referred_by and not p.is_blocked;
    if v_ref_card is not null then
      perform public._apply_stamps(v_ref_card, v_settings.referral_bonus_stamps, 'referral_bonus', p_staff_id,
                                   'Danke für Ihre Empfehlung!');
      perform public._notify(v_profile.referred_by, 'referral', 'Danke für Ihre Empfehlung!',
        format('Sie haben %s Bonusstempel erhalten.', v_settings.referral_bonus_stamps));
    end if;
    update public.profiles set referral_rewarded = true where id = v_profile.id;
  end if;

  update public.scan_sessions set stamped_at = now(), stamp_count = p_count where id = v_session.id;
  update public.profiles set last_visit_at = now() where id = v_profile.id;

  perform public._audit(p_staff_id, 'stamp.awarded', 'card', v_card.id::text,
    jsonb_build_object('count', p_count, 'session', v_session.id, 'bonus', v_bonus,
                       'new_rewards', v_new, 'idempotency_key', p_idempotency_key), p_ip);

  select * into v_card from public.loyalty_cards where id = v_card.id;
  return jsonb_build_object(
    'ok', true, 'duplicate', false,
    'transaction_id', (select id from public.stamp_transactions where idempotency_key = p_idempotency_key),
    'customer_id', v_card.customer_id,
    'awarded', p_count, 'bonus', v_bonus,
    'stamps', v_card.stamps, 'required', public._card_required(),
    'new_rewards', v_new);
end $$;

-- ---------- Mitarbeiter: Prämie einlösen -----------------------------
-- Erfordert eine gültige Scan-Sitzung des Kunden (Kunde ist anwesend).
-- Atomares UPDATE ... WHERE status = 'available' verhindert Doppel-Einlösung.
create function public.staff_redeem_reward(
  p_staff_id   uuid,
  p_session_id uuid,
  p_reward_id  uuid,
  p_ip         text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role     public.app_role := public._actor_role(p_staff_id);
  v_session  public.scan_sessions%rowtype;
  v_card     public.loyalty_cards%rowtype;
  v_cr       public.customer_rewards%rowtype;
  v_blocked  boolean;
begin
  if v_role is null or v_role not in ('staff', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select * into v_session from public.scan_sessions where id = p_session_id;
  if not found or v_session.staff_id is distinct from p_staff_id then
    return jsonb_build_object('ok', false, 'error', 'session_not_found');
  end if;
  if v_session.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'session_expired');
  end if;

  select * into v_card from public.loyalty_cards where id = v_session.card_id;
  select is_blocked into v_blocked from public.profiles where id = v_card.customer_id;
  if v_blocked then
    return jsonb_build_object('ok', false, 'error', 'customer_blocked');
  end if;

  update public.customer_rewards
     set status = 'redeemed', redeemed_at = now(), redeemed_by = p_staff_id
   where id = p_reward_id
     and customer_id = v_card.customer_id
     and status = 'available'
     and (expires_at is null or expires_at > now())
  returning * into v_cr;

  if v_cr.id is null then
    select * into v_cr from public.customer_rewards where id = p_reward_id and customer_id = v_card.customer_id;
    perform public._audit(p_staff_id, 'reward.redeem_rejected', 'customer_reward', p_reward_id::text,
      jsonb_build_object('status', v_cr.status), p_ip);
    return jsonb_build_object('ok', false, 'error',
      case when v_cr.id is null then 'reward_not_found'
           when v_cr.status = 'redeemed' then 'already_redeemed'
           else 'reward_unavailable' end);
  end if;

  update public.loyalty_cards set rewards_redeemed = rewards_redeemed + 1 where id = v_card.id;
  update public.profiles set last_visit_at = now() where id = v_card.customer_id;

  perform public._notify(v_card.customer_id, 'redeemed', 'Prämie eingelöst',
    format('„%s“ wurde eingelöst. Guten Genuss!', v_cr.title));
  perform public._audit(p_staff_id, 'reward.redeemed', 'customer_reward', v_cr.id::text,
    jsonb_build_object('title', v_cr.title, 'session', v_session.id, 'customer', v_card.customer_id), p_ip);

  return jsonb_build_object('ok', true, 'reward', jsonb_build_object('id', v_cr.id, 'title', v_cr.title,
    'redeemed_at', v_cr.redeemed_at));
end $$;

-- ---------- Admin: Stempel korrigieren -------------------------------
create function public.admin_adjust_stamps(
  p_admin_id    uuid,
  p_customer_id uuid,
  p_delta       integer,
  p_reason      text,
  p_ip          text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_card   public.loyalty_cards%rowtype;
  v_result jsonb;
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_delta is null or p_delta = 0 or abs(p_delta) > 50 then
    return jsonb_build_object('ok', false, 'error', 'invalid_count');
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    return jsonb_build_object('ok', false, 'error', 'reason_required');
  end if;

  select * into v_card from public.loyalty_cards where customer_id = p_customer_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'card_not_found');
  end if;
  if v_card.stamps + p_delta < 0 then
    return jsonb_build_object('ok', false, 'error', 'negative_balance', 'stamps', v_card.stamps);
  end if;

  v_result := public._apply_stamps(v_card.id, p_delta,
    case when p_delta > 0 then 'manual_add' else 'manual_remove' end::public.stamp_kind,
    p_admin_id, trim(p_reason));

  perform public._audit(p_admin_id, 'stamp.manual_adjust', 'profile', p_customer_id::text,
    jsonb_build_object('delta', p_delta, 'reason', trim(p_reason), 'stamps_after', v_result -> 'stamps',
                       'new_rewards', v_result -> 'new_rewards'), p_ip);
  return jsonb_build_object('ok', true) || v_result;
end $$;

-- ---------- Admin: Sperren / Entsperren ------------------------------
create function public.admin_set_blocked(
  p_admin_id uuid, p_user_id uuid, p_blocked boolean, p_reason text, p_ip text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_admin_id = p_user_id then
    return jsonb_build_object('ok', false, 'error', 'cannot_modify_self');
  end if;
  update public.profiles
     set is_blocked = p_blocked,
         blocked_reason = case when p_blocked then nullif(trim(p_reason), '') end,
         blocked_at = case when p_blocked then now() end
   where id = p_user_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  perform public._audit(p_admin_id, case when p_blocked then 'user.blocked' else 'user.unblocked' end,
    'profile', p_user_id::text, jsonb_build_object('reason', p_reason), p_ip);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Admin: Rollen --------------------------------------------
create function public.admin_set_role(
  p_admin_id uuid, p_user_id uuid, p_role public.app_role, p_ip text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_old public.app_role;
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if p_admin_id = p_user_id then
    return jsonb_build_object('ok', false, 'error', 'cannot_modify_self');
  end if;
  select role into v_old from public.profiles where id = p_user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  update public.profiles set role = p_role where id = p_user_id;
  perform public._audit(p_admin_id, 'user.role_changed', 'profile', p_user_id::text,
    jsonb_build_object('from', v_old, 'to', p_role), p_ip);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Admin: Gutschein vergeben / stornieren -------------------
create function public.admin_grant_reward(
  p_admin_id uuid, p_customer_id uuid, p_reward_id uuid, p_note text, p_ip text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_reward   public.rewards%rowtype;
  v_settings public.settings%rowtype;
  v_id       uuid;
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  select * into v_reward from public.rewards where id = p_reward_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'reward_not_found');
  end if;
  perform 1 from public.profiles where id = p_customer_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into v_settings from public.settings where id;
  insert into public.customer_rewards (customer_id, reward_id, title, description, source, note, expires_at)
  values (p_customer_id, v_reward.id, v_reward.title, v_reward.description, 'manual', nullif(trim(p_note), ''),
          case when v_settings.reward_validity_days is null then null
               else now() + make_interval(days => v_settings.reward_validity_days) end)
  returning id into v_id;
  perform public._notify(p_customer_id, 'reward', 'Ein Gutschein für Sie',
    format('Sie haben „%s“ erhalten. Einfach beim nächsten Besuch einlösen.', v_reward.title));
  perform public._audit(p_admin_id, 'reward.granted', 'customer_reward', v_id::text,
    jsonb_build_object('customer', p_customer_id, 'title', v_reward.title, 'note', p_note), p_ip);
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create function public.admin_cancel_reward(
  p_admin_id uuid, p_customer_reward_id uuid, p_reason text, p_ip text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cr public.customer_rewards%rowtype;
begin
  if public._actor_role(p_admin_id) is distinct from 'admin' then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  update public.customer_rewards set status = 'cancelled', note = nullif(trim(p_reason), '')
   where id = p_customer_reward_id and status = 'available'
  returning * into v_cr;
  if v_cr.id is null then
    return jsonb_build_object('ok', false, 'error', 'reward_unavailable');
  end if;
  perform public._audit(p_admin_id, 'reward.cancelled', 'customer_reward', v_cr.id::text,
    jsonb_build_object('customer', v_cr.customer_id, 'title', v_cr.title, 'reason', p_reason), p_ip);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Geburtstagsprämien (täglich per Cron) --------------------
create function public.grant_birthday_rewards()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.settings%rowtype;
  v_reward   public.rewards%rowtype;
  v_today    date := (now() at time zone 'Europe/Berlin')::date;
  v_count    integer := 0;
  v_row      record;
begin
  select * into v_settings from public.settings where id;
  if not v_settings.birthday_enabled or v_settings.birthday_reward_id is null then
    return 0;
  end if;
  select * into v_reward from public.rewards where id = v_settings.birthday_reward_id and active;
  if not found then
    return 0;
  end if;

  for v_row in
    select p.id from public.profiles p
     where p.birthday is not null and not p.is_blocked and p.role = 'customer'
       and extract(month from p.birthday) = extract(month from v_today)
       and (extract(day from p.birthday) = extract(day from v_today)
            -- 29. Februar in Nicht-Schaltjahren am 28. feiern
            or (extract(month from p.birthday) = 2 and extract(day from p.birthday) = 29
                and extract(day from v_today) = 28
                and extract(day from (date_trunc('month', v_today) + interval '1 month - 1 day')) = 28))
  loop
    insert into public.customer_rewards (customer_id, reward_id, title, description, source, birthday_year, expires_at)
    values (v_row.id, v_reward.id, v_reward.title, v_reward.description, 'birthday',
            extract(year from v_today)::integer, now() + interval '30 days')
    on conflict do nothing;
    if found then
      v_count := v_count + 1;
      perform public._notify(v_row.id, 'birthday', 'Alles Gute zum Geburtstag! 🎂',
        format('Mokkabaz schenkt Ihnen „%s“ – gültig 30 Tage.', v_reward.title));
    end if;
  end loop;

  if v_count > 0 then
    perform public._audit(null, 'reward.birthday_batch', 'system', null, jsonb_build_object('count', v_count));
  end if;
  return v_count;
end $$;

-- ---------- Statistiken ----------------------------------------------
create function public.dashboard_stats(p_days integer default 30)
returns jsonb language sql stable security definer set search_path = '' as $$
  with params as (
    select greatest(1, least(coalesce(p_days, 30), 365)) as days
  ),
  tx as (
    select t.* from public.stamp_transactions t
  )
  select jsonb_build_object(
    'customers_total', (select count(*) from public.profiles where role = 'customer'),
    'customers_active', (select count(distinct customer_id) from tx
                          where kind = 'scan' and created_at > now() - make_interval(days => (select days from params))),
    'customers_new', (select count(*) from public.profiles
                       where role = 'customer' and created_at > now() - make_interval(days => (select days from params))),
    'customers_blocked', (select count(*) from public.profiles where is_blocked),
    'stamps_total', (select coalesce(sum(delta), 0) from tx where delta > 0 and kind <> 'reward_unlocked'),
    'stamps_scanned', (select coalesce(sum(delta), 0) from tx where kind = 'scan'),
    'stamps_period', (select coalesce(sum(delta), 0) from tx
                       where kind = 'scan' and created_at > now() - make_interval(days => (select days from params))),
    'visits_period', (select count(*) from tx
                       where kind = 'scan' and created_at > now() - make_interval(days => (select days from params))),
    'rewards_earned', (select count(*) from public.customer_rewards),
    'rewards_redeemed', (select count(*) from public.customer_rewards where status = 'redeemed'),
    'rewards_open', (select count(*) from public.customer_rewards
                      where status = 'available' and (expires_at is null or expires_at > now())),
    'staff_total', (select count(*) from public.profiles where role in ('staff', 'admin')),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'visits', coalesce(v.visits, 0),
                                                   'stamps', coalesce(v.stamps, 0),
                                                   'signups', coalesce(s.signups, 0)) order by d.day), '[]'::jsonb)
        from (select generate_series(
                (now() at time zone 'Europe/Berlin')::date - ((select days from params) - 1),
                (now() at time zone 'Europe/Berlin')::date, interval '1 day')::date as day) d
        left join (select (created_at at time zone 'Europe/Berlin')::date as day, count(*) as visits, sum(delta) as stamps
                     from tx where kind = 'scan' group by 1) v on v.day = d.day
        left join (select (created_at at time zone 'Europe/Berlin')::date as day, count(*) as signups
                     from public.profiles where role = 'customer' group by 1) s on s.day = d.day),
    'hourly', (
      select coalesce(jsonb_agg(jsonb_build_object('hour', h.hour, 'visits', coalesce(v.visits, 0)) order by h.hour), '[]'::jsonb)
        from generate_series(6, 23) as h(hour)
        left join (select extract(hour from created_at at time zone 'Europe/Berlin')::integer as hour, count(*) as visits
                     from tx where kind = 'scan'
                      and created_at > now() - make_interval(days => (select days from params))
                    group by 1) v on v.hour = h.hour),
    'weekday', (
      select coalesce(jsonb_agg(jsonb_build_object('dow', w.dow, 'visits', coalesce(v.visits, 0)) order by w.dow), '[]'::jsonb)
        from generate_series(0, 6) as w(dow)
        left join (select extract(dow from created_at at time zone 'Europe/Berlin')::integer as dow, count(*) as visits
                     from tx where kind = 'scan'
                      and created_at > now() - make_interval(days => (select days from params))
                    group by 1) v on v.dow = w.dow),
    'top_customers', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb) from (
        select p.id, p.full_name, c.lifetime_stamps, c.rewards_earned
          from public.loyalty_cards c join public.profiles p on p.id = c.customer_id
         where p.role = 'customer'
         order by c.lifetime_stamps desc limit 5) t),
    'staff_activity', (
      select coalesce(jsonb_agg(row_to_json(t)::jsonb), '[]'::jsonb) from (
        select p.id, p.full_name, count(*) as visits, sum(tx.delta) as stamps
          from tx join public.profiles p on p.id = tx.actor_id
         where tx.kind = 'scan' and tx.created_at > now() - make_interval(days => (select days from params))
         group by p.id, p.full_name order by count(*) desc limit 10) t)
  );
$$;
