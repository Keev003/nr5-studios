-- =============================================================================
-- Nr5 Studios – seed data (LOCAL DEVELOPMENT AND TESTS ONLY – never run on the live database)
-- No real customer data. Safe to run more than once.
--
-- TEST USERS (only for this demo project – change or delete before launch):
--   shmoky@nr5studios.test   Nr5-9QxK7YJ4fdrA   (artist)
--   aj@nr5studios.test       Nr5-7Xial5qIoBID   (artist)
--   admin@nr5studios.test    Nr5-VN3qsb4Ljx1M   (admin)
-- =============================================================================

update public.profiles set role = 'admin' where email = 'shmoky@nr5studios.test';

-- Studio settings (placeholder business rules – editable later)
insert into public.studio_settings (id, policy_version, cancellation_deadline_hours, late_cancellation_hours, late_cancellation_percent)
values (true, '2026-11-04', 48, 24, 50)
on conflict (id) do nothing;

-- Services. Names/descriptions in English by design; prices are placeholders.
insert into public.services (id, slug, name, description, price_nok, duration_minutes, duration_label, sort_order) values
  ('b0000000-0000-4000-8000-000000000001', 'consultation', 'Consultation',
   'Free consultation to discuss your tattoo idea, placement, size and design.', 0, 30, null, 1),
  ('b0000000-0000-4000-8000-000000000002', 'small-piece', 'Small Piece',
   'Up to roughly 10cm. Lettering, small symbols etc.', 1500, 120, '1–2 timer', 2),
  ('b0000000-0000-4000-8000-000000000003', 'half-day', 'Half Day',
   'Four hours. Medium piece.', 4000, 240, null, 3),
  ('b0000000-0000-4000-8000-000000000004', 'full-day', 'Full Day',
   'Six hours. Large scale and multi-session project.', 6000, 360, null, 4)
on conflict (id) do nothing;

-- Staff accounts (the on_auth_user_created trigger creates their profiles)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token
) values (
  '00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
  'shmoky@nr5studios.test', extensions.crypt('Nr5-9QxK7YJ4fdrA', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"],"studio_role":"artist"}', '{"full_name":"Shmoky"}', now(), now(),
  '', '', '', '', '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
  '{"sub":"a0000000-0000-4000-8000-000000000001","email":"shmoky@nr5studios.test","email_verified":true}', 'email', now(), now(), now()
) on conflict do nothing;
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token
) values (
  '00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
  'aj@nr5studios.test', extensions.crypt('Nr5-7Xial5qIoBID', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"],"studio_role":"artist"}', '{"full_name":"AJ"}', now(), now(),
  '', '', '', '', '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002',
  '{"sub":"a0000000-0000-4000-8000-000000000002","email":"aj@nr5studios.test","email_verified":true}', 'email', now(), now(), now()
) on conflict do nothing;
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, reauthentication_token, phone_change, phone_change_token
) values (
  '00000000-0000-0000-0000-000000000000', 'a0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
  'admin@nr5studios.test', extensions.crypt('Nr5-VN3qsb4Ljx1M', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"],"studio_role":"admin"}', '{"full_name":"Studio Admin"}', now(), now(),
  '', '', '', '', '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003',
  '{"sub":"a0000000-0000-4000-8000-000000000003","email":"admin@nr5studios.test","email_verified":true}', 'email', now(), now(), now()
) on conflict do nothing;

-- Artists, linked to their accounts
insert into public.artists (id, profile_id, slug, name, bio, bio_en, image_url, specialties, buffer_minutes, sort_order) values
  ('6f1c2c1e-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'shmoky', 'Shmoky',
   'Shmoky jobber med fine line, script og realisme – fra tynne, presise linjer og personlig lettering til detaljerte motiver med dybde og myke skygger. Tar seg god tid til å finne riktig størrelse og plassering, så tatoveringen ser like skarp ut om mange år.',
   'Shmoky works in fine line, script and realism – from thin, precise lines and personal lettering to detailed pieces with depth and soft shading. Takes the time to find the right size and placement, so your tattoo stays just as sharp for years to come.',
   '/artists/shmoky.jpg',
   array['Fine line', 'Script', 'Realism'], 30, 1),
  ('6f1c2c1e-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'aj', 'AJ',
   'AJ er spesialist på script og lettering – fra håndskrift og små sitater langs ryggraden til store, kraftige bokstaver over rygg og underarm. Jobber også med detaljerte motiver i sort og grått, og hjelper deg å finne skrift, størrelse og plassering som passer akkurat deg.',
   'AJ specialises in script and lettering – from handwriting and small quotes along the spine to big, bold letters across the back and forearm. Also does detailed black-and-grey pieces, and helps you find the font, size and placement that suit you.',
   '/artists/aj.jpg',
   array['Script', 'Lettering', 'Black & grey'], 15, 2)
on conflict (id) do nothing;

-- Weekly hours (examples from the brief – editable in the dashboard)
insert into public.artist_availability (artist_id, day_of_week, start_time, end_time)
select v.* from (values
  ('6f1c2c1e-0000-4000-8000-000000000001'::uuid, 1::smallint, '10:00'::time, '17:00'::time),
  ('6f1c2c1e-0000-4000-8000-000000000001', 2, '12:00', '19:00'),
  ('6f1c2c1e-0000-4000-8000-000000000001', 4, '10:00', '17:00'),
  ('6f1c2c1e-0000-4000-8000-000000000001', 5, '10:00', '16:00'),
  ('6f1c2c1e-0000-4000-8000-000000000002', 2, '10:00', '18:00'),
  ('6f1c2c1e-0000-4000-8000-000000000002', 3, '10:00', '18:00'),
  ('6f1c2c1e-0000-4000-8000-000000000002', 4, '12:00', '20:00'),
  ('6f1c2c1e-0000-4000-8000-000000000002', 6, '11:00', '16:00')
) as v(artist_id, day_of_week, start_time, end_time)
where not exists (select 1 from public.artist_availability);

-- Example vacation for AJ in the Christmas week
insert into public.availability_exceptions (artist_id, date, is_available, reason)
select '6f1c2c1e-0000-4000-8000-000000000002', d::date, false, 'Juleferie'
from generate_series(date '2026-12-21', date '2026-12-27', interval '1 day') as d
where not exists (select 1 from public.availability_exceptions);

-- Gallery photos that ship with the website (same rows as migration 012, which ran before the artists existed here).
insert into public.portfolio_items (artist_id, image_path, thumb_path, alt_nb, alt_en, sort_order)
select a.id, v.image_path, v.thumb_path, v.alt_nb, v.alt_en, v.sort_order
from (values
  ('shmoky', '/gallery/shmoky/01.jpg', '/gallery/shmoky/01-thumb.jpg', 'Haier, surfebrett med bølge og hibiskus på underarmen', 'Sharks, a surfboard with a wave and hibiscus on the forearm', 1),
  ('shmoky', '/gallery/shmoky/02.jpg', '/gallery/shmoky/02-thumb.jpg', 'Hannya-maske i sort med røde detaljer på leggen', 'Black hannya mask with red details on the calf', 2),
  ('shmoky', '/gallery/shmoky/03.jpg', '/gallery/shmoky/03-thumb.jpg', 'Bevinget engel med anatomiske detaljer på baksiden av overarmen', 'Winged angel with anatomical detail on the back of the upper arm', 3),
  ('shmoky', '/gallery/shmoky/04.jpg', '/gallery/shmoky/04-thumb.jpg', 'Røde sommerfugler og svarte ranker langs armen', 'Red butterflies and black vines along the arm', 4),
  ('shmoky', '/gallery/shmoky/05.jpg', '/gallery/shmoky/05-thumb.jpg', 'Rose og kors i realisme på hånden', 'Realistic rose and cross on the hand', 5),
  ('shmoky', '/gallery/shmoky/06.jpg', '/gallery/shmoky/06-thumb.jpg', 'Hodeskalle med peoner på låret', 'Skull with peonies on the thigh', 6),
  ('shmoky', '/gallery/shmoky/07.jpg', '/gallery/shmoky/07-thumb.jpg', 'Script: «Preserve your Humanity» på armen', 'Script: "Preserve your Humanity" on the arm', 7),
  ('shmoky', '/gallery/shmoky/08.jpg', '/gallery/shmoky/08-thumb.jpg', 'Fine line-tall «11:11» på håndleddet', 'Fine-line numbers "11:11" on the wrist', 8),
  ('shmoky', '/gallery/shmoky/09.jpg', '/gallery/shmoky/09-thumb.jpg', 'Rev i røyk og skyer på leggen', 'Fox in smoke and clouds on the calf', 9),
  ('shmoky', '/gallery/shmoky/10.jpg', '/gallery/shmoky/10-thumb.jpg', 'Navn i script, sommerfugl og stjerner på hånden', 'Name in script, a butterfly and stars on the hand', 10),
  ('shmoky', '/gallery/shmoky/11.jpg', '/gallery/shmoky/11-thumb.jpg', 'Smilende halvmåne med røde dråper', 'Grinning crescent moon with red drips', 11),
  ('shmoky', '/gallery/shmoky/12.jpg', '/gallery/shmoky/12-thumb.jpg', 'Fine line-blomster og ranker på underarmen', 'Fine-line flowers and vines on the forearm', 12),
  ('shmoky', '/gallery/shmoky/13.jpg', '/gallery/shmoky/13-thumb.jpg', 'Script: «Carti» på armen', 'Script: "Carti" on the arm', 13),
  ('shmoky', '/gallery/shmoky/14.jpg', '/gallery/shmoky/14-thumb.jpg', 'Script: «Godspeed» på underarmen', 'Script: "Godspeed" on the forearm', 14),
  ('shmoky', '/gallery/shmoky/15.jpg', '/gallery/shmoky/15-thumb.jpg', 'Kors med rosenkrans i sort og grått på underarmen', 'Black-and-grey cross with rosary on the forearm', 15),
  ('shmoky', '/gallery/shmoky/16.jpg', '/gallery/shmoky/16-thumb.jpg', 'Tegneseriefigur med pengesekk i realisme på underarmen', 'Realistic cartoon character with a money bag on the forearm', 16),
  ('shmoky', '/gallery/shmoky/17.jpg', '/gallery/shmoky/17-thumb.jpg', 'Liljer og datoer i fine line på underarmen', 'Fine-line lilies and dates on the forearm', 17),
  ('shmoky', '/gallery/shmoky/18.jpg', '/gallery/shmoky/18-thumb.jpg', 'Tegneseriefigur med pengesekk, sett fra siden', 'Cartoon character with a money bag, side view', 18),
  ('shmoky', '/gallery/shmoky/19.jpg', '/gallery/shmoky/19-thumb.jpg', 'Ornamentale torner og script på armene', 'Ornamental thorns and script on the arms', 19),
  ('shmoky', '/gallery/shmoky/20.jpg', '/gallery/shmoky/20-thumb.jpg', 'Script: «Worldwide» på overarmen', 'Script: "Worldwide" on the upper arm', 20),
  ('aj', '/gallery/aj/01.jpg', '/gallery/aj/01-thumb.jpg', 'Dato i romertall rundt underarmen', 'Date in Roman numerals around the forearm', 1),
  ('aj', '/gallery/aj/02.jpg', '/gallery/aj/02-thumb.jpg', '«Godspeed» i rød outline med svart script over, på underarmen', '"Godspeed" in red outline with black script on top, on the forearm', 2),
  ('aj', '/gallery/aj/03.jpg', '/gallery/aj/03-thumb.jpg', 'Ornamentale initialer i lettering på låret, rett etter timen', 'Ornamental lettered initials on the thigh, fresh after the session', 3),
  ('aj', '/gallery/aj/04.jpg', '/gallery/aj/04-thumb.jpg', 'Familietatovering med tekst, årstall og kirsebærblomster på underarmen', 'Family tattoo with text, years and cherry blossoms on the forearm', 4),
  ('aj', '/gallery/aj/05.jpg', '/gallery/aj/05-thumb.jpg', 'Liten fine line-rose bak øret', 'Small fine-line rose behind the ear', 5),
  ('aj', '/gallery/aj/06.jpg', '/gallery/aj/06-thumb.jpg', 'Fallende engel med vinger over skulderbladet', 'Falling angel with wings across the shoulder blade', 6),
  ('aj', '/gallery/aj/07.jpg', '/gallery/aj/07-thumb.jpg', 'Script: «That’s life» langs underarmen', 'Script: "That’s life" along the forearm', 7),
  ('aj', '/gallery/aj/08.jpg', '/gallery/aj/08-thumb.jpg', 'Script: «Love Life» over øvre del av ryggen', 'Script: "Love Life" across the upper back', 8),
  ('aj', '/gallery/aj/09.jpg', '/gallery/aj/09-thumb.jpg', 'Stor blackletter-lettering på underarmen', 'Large blackletter lettering on the forearm', 9),
  ('aj', '/gallery/aj/10.jpg', '/gallery/aj/10-thumb.jpg', 'Sol med spiral i dotwork mellom skulderbladene', 'Dotwork sun with a spiral between the shoulder blades', 10),
  ('aj', '/gallery/aj/11.jpg', '/gallery/aj/11-thumb.jpg', 'Delt portrett i sort og grått på armen', 'Split portrait in black and grey on the arm', 11),
  ('aj', '/gallery/aj/12.jpg', '/gallery/aj/12-thumb.jpg', 'Script: «Resilience» i rødt og svart på underarmen', 'Script: "Resilience" in red and black on the forearm', 12),
  ('aj', '/gallery/aj/13.jpg', '/gallery/aj/13-thumb.jpg', 'Håndskrevet «Yes you can.» på håndleddet, kopiert fra en lapp', 'Handwritten "Yes you can." on the wrist, copied from a note', 13),
  ('aj', '/gallery/aj/14.jpg', '/gallery/aj/14-thumb.jpg', 'Script langs ryggraden: «live a life you will remember»', 'Script along the spine: "live a life you will remember"', 14),
  ('aj', '/gallery/aj/15.jpg', '/gallery/aj/15-thumb.jpg', 'Pengesekk i sort og grått med rød tekst på underarmen', 'Black-and-grey money bag with red lettering on the forearm', 15),
  ('aj', '/gallery/aj/16.jpg', '/gallery/aj/16-thumb.jpg', 'Fallende engel over skulderbladet, sett fra en annen vinkel', 'Falling angel across the shoulder blade, another angle', 16),
  ('aj', '/gallery/aj/17.jpg', '/gallery/aj/17-thumb.jpg', 'Script: «Nemini crede» på ankelen', 'Script: "Nemini crede" on the ankle', 17)
) as v(slug, image_path, thumb_path, alt_nb, alt_en, sort_order)
join public.artists a on a.slug = v.slug
where not exists (select 1 from public.portfolio_items p where p.artist_id = a.id);

-- Every artist starts with the studio's prices as their own (same as migration 013, which ran before the artists existed here).
insert into public.artist_service_prices (artist_id, service_id, price_nok)
select a.id, s.id, s.price_nok from public.artists a cross join public.services s
on conflict do nothing;
