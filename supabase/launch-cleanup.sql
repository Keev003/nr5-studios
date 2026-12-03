-- =============================================================================
-- Nr5 Studios – launch cleanup (run ONCE in Supabase → SQL Editor)
--
-- Deletes the test data so the live site only holds real data:
--   • every booking made so far (all were tests) + their email queue
--   • the example weekly hours and AJ's example Christmas vacation
--   • the three test logins (shmoky@ / aj@ / admin@nr5studios.test)
-- Keeps: services ("Velg tjeneste"), cancellation terms, the artists' profiles
-- (name, photo, text) and every real login, e.g. the admin you created.
-- Also gives AJ his new styles/description and drops the placeholder consent form.
--
-- STEP 1 – optional preview. Run only the three SELECTs below to see what goes.
-- STEP 2 – run the whole file. It is all-or-nothing: if anything fails, nothing changes.
-- Deleted rows cannot be restored.
-- =============================================================================

-- STEP 1 (preview)
-- select reference, customer_name, customer_email, starts_at, status from public.bookings order by created_at;
-- select email, created_at from auth.users order by created_at;
-- select (select count(*) from public.artist_availability) as weekly_hours, (select count(*) from public.availability_exceptions) as days_off;

-- STEP 2 (cleanup)
begin;

-- Test bookings (their notifications are deleted with them).
delete from public.bookings;

-- Example working hours and days off – each artist enters real ones under Tilgjengelighet.
delete from public.availability_exceptions;
delete from public.artist_availability;

-- Test logins. The artists stay; they just have no login until the admin adds one
-- (Dashboard → Studio → Legg til person, same name as the artist, e.g. «Shmoky»).
delete from auth.identities
where user_id in (select id from auth.users where email in ('shmoky@nr5studios.test', 'aj@nr5studios.test', 'admin@nr5studios.test'));
delete from auth.users
where email in ('shmoky@nr5studios.test', 'aj@nr5studios.test', 'admin@nr5studios.test');

-- AJ's styles and description, matching his gallery.
update public.artists
set specialties = array['Script', 'Lettering', 'Black & grey'],
    bio = 'AJ er spesialist på script og lettering – fra håndskrift og små sitater langs ryggraden til store, kraftige bokstaver over rygg og underarm. Jobber også med detaljerte motiver i sort og grått, og hjelper deg å finne skrift, størrelse og plassering som passer akkurat deg.',
    bio_en = 'AJ specialises in script and lettering – from handwriting and small quotes along the spine to big, bold letters across the back and forearm. Also does detailed black-and-grey pieces, and helps you find the font, size and placement that suit you.'
where slug = 'aj';

-- No placeholder consent form: an empty link tells under-18s the studio emails it.
alter table public.studio_settings alter column guardian_consent_form_url set default '';
update public.studio_settings
set guardian_consent_form_url = ''
where guardian_consent_form_url = '/samtykkeskjema-placeholder.pdf';

commit;

-- Afterwards: Storage → reference-images → select all → Delete, to remove the
-- reference pictures uploaded with the test bookings.
