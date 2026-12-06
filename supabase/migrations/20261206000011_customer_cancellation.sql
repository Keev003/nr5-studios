-- =============================================================================
-- Customers cancel their own appointment from a link in their email.
--
-- Every booking gets a secret, unguessable cancel_token. The link
-- /avbestill/<token> shows the appointment and what cancelling costs now, using
-- the studio's tiered terms (free / late_cancellation_percent / 100 %). If a fee
-- applies, the customer must accept it explicitly before the booking is cancelled.
-- The fee is recorded on the booking; the studio invoices it manually.
-- =============================================================================

alter table public.bookings
  add column cancel_token uuid not null default gen_random_uuid(),
  add column cancelled_by_customer boolean not null default false,
  add column cancellation_fee_percent integer check (cancellation_fee_percent between 0 and 100);

create unique index bookings_cancel_token_key on public.bookings (cancel_token);

-- Percent of the agreed price a cancellation at p_now costs (0 for free services).
create or replace function public.cancellation_fee_percent(p_starts_at timestamptz, p_price_nok integer, p_now timestamptz default now())
returns integer
language sql stable security definer set search_path = public
as $$
  select case
    when coalesce(p_price_nok, 0) = 0 then 0
    when p_starts_at - p_now >= make_interval(hours => s.cancellation_deadline_hours) then 0
    when p_starts_at - p_now >= make_interval(hours => s.late_cancellation_hours) then s.late_cancellation_percent
    else 100
  end
  from studio_settings s
$$;

-- What the cancel page shows. Only non-sensitive details, and only to whoever holds the token.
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
  v_pct := public.cancellation_fee_percent(b.starts_at, b.price_nok);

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

-- Cancels the booking. A fee must be accepted (p_accept_fee) – it is recalculated here,
-- so a page left open past a deadline cannot cancel at the old, lower price.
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

  v_pct := public.cancellation_fee_percent(b.starts_at, b.price_nok);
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

revoke execute on function public.cancellation_fee_percent(timestamptz, integer, timestamptz) from public;
grant execute on function public.cancellation_fee_percent(timestamptz, integer, timestamptz) to authenticated;
revoke execute on function public.get_booking_for_cancellation(uuid) from public;
grant execute on function public.get_booking_for_cancellation(uuid) to anon, authenticated;
revoke execute on function public.cancel_booking_by_customer(uuid, boolean) from public;
grant execute on function public.cancel_booking_by_customer(uuid, boolean) to anon, authenticated;
