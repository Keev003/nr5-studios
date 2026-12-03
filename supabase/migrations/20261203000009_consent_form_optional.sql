-- The placeholder consent-form PDF is gone. An empty link now means
-- "the studio emails the form"; staff add a real link under Dashboard → Studio.
alter table public.studio_settings alter column guardian_consent_form_url set default '';

update public.studio_settings
set guardian_consent_form_url = ''
where guardian_consent_form_url = '/samtykkeskjema-placeholder.pdf';
