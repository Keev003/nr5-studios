-- =============================================================================
-- Customer address is required when booking.
-- Existing bookings keep null (the columns are nullable); create_booking now
-- requires street address, postal code and city. Drop the old signature first
-- so the API never sees two overloads.
-- =============================================================================

alter table public.bookings
  add column customer_address     text check (char_length(customer_address) <= 150),
  add column customer_postal_code text check (char_length(customer_postal_code) <= 10),
  add column customer_city        text check (char_length(customer_city) <= 100);

drop function public.create_booking(uuid, uuid, timestamptz, text, text, text, date, text, text, text, boolean, text, text, text);

create or replace function public.create_booking(
  p_artist_id               uuid,
  p_service_id              uuid,
  p_starts_at               timestamptz,
  p_customer_name           text,
  p_customer_email          text,
  p_customer_phone          text,
  p_customer_date_of_birth  date,
  p_tattoo_placement        text,
  p_tattoo_description      text,
  p_reference_image_path    text,
  p_policy_accepted         boolean,
  p_policy_version          text,
  p_website                 text default null,
  p_language                text default 'nb',
  p_customer_address        text default null,
  p_customer_postal_code    text default null,
  p_customer_city           text default null
)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  s            studio_settings;
  v_artist     artists;
  v_service    services;
  v_ends_at    timestamptz;
  v_local_date date;
  v_age        integer;
  v_minor      boolean := false;
  v_status     booking_status;
  v_reference  text;
  v_email      text := lower(trim(p_customer_email));
  v_phone      text := trim(p_customer_phone);
  v_language   text := case when p_language = 'en' then 'en' else 'nb' end;
  v_alphabet   constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if coalesce(trim(p_website), '') <> '' then
    raise exception 'spam' using errcode = 'P0001';
  end if;

  select * into s from studio_settings;
  if not coalesce(p_policy_accepted, false) or p_policy_version is distinct from s.policy_version then
    raise exception 'policy' using errcode = 'P0001';
  end if;

  if char_length(trim(coalesce(p_customer_name, ''))) not between 2 and 100
     or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or v_phone !~ '^\+?[0-9 -]+$'
     or char_length(regexp_replace(v_phone, '\D', '', 'g')) not between 8 and 15
     or p_customer_date_of_birth is null
     or p_customer_date_of_birth < date '1900-01-01'
     or p_customer_date_of_birth > (now() at time zone 'Europe/Oslo')::date
     or char_length(trim(coalesce(p_customer_address, ''))) not between 3 and 150
     or trim(coalesce(p_customer_postal_code, '')) !~ '^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$'
     or char_length(trim(coalesce(p_customer_city, ''))) not between 2 and 100
     or char_length(trim(coalesce(p_tattoo_placement, ''))) not between 2 and 100
     or char_length(trim(coalesce(p_tattoo_description, ''))) not between 10 and 2000 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  select * into v_artist from artists where id = p_artist_id and active;
  select * into v_service from services where id = p_service_id and active;
  if v_artist.id is null or v_service.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  if p_reference_image_path is not null then
    if p_reference_image_path !~ '^uploads/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
       or not exists (select 1 from storage.objects where bucket_id = 'reference-images' and name = p_reference_image_path)
       or exists (select 1 from bookings where reference_image_path = p_reference_image_path) then
      raise exception 'invalid' using errcode = 'P0001';
    end if;
  end if;

  if (select count(*) from bookings where lower(customer_email) = v_email and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from bookings where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_artist_id::text, 0));

  v_ends_at := p_starts_at + make_interval(mins => v_service.duration_minutes);
  if not public.is_slot_available(p_artist_id, p_starts_at, v_ends_at) then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;

  v_local_date := (p_starts_at at time zone 'Europe/Oslo')::date;
  v_age := extract(year from age(v_local_date, p_customer_date_of_birth))::integer;
  if v_age < s.minimum_age then
    if s.minor_policy = 'reject' then
      raise exception 'minor_not_permitted' using errcode = 'P0001';
    end if;
    v_minor := true;
  end if;
  v_status := case when v_minor then 'pending' else 'confirmed' end;

  loop
    v_reference := 'NR5-' || (
      select string_agg(substr(v_alphabet, 1 + (get_byte(b, i) % length(v_alphabet)), 1), '')
      from (select extensions.gen_random_bytes(6) as b) r, generate_series(0, 5) as i
    );
    exit when not exists (select 1 from bookings where booking_reference = v_reference);
  end loop;

  begin
    insert into bookings (
      booking_reference, artist_id, service_id, service_name, price_nok,
      customer_name, customer_email, customer_phone, customer_date_of_birth,
      customer_address, customer_postal_code, customer_city,
      tattoo_placement, tattoo_description, reference_image_path,
      starts_at, ends_at, status, requires_guardian_consent,
      cancellation_policy_accepted_at, cancellation_policy_version, language
    ) values (
      v_reference, v_artist.id, v_service.id, v_service.name, v_service.price_nok,
      trim(p_customer_name), v_email, v_phone, p_customer_date_of_birth,
      trim(p_customer_address), trim(p_customer_postal_code), trim(p_customer_city),
      trim(p_tattoo_placement), trim(p_tattoo_description), p_reference_image_path,
      p_starts_at, v_ends_at, v_status, v_minor,
      now(), p_policy_version, v_language
    );
  exception when exclusion_violation then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end;

  return jsonb_build_object(
    'reference', v_reference,
    'status', v_status,
    'requiresGuardianConsent', v_minor,
    'artistName', v_artist.name,
    'serviceName', v_service.name,
    'priceNok', v_service.price_nok,
    'startsAt', p_starts_at,
    'endsAt', v_ends_at
  );
end;
$$;

revoke execute on function public.create_booking(uuid, uuid, timestamptz, text, text, text, date, text, text, text, boolean, text, text, text, text, text, text) from public;
grant execute on function public.create_booking(uuid, uuid, timestamptz, text, text, text, date, text, text, text, boolean, text, text, text, text, text, text) to anon, authenticated;
