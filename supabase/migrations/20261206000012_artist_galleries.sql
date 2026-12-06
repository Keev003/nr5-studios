-- =============================================================================
-- Artist galleries, edited from the dashboard (Dashbord → Galleri).
--
-- One row per piece. image_path/thumb_path are either a path in the public
-- `portfolio` bucket (<artist_id>/<file>.jpg, uploaded from the dashboard,
-- resized and stripped of EXIF/GPS in the browser), or a site path starting
-- with '/' for the photos that shipped with the website (public/gallery).
-- Artists manage their own gallery; admins manage every gallery.
-- =============================================================================

create table public.portfolio_items (
  id          uuid primary key default gen_random_uuid(),
  artist_id   uuid not null references public.artists (id) on delete cascade,
  image_path  text not null check (char_length(image_path) between 1 and 300),
  thumb_path  text not null check (char_length(thumb_path) between 1 and 300),
  alt_nb      text not null default '' check (char_length(alt_nb) <= 200),
  alt_en      text not null default '' check (char_length(alt_en) <= 200),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);
create index portfolio_items_artist_idx on public.portfolio_items (artist_id, sort_order);

alter table public.portfolio_items enable row level security;

create policy "Anyone sees galleries of visible artists" on public.portfolio_items
  for select to anon, authenticated
  using (exists (select 1 from public.artists a where a.id = artist_id and a.active));
create policy "Staff see their own gallery; admins see all" on public.portfolio_items
  for select to authenticated
  using (artist_id = public.current_artist_id() or public.is_admin());
create policy "Staff add to their own gallery; admins to any" on public.portfolio_items
  for insert to authenticated
  with check (artist_id = public.current_artist_id() or public.is_admin());
create policy "Staff edit their own gallery; admins any" on public.portfolio_items
  for update to authenticated
  using (artist_id = public.current_artist_id() or public.is_admin())
  with check (artist_id = public.current_artist_id() or public.is_admin());
create policy "Staff remove from their own gallery; admins any" on public.portfolio_items
  for delete to authenticated
  using (artist_id = public.current_artist_id() or public.is_admin());

revoke insert, update, delete, truncate on public.portfolio_items from anon;
revoke update on public.portfolio_items from authenticated;
grant update (alt_nb, alt_en, sort_order) on public.portfolio_items to authenticated;

-- -----------------------------------------------------------------------------
-- Public bucket for gallery photos. Each artist writes only to their own folder.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Staff upload gallery photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'portfolio'
    and ((storage.foldername(name))[1] = public.current_artist_id()::text or public.is_admin())
  );

create policy "Staff delete gallery photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'portfolio'
    and ((storage.foldername(name))[1] = public.current_artist_id()::text or public.is_admin())
  );

-- -----------------------------------------------------------------------------
-- The photos that already were on the website become the first gallery rows.
-- -----------------------------------------------------------------------------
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
