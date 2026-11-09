-- =====================================================================
-- MOKKABAZ – Realistische Testdaten (NUR für Entwicklung/Staging!)
-- Wird von `supabase db reset` automatisch eingespielt.
--
-- Test-Zugänge (Passwort jeweils: Mokkabaz2026!)
--   admin@mokkabaz.test      – Inhaber (Admin)
--   barista@mokkabaz.test    – Mitarbeiterin (Staff)
--   service@mokkabaz.test    – Mitarbeiter (Staff)
--   lena.schmidt@example.com – Kundin (mit offener Prämie)
--   + 24 weitere Kundinnen und Kunden
-- =====================================================================

-- ---------- Belohnungen & Einstellungen -------------------------------
insert into public.rewards (id, title, description, stamps_required, active) values
  ('11111111-0000-4000-8000-000000000001', 'Heißgetränk nach Wahl gratis',
   'Ein Kaffee, Tee oder eine heiße Schokolade Ihrer Wahl – jede Größe.', 10, true),
  ('11111111-0000-4000-8000-000000000002', 'Stück Kuchen gratis',
   'Ein Stück hausgemachter Kuchen aus unserer Vitrine.', 10, true),
  ('11111111-0000-4000-8000-000000000003', 'Geburtstags-Frühstück für 2',
   'Unser Mokkabaz-Frühstück für zwei Personen inklusive zwei Heißgetränken.', 1, true),
  ('11111111-0000-4000-8000-000000000004', 'Gratis Cappuccino',
   'Ein Cappuccino aufs Haus – z. B. als Dankeschön oder Entschuldigung.', 1, true);

update public.settings set
  primary_reward_id     = '11111111-0000-4000-8000-000000000001',
  birthday_reward_id    = '11111111-0000-4000-8000-000000000003',
  scan_cooldown_seconds = 300,
  max_stamps_per_scan   = 5,
  reward_validity_days  = 180,
  welcome_bonus_stamps  = 1,
  referral_enabled      = true,
  referral_bonus_stamps = 2,
  birthday_enabled      = true
where id;

insert into public.promotions (title, description, bonus_stamps, starts_at, ends_at, weekdays, active) values
  ('Doppelstempel-Dienstag', 'Jeden Dienstag gibt es einen Bonusstempel auf Ihren Einkauf.', 1,
   now() - interval '30 days', now() + interval '120 days', array[2]::smallint[], true),
  ('Herbst-Special', 'Im November: Bonusstempel bei jedem Besuch am Wochenende.', 1,
   date_trunc('month', now()), date_trunc('month', now()) + interval '1 month', array[0,6]::smallint[], true);

-- ---------- Benutzer anlegen ------------------------------------------
create or replace function pg_temp.seed_user(p_email text, p_name text, p_birthday date, p_created timestamptz,
                                            p_ref text default null)
returns uuid language plpgsql as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
          extensions.crypt('Mokkabaz2026!', extensions.gen_salt('bf')), p_created,
          '{"provider":"email","providers":["email"]}'::jsonb,
          jsonb_build_object('full_name', p_name, 'birthday', p_birthday, 'privacy_accepted', true,
                             'marketing_consent', random() < 0.4, 'referral_code', p_ref),
          p_created, p_created, '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
          jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true),
          'email', p_created, p_created, p_created);
  update public.profiles set created_at = p_created where id = v_id;
  update public.loyalty_cards set created_at = p_created where customer_id = v_id;
  update public.stamp_transactions set created_at = p_created where customer_id = v_id;
  update public.notifications set created_at = p_created where user_id = v_id;
  return v_id;
end $$;

-- Simuliert einen Besuch in der Vergangenheit (direkt über den Ledger)
create or replace function pg_temp.seed_visit(p_customer uuid, p_staff uuid, p_at timestamptz, p_count int)
returns void language plpgsql as $$
declare
  v_card uuid;
  v_session uuid;
begin
  select id into v_card from public.loyalty_cards where customer_id = p_customer;
  insert into public.scan_sessions (card_id, staff_id, token_nonce, method, created_at, expires_at, stamped_at, stamp_count)
  values (v_card, p_staff, 'seed-' || gen_random_uuid(), 'qr', p_at, p_at + interval '5 minutes', p_at, p_count)
  returning id into v_session;
  perform public._apply_stamps(v_card, p_count, 'scan', p_staff, null, v_session, gen_random_uuid());
  update public.stamp_transactions set created_at = p_at
   where card_id = v_card and created_at > now() - interval '1 minute';
  update public.customer_rewards set earned_at = p_at,
         expires_at = case when expires_at is not null then p_at + interval '180 days' end
   where customer_id = p_customer and earned_at > now() - interval '1 minute';
  update public.notifications set created_at = p_at
   where user_id = p_customer and created_at > now() - interval '1 minute';
  update public.loyalty_cards set last_stamp_at = p_at where id = v_card;
  update public.profiles set last_visit_at = p_at where id = p_customer;
end $$;

do $$
declare
  v_admin   uuid;
  v_staff1  uuid;
  v_staff2  uuid;
  v_lena    uuid;
  v_cust    uuid;
  v_names   text[] := array[
    'Jonas Weber', 'Aylin Yılmaz', 'Mehmet Kaya', 'Sophie Wagner', 'Lukas Becker', 'Elif Demir',
    'Hannah Hoffmann', 'Felix Schulz', 'Mia Koch', 'Paul Richter', 'Emma Klein', 'Leon Wolf',
    'Zeynep Arslan', 'Noah Schröder', 'Lea Neumann', 'Ben Schwarz', 'Clara Zimmermann', 'Elias Braun',
    'Marie Krüger', 'Finn Hofmann', 'Laura Hartmann', 'Tim Lange', 'Nele Werner', 'Can Öztürk'];
  v_i       integer;
  v_j       integer;
  v_visits  integer;
  v_at      timestamptz;
  v_created timestamptz;
  v_staff   uuid;
  v_cr      record;
  v_lena_ref text;
begin
  v_admin  := pg_temp.seed_user('admin@mokkabaz.test', 'Inhaber Mokkabaz', null, now() - interval '90 days');
  v_staff1 := pg_temp.seed_user('barista@mokkabaz.test', 'Selin (Barista)', null, now() - interval '89 days');
  v_staff2 := pg_temp.seed_user('service@mokkabaz.test', 'Marco (Service)', null, now() - interval '89 days');
  update public.profiles set role = 'admin' where id = v_admin;
  update public.profiles set role = 'staff' where id in (v_staff1, v_staff2);

  v_lena := pg_temp.seed_user('lena.schmidt@example.com', 'Lena Schmidt', make_date(1994, extract(month from now())::int, 3),
                              now() - interval '75 days');
  select referral_code into v_lena_ref from public.profiles where id = v_lena;
  -- Lena: 12 Besuche → 1 Prämie offen + Fortschritt
  for v_j in 1..12 loop
    perform pg_temp.seed_visit(v_lena, v_staff1, now() - make_interval(days => 72 - v_j * 5, hours => 2), 1);
  end loop;

  for v_i in 1..array_length(v_names, 1) loop
    v_created := now() - make_interval(days => (random() * 80)::int + 1);
    v_cust := pg_temp.seed_user(
      lower(translate(replace(v_names[v_i], ' ', '.'), 'ıöüäÖÜÄßç', 'iouaOUAsc')) || '@example.com',
      v_names[v_i],
      case when random() < 0.7 then make_date(1960 + (random() * 45)::int, 1 + (random() * 11)::int, 1 + (random() * 27)::int) end,
      v_created,
      case when v_i % 6 = 0 then v_lena_ref end);
    v_visits := (random() * 22)::int;
    for v_j in 1..v_visits loop
      v_at := v_created + (now() - v_created) * (v_j::float / (v_visits + 1))
              + make_interval(hours => 7 + (random() * 11)::int - extract(hour from v_created)::int);
      if v_at > now() - interval '10 minutes' then v_at := now() - interval '1 hour'; end if;
      v_staff := case when random() < 0.6 then v_staff1 else v_staff2 end;
      perform pg_temp.seed_visit(v_cust, v_staff, v_at, case when random() < 0.12 then 2 else 1 end);
    end loop;
    -- Ein Teil der freigeschalteten Prämien wurde bereits eingelöst
    for v_cr in select id, earned_at from public.customer_rewards where customer_id = v_cust and status = 'available' loop
      if random() < 0.65 then
        update public.customer_rewards set status = 'redeemed',
               redeemed_at = least(now() - interval '5 minutes', v_cr.earned_at + make_interval(days => 1 + (random() * 10)::int)),
               redeemed_by = v_staff1
         where id = v_cr.id;
        update public.loyalty_cards set rewards_redeemed = rewards_redeemed + 1 where customer_id = v_cust;
      end if;
    end loop;
  end loop;

  -- Ein gesperrtes Beispielkonto
  update public.profiles set is_blocked = true, blocked_at = now() - interval '3 days',
         blocked_reason = 'Verdacht auf Mehrfachkonto (Test)'
   where email = 'can.ozturk@example.com';

  insert into public.audit_log (actor_id, actor_role, action, target_type, target_id, details)
  values (v_admin, 'admin', 'system.seeded', 'system', null, jsonb_build_object('note', 'Testdaten eingespielt'));
end $$;
