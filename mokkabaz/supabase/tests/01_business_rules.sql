-- =====================================================================
-- Tests der Geschäftsregeln & Sicherheit (laufen auf einer DB mit
-- Migrationen + seed.sql). Jeder Fehler bricht mit Exception ab.
-- Ausführen: siehe scripts/test-db.sh
-- =====================================================================
\set ON_ERROR_STOP 1
begin;

do $$
declare
  v_admin  uuid := (select id from public.profiles where email = 'admin@mokkabaz.test');
  v_staff  uuid := (select id from public.profiles where email = 'barista@mokkabaz.test');
  v_staff2 uuid := (select id from public.profiles where email = 'service@mokkabaz.test');
  v_lena   uuid := (select id from public.profiles where email = 'lena.schmidt@example.com');
  v_blocked uuid := (select id from public.profiles where is_blocked limit 1);
  v_card   public.loyalty_cards%rowtype;
  v_r      jsonb;
  v_r2     jsonb;
  v_sess   uuid;
  v_idem   uuid := gen_random_uuid();
  v_stamps int;
  v_reward uuid;
  v_new    uuid;
  v_ref    text;
  v_cnt    int;
begin
  select * into v_card from public.loyalty_cards where customer_id = v_lena;
  -- Cooldown für Tests deaktivieren und Aktionen ausblenden
  update public.settings set scan_cooldown_seconds = 0 where id;
  update public.promotions set active = false;

  -- 1) Kunden dürfen keine Stempel vergeben
  v_r := public.staff_open_card(v_lena, 'qr', v_card.public_id, 'nonce-customer-000001');
  assert v_r ->> 'error' = 'forbidden', 'Kunde darf keine Karte öffnen: ' || v_r;

  -- 2) Unbekannte Karte
  v_r := public.staff_open_card(v_staff, 'qr', repeat('0', 32), 'nonce-unknown-0000001');
  assert v_r ->> 'error' = 'card_not_found', 'unbekannte Karte: ' || v_r;

  -- 3) Gültiger Scan
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-valid-00000001');
  assert (v_r ->> 'ok')::boolean, 'Scan sollte klappen: ' || v_r;
  v_sess := (v_r -> 'session' ->> 'id')::uuid;
  v_stamps := (v_r -> 'card' ->> 'stamps')::int;

  -- 4) Gleicher Token, gleicher Mitarbeiter → gleiche Sitzung (kein Fehler)
  v_r2 := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-valid-00000001');
  assert (v_r2 -> 'session' ->> 'id')::uuid = v_sess, 'Re-Scan muss dieselbe Sitzung liefern';

  -- 5) Gleicher Token durch anderen Mitarbeiter → Replay abgelehnt
  v_r2 := public.staff_open_card(v_staff2, 'qr', v_card.public_id, 'nonce-valid-00000001');
  assert v_r2 ->> 'error' = 'token_used', 'Replay durch anderen MA: ' || v_r2;

  -- 6) Ungültige Anzahl
  v_r := public.staff_award_stamps(v_staff, v_sess, 99, gen_random_uuid());
  assert v_r ->> 'error' = 'invalid_count', 'Anzahl-Limit: ' || v_r;

  -- 7) Fremde Sitzung
  v_r := public.staff_award_stamps(v_staff2, v_sess, 1, gen_random_uuid());
  assert v_r ->> 'error' = 'session_not_found', 'fremde Sitzung: ' || v_r;

  -- 8) Stempel vergeben
  v_r := public.staff_award_stamps(v_staff, v_sess, 1, v_idem);
  assert (v_r ->> 'ok')::boolean and not (v_r ->> 'duplicate')::boolean, 'Stempel: ' || v_r;
  assert (v_r ->> 'stamps')::int = (v_stamps + 1) % 10, 'Stempelstand falsch: ' || v_r;

  -- 9) Idempotenz: gleicher Schlüssel → kein zweiter Stempel
  v_r := public.staff_award_stamps(v_staff, v_sess, 1, v_idem);
  assert (v_r ->> 'duplicate')::boolean, 'Idempotenz: ' || v_r;
  select count(*) into v_cnt from public.stamp_transactions where scan_session_id = v_sess and kind = 'scan';
  assert v_cnt = 1, 'Es darf genau eine Scan-Buchung geben';

  -- 10) Gleiche Sitzung, neuer Schlüssel → bereits gestempelt
  v_r := public.staff_award_stamps(v_staff, v_sess, 1, gen_random_uuid());
  assert v_r ->> 'error' = 'already_stamped', 'Doppelstempel: ' || v_r;

  -- 11) Cooldown greift bei neuem QR-Code
  update public.settings set scan_cooldown_seconds = 300 where id;
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-valid-00000002');
  assert (v_r -> 'card' ->> 'cooldown_seconds')::int > 0, 'Cooldown-Anzeige: ' || v_r;
  v_r := public.staff_award_stamps(v_staff, (v_r -> 'session' ->> 'id')::uuid, 1, gen_random_uuid());
  assert v_r ->> 'error' = 'cooldown', 'Cooldown: ' || v_r;
  update public.settings set scan_cooldown_seconds = 0 where id;

  -- 12) Abgelaufene Sitzung
  v_r := public.staff_open_card(v_staff, 'code', lower(v_card.short_code), 'nonce-manual-0000003');
  assert (v_r ->> 'ok')::boolean, 'Code-Eingabe (case-insensitive): ' || v_r;
  update public.scan_sessions set expires_at = now() - interval '1 second' where id = (v_r -> 'session' ->> 'id')::uuid;
  v_r := public.staff_award_stamps(v_staff, (v_r -> 'session' ->> 'id')::uuid, 1, gen_random_uuid());
  assert v_r ->> 'error' = 'session_expired', 'Ablauf: ' || v_r;

  -- 13) Gesperrter Kunde bekommt keine Stempel
  select * into v_card from public.loyalty_cards where customer_id = v_blocked;
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-blocked-000001');
  assert (v_r -> 'customer' ->> 'blocked')::boolean, 'Sperre sichtbar';
  v_r := public.staff_award_stamps(v_staff, (v_r -> 'session' ->> 'id')::uuid, 1, gen_random_uuid());
  assert v_r ->> 'error' = 'customer_blocked', 'Sperre: ' || v_r;

  -- 14) Karte voll → Prämie wird automatisch freigeschaltet
  select * into v_card from public.loyalty_cards where customer_id = v_lena;
  update public.loyalty_cards set stamps = 9 where id = v_card.id;
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-full-000000001');
  v_sess := (v_r -> 'session' ->> 'id')::uuid;
  v_r := public.staff_award_stamps(v_staff, v_sess, 2, gen_random_uuid());
  assert (v_r ->> 'stamps')::int = 1, 'Übertrag nach voller Karte: ' || v_r;
  assert jsonb_array_length(v_r -> 'new_rewards') = 1, 'Neue Prämie: ' || v_r;
  v_reward := (v_r -> 'new_rewards' -> 0 ->> 'id')::uuid;
  assert exists (select 1 from public.notifications where user_id = v_lena and kind = 'reward'), 'Benachrichtigung';

  -- 15) Prämie einlösen – genau einmal
  v_r := public.staff_redeem_reward(v_staff, v_sess, v_reward);
  assert (v_r ->> 'ok')::boolean, 'Einlösen: ' || v_r;
  v_r := public.staff_redeem_reward(v_staff, v_sess, v_reward);
  assert v_r ->> 'error' = 'already_redeemed', 'Doppel-Einlösung: ' || v_r;

  -- 16) Prämie eines anderen Kunden kann nicht über diese Sitzung eingelöst werden
  select id into v_new from public.customer_rewards where customer_id <> v_lena and status = 'available' limit 1;
  v_r := public.staff_redeem_reward(v_staff, v_sess, v_new);
  assert v_r ->> 'error' = 'reward_not_found', 'Fremde Prämie: ' || v_r;

  -- 17) Admin-Korrektur: nicht unter 0, Begründung Pflicht, Staff verboten
  v_r := public.admin_adjust_stamps(v_staff, v_lena, 1, 'Test');
  assert v_r ->> 'error' = 'forbidden', 'Staff darf nicht korrigieren';
  v_r := public.admin_adjust_stamps(v_admin, v_lena, 1, '');
  assert v_r ->> 'error' = 'reason_required', 'Begründung';
  v_r := public.admin_adjust_stamps(v_admin, v_lena, -50, 'Zu viel');
  assert v_r ->> 'error' = 'negative_balance', 'Negativ: ' || v_r;
  v_r := public.admin_adjust_stamps(v_admin, v_lena, 2, 'Stempel vergessen');
  assert (v_r ->> 'ok')::boolean and (v_r ->> 'stamps')::int = 3, 'Korrektur: ' || v_r;

  -- 18) Rollen: Admin kann sich nicht selbst degradieren
  v_r := public.admin_set_role(v_admin, v_admin, 'customer');
  assert v_r ->> 'error' = 'cannot_modify_self', 'Selbst-Degradierung';

  -- 19) Neuer Kunde per Empfehlung → Bonus beim ersten Besuch für beide
  select referral_code into v_ref from public.profiles where id = v_lena;
  v_new := gen_random_uuid();
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_new, 'neu@example.com', jsonb_build_object('full_name', 'Neu Kunde', 'referral_code', lower(v_ref),
                                                       'privacy_accepted', true, 'birthday', 'kaputt'));
  assert (select referred_by from public.profiles where id = v_new) = v_lena, 'Empfehlung verknüpft';
  assert (select role from public.profiles where id = v_new) = 'customer', 'Neuer Benutzer ist Kunde';
  assert (select stamps from public.loyalty_cards where customer_id = v_new) = 1, 'Willkommensstempel';
  v_stamps := (select stamps from public.loyalty_cards where customer_id = v_lena);
  select * into v_card from public.loyalty_cards where customer_id = v_new;
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-referral-00001');
  v_r := public.staff_award_stamps(v_staff, (v_r -> 'session' ->> 'id')::uuid, 1, gen_random_uuid());
  assert (v_r ->> 'stamps')::int = 4, 'Willkommen + Scan + Empfehlung: ' || v_r;
  assert (select stamps from public.loyalty_cards where customer_id = v_lena) = v_stamps + 2, 'Werber-Bonus';

  -- 20) Rolle aus Metadaten wird ignoriert
  insert into auth.users (id, email, raw_user_meta_data)
  values (gen_random_uuid(), 'hacker@example.com', '{"role":"admin","full_name":"X"}');
  assert (select role from public.profiles where email = 'hacker@example.com') = 'customer', 'Rolle aus Metadaten!';

  -- 21) Aktion: Bonusstempel
  update public.promotions set active = true, weekdays = null, starts_at = now() - interval '1 day',
         ends_at = now() + interval '1 day' where title = 'Doppelstempel-Dienstag';
  v_r := public.staff_open_card(v_staff, 'qr', v_card.public_id, 'nonce-promo-00000001');
  v_r := public.staff_award_stamps(v_staff, (v_r -> 'session' ->> 'id')::uuid, 1, gen_random_uuid());
  assert jsonb_array_length(v_r -> 'bonus') = 1 and (v_r ->> 'stamps')::int = 6, 'Aktion: ' || v_r;

  -- 22) Geburtstag: genau einmal pro Jahr
  update public.profiles set birthday = ((now() at time zone 'Europe/Berlin')::date - interval '30 years')::date
   where id = v_new;
  v_cnt := public.grant_birthday_rewards();
  assert v_cnt >= 1, 'Geburtstagsprämie';
  assert public.grant_birthday_rewards() = 0, 'Geburtstag nur einmal';

  -- 23) Audit-Log ist unveränderlich
  begin
    update public.audit_log set action = 'manipuliert' where id = (select max(id) from public.audit_log);
    raise exception 'audit_log update hätte scheitern müssen';
  exception when raise_exception then
    if sqlerrm <> 'audit_log is append-only' then raise; end if;
  end;
  begin
    delete from public.audit_log;
    raise exception 'audit_log delete hätte scheitern müssen';
  exception when raise_exception then
    if sqlerrm <> 'audit_log is append-only' then raise; end if;
  end;
  assert exists (select 1 from public.audit_log where action = 'stamp.awarded'), 'Audit stamp.awarded';
  assert exists (select 1 from public.audit_log where action = 'scan.replay_rejected'), 'Audit replay';

  -- 24) Statistiken
  v_r := public.dashboard_stats(30);
  assert (v_r ->> 'customers_total')::int >= 25, 'Statistik: ' || (v_r ->> 'customers_total');
  assert jsonb_array_length(v_r -> 'daily') = 30, 'Tagesreihe';

  -- 25) Apple Wallet: Scan-Methode 'wallet', Widerruf nur durch Admin
  select * into v_card from public.loyalty_cards where customer_id = v_lena;
  v_r := public.staff_open_card(v_staff, 'wallet', v_card.public_id, 'wallet:' || gen_random_uuid());
  assert (v_r ->> 'ok')::boolean, 'Wallet-Scan: ' || v_r;
  v_r := public.admin_revoke_wallet(v_staff, v_lena);
  assert v_r ->> 'error' = 'forbidden', 'Staff darf Wallet nicht widerrufen';
  v_r := public.admin_revoke_wallet(v_admin, v_lena);
  assert (v_r ->> 'version')::int = v_card.wallet_version + 1, 'Wallet-Version erhöht: ' || v_r;

  raise notice 'Geschäftsregeln: alle Tests bestanden ✔';
end $$;

rollback;

-- ---------- RLS-Tests als authentifizierter Kunde ---------------------
begin;
select set_config('request.jwt.claim.sub', (select id::text from public.profiles where email = 'lena.schmidt@example.com'), true);
set local role authenticated;

do $$
declare
  v_cnt int;
begin
  select count(*) into v_cnt from public.profiles;
  assert v_cnt = 1, 'Kunde sieht nur eigenes Profil, sah ' || v_cnt;
  select count(*) into v_cnt from public.loyalty_cards;
  assert v_cnt = 1, 'nur eigene Karte';
  select count(*) into v_cnt from public.stamp_transactions
   where customer_id <> (select auth.uid());
  assert v_cnt = 0, 'keine fremden Buchungen';

  -- Erlaubte Spalten ändern
  update public.profiles set full_name = 'Lena S.' where id = auth.uid();

  -- Verbotene Spalten / Tabellen
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'Rollenänderung hätte scheitern müssen';
  exception when insufficient_privilege then null; end;
  begin
    update public.loyalty_cards set stamps = 99;
    raise exception 'Stempel-Manipulation hätte scheitern müssen';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.stamp_transactions (card_id, customer_id, delta, kind, balance_after)
    select id, customer_id, 5, 'scan', 5 from public.loyalty_cards;
    raise exception 'Ledger-Insert hätte scheitern müssen';
  exception when insufficient_privilege then null; end;
  begin
    perform public.staff_award_stamps(auth.uid(), gen_random_uuid(), 1, gen_random_uuid());
    raise exception 'RPC hätte scheitern müssen';
  exception when insufficient_privilege then null; end;
  begin
    perform count(*) from public.audit_log;
    raise exception 'Audit-Log lesen hätte scheitern müssen';
  exception when insufficient_privilege then null; end;
  begin
    perform count(*) from public.scan_sessions;
    raise exception 'Scan-Sitzungen lesen hätte scheitern müssen';
  exception when insufficient_privilege then null; end;

  raise notice 'RLS & Rechte: alle Tests bestanden ✔';
end $$;
rollback;

-- ---------- RLS-Tests als anonymer Besucher ---------------------------
begin;
set local role anon;
do $$
declare v_cnt int;
begin
  select count(*) into v_cnt from public.rewards;
  assert v_cnt >= 1, 'Prämien öffentlich lesbar';
  begin
    perform count(*) from public.profiles;
    raise exception 'anon darf keine Profile lesen';
  exception when insufficient_privilege then null; end;
  raise notice 'Anonym: alle Tests bestanden ✔';
end $$;
rollback;
