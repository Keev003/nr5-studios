-- =============================================================================
-- 1) Each artist sets their own prices.
--    artist_service_prices holds one price per artist and service. Every existing
--    artist starts with today's prices (Shmoky's). A service an artist has no price
--    for uses the studio's standard price (services.price_nok), which is also the
--    starting point for new artists. Artists edit only their own prices; the
--    services themselves (name, description, duration) are now admin-only.
-- 2) Every booking is a request (pending) until the artist accepts it.
-- 3) Declining a request needs a reason; it is emailed to the customer.
-- =============================================================================

create table public.artist_service_prices (
  artist_id  uuid not null references public.artists (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  price_nok  integer not null check (price_nok between 0 and 1000000),
  updated_at timestamptz not null default now(),
  primary key (artist_id, service_id)
);

alter table public.artist_service_prices enable row level security;

create policy "Anyone reads artists' prices" on public.artist_service_prices
  for select to anon, authenticated using (true);
create policy "Artists set their own prices; admins any" on public.artist_service_prices
  for insert to authenticated
  with check (artist_id = public.current_artist_id() or public.is_admin());
create policy "Artists change their own prices; admins any" on public.artist_service_prices
  for update to authenticated
  using (artist_id = public.current_artist_id() or public.is_admin())
  with check (artist_id = public.current_artist_id() or public.is_admin());
create policy "Artists remove their own prices; admins any" on public.artist_service_prices
  for delete to authenticated
  using (artist_id = public.current_artist_id() or public.is_admin());

revoke insert, update, delete, truncate on public.artist_service_prices from anon;

-- Today's prices become every existing artist's own starting point.
insert into public.artist_service_prices (artist_id, service_id, price_nok)
select a.id, s.id, s.price_nok from public.artists a cross join public.services s
on conflict do nothing;

-- Only admins define services now; artists set prices above.
drop policy "Staff manage services" on public.services;
create policy "Admins manage services" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- create_booking: the artist's own price, and always a request (pending).
-- -----------------------------------------------------------------------------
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
  v_price      integer;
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

  -- The artist's own price for this service; the studio's standard price if they have not set one.
  v_price := coalesce(
    (select price_nok from artist_service_prices where artist_id = v_artist.id and service_id = v_service.id),
    v_service.price_nok
  );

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
  -- Every booking is a request until the artist accepts it (minors also need guardian consent).
  v_status := 'pending';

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
      v_reference, v_artist.id, v_service.id, v_service.name, v_price,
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
    'priceNok', v_price,
    'startsAt', p_starts_at,
    'endsAt', v_ends_at
  );
end;
$$;


-- -----------------------------------------------------------------------------
-- Declining a request (pending → cancelled by the studio) needs a reason for the customer.
-- -----------------------------------------------------------------------------
create or replace function public.bookings_guard_update()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'pending'   and new.status in ('confirmed', 'cancelled')) or
      (old.status = 'confirmed' and new.status in ('cancelled', 'completed', 'no_show'))
    ) then
      raise exception 'Ugyldig statusendring: % → %', old.status, new.status using errcode = 'P0001';
    end if;
    if old.status = 'pending' and new.status = 'cancelled' and not new.cancelled_by_customer
       and char_length(trim(coalesce(new.cancellation_reason, ''))) < 5 then
      raise exception 'decline_reason_required' using errcode = 'P0001';
    end if;
    new.status_changed_at := now();
  end if;

  -- Under-age bookings can never be confirmed before consent is verified.
  if new.status = 'confirmed' and new.requires_guardian_consent and new.guardian_consent_verified_at is null then
    raise exception 'guardian_consent_not_verified' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Customers withdraw a request that is not accepted yet for free.
-- -----------------------------------------------------------------------------
create or replace function public.get_booking_for_cancellation(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  b        bookings;
  v_artist text;
  v_pct    integer;
  s        studio_settings;
begin
  select * into b from bookings where cancel_token = p_token;
  if b.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  select name into v_artist from artists where id = b.artist_id;
  select * into s from studio_settings;
  -- A request the artist has not accepted yet can always be withdrawn for free.
  v_pct := case when b.status = 'pending' then 0 else public.cancellation_fee_percent(b.starts_at, b.price_nok) end;

  return jsonb_build_object(
    'reference', b.booking_reference,
    'artistName', v_artist,
    'serviceName', b.service_name,
    'priceNok', b.price_nok,
    'startsAt', b.starts_at,
    'endsAt', b.ends_at,
    'status', b.status,
    'cancellable', b.status in ('pending', 'confirmed') and b.starts_at > now(),
    'feePercent', v_pct,
    'feeNok', round(b.price_nok * v_pct / 100.0)::integer,
    'freeUntilHours', s.cancellation_deadline_hours,
    'lateHours', s.late_cancellation_hours,
    'cancelledByCustomer', b.cancelled_by_customer
  );
end;
$$;

create or replace function public.cancel_booking_by_customer(p_token uuid, p_accept_fee boolean default false)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  b     bookings;
  v_pct integer;
begin
  select * into b from bookings where cancel_token = p_token for update;
  if b.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if b.status not in ('pending', 'confirmed') or b.starts_at <= now() then
    raise exception 'not_cancellable' using errcode = 'P0001';
  end if;

  -- A request the artist has not accepted yet can always be withdrawn for free.
  v_pct := case when b.status = 'pending' then 0 else public.cancellation_fee_percent(b.starts_at, b.price_nok) end;
  if v_pct > 0 and not coalesce(p_accept_fee, false) then
    raise exception 'fee_not_accepted' using errcode = 'P0001';
  end if;

  -- The status change queues the cancellation emails to customer and artist.
  update bookings
     set status = 'cancelled',
         cancelled_by_customer = true,
         cancellation_fee_percent = v_pct
   where id = b.id;

  return jsonb_build_object('feePercent', v_pct, 'feeNok', round(b.price_nok * v_pct / 100.0)::integer);
end;
$$;

