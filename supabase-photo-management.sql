-- Photo library for the public academy website.
-- Website photos are public; admission photos remain in the private bucket.

create table if not exists public.website_photos (
  id text primary key check (id ~ '^[a-z0-9-]{1,80}$'),
  title text not null check (length(trim(title)) between 1 and 120),
  category text not null check (category in ('Brand', 'Cricket', 'Swimming', 'Rifle Shooting', 'Skating')),
  alt_text text not null default '',
  image_url text not null,
  storage_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists website_photos_active_sort_idx
  on public.website_photos (is_active, sort_order);

alter table public.website_photos enable row level security;

drop policy if exists "public read active website photos" on public.website_photos;
create policy "public read active website photos"
on public.website_photos for select
to anon, authenticated
using (is_active);

drop policy if exists "admin read all website photos" on public.website_photos;
create policy "admin read all website photos"
on public.website_photos for select
to authenticated
using (((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com');

drop policy if exists "admin insert website photos" on public.website_photos;
create policy "admin insert website photos"
on public.website_photos for insert
to authenticated
with check (((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com');

drop policy if exists "admin update website photos" on public.website_photos;
create policy "admin update website photos"
on public.website_photos for update
to authenticated
using (((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com')
with check (((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com');

drop policy if exists "admin delete website photos" on public.website_photos;
create policy "admin delete website photos"
on public.website_photos for delete
to authenticated
using (((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com');

grant select on public.website_photos to anon, authenticated;
grant insert, update, delete on public.website_photos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'website-photos',
  'website-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read website photo objects" on storage.objects;
create policy "public read website photo objects"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'website-photos');

drop policy if exists "admin upload website photo objects" on storage.objects;
create policy "admin upload website photo objects"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'website-photos'
  and name ~ '^[a-z0-9-]{1,80}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
  and ((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com'
);

drop policy if exists "admin delete website photo objects" on storage.objects;
create policy "admin delete website photo objects"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'website-photos'
  and ((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com'
);

insert into public.website_photos (id, title, category, alt_text, image_url, sort_order)
values
  ('academy-logo', 'Academy logo', 'Brand', 'Maa Anusuiya Sports Complex logo', '/images/IMG_20260613_230344_654.webp', 0),
  ('sport-card-cricket', 'Cricket program photo', 'Cricket', 'Cricket training', '/images/cricket.1.jpg', 10),
  ('sport-card-swimming', 'Swimming program photo', 'Swimming', 'Swimming pool training', 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=640&q=65', 20),
  ('sport-card-rifle-shooting', 'Rifle shooting program photo', 'Rifle Shooting', 'Rifle shooting target', '/images/2bcd6b10537c31980a06107d31c7b6a7.jpg', 30),
  ('sport-card-skating', 'Skating program photo', 'Skating', 'Skating practice', '/images/skates.jpg', 40),
  ('gallery-cricket-net-training', 'Cricket Net Training', 'Cricket', 'Cricket Net Training', '/images/cricket.1.jpg', 100),
  ('gallery-match-day-focus', 'Match Day Focus', 'Cricket', 'Match Day Focus', '/images/cricket.2.jpg', 110),
  ('gallery-bat-and-ball', 'Bat And Ball', 'Cricket', 'Bat And Ball', '/images/cricket.3.jpg', 120),
  ('gallery-turf-practice', 'Turf Practice', 'Cricket', 'Turf Practice', '/images/cricket.4.jpg', 130),
  ('gallery-team-training', 'Team Training', 'Cricket', 'Team Training', '/images/cricket.5.jpg', 140),
  ('gallery-lane-sprint', 'Lane Sprint', 'Swimming', 'Lane Sprint', '/images/sw.1.jpg', 200),
  ('gallery-competition-pace', 'Competition Pace', 'Swimming', 'Competition Pace', '/images/sw.2.jpg', 210),
  ('gallery-pool-training', 'Pool Training', 'Swimming', 'Pool Training', '/images/sw.3.jpg', 220),
  ('gallery-stroke-control', 'Stroke Control', 'Swimming', 'Stroke Control', '/images/sw.4.jpg', 230),
  ('gallery-endurance-session', 'Endurance Session', 'Swimming', 'Endurance Session', '/images/sw.5.jpg', 240),
  ('gallery-target-focus', 'Target Focus', 'Rifle Shooting', 'Target Focus', '/images/rifle-shooting.1.jpg', 300),
  ('gallery-precision-line', 'Precision Line', 'Rifle Shooting', 'Precision Line', '/images/rifle-shooting.2.jpg', 310),
  ('gallery-focus-session', 'Focus Session', 'Rifle Shooting', 'Focus Session', '/images/rifle-shooting.3.jpg', 320),
  ('gallery-calm-aim', 'Calm Aim', 'Rifle Shooting', 'Calm Aim', '/images/rifle-shooting.4.jpg', 330),
  ('gallery-range-discipline', 'Range Discipline', 'Rifle Shooting', 'Range Discipline', '/images/rifle-shooting.5.jpg', 340),
  ('gallery-skating-practice', 'Skating Practice', 'Skating', 'Skating Practice', '/images/skates.1.jpg', 400),
  ('gallery-track-balance', 'Track Balance', 'Skating', 'Track Balance', '/images/skates.2.jpg', 410),
  ('gallery-skating-gear', 'Skating Gear', 'Skating', 'Skating Gear', '/images/skates.3.jpg', 420),
  ('gallery-speed-drill', 'Speed Drill', 'Skating', 'Speed Drill', '/images/skates.4.jpg', 430),
  ('gallery-agility-run', 'Agility Run', 'Skating', 'Agility Run', '/images/skates.5.jpg', 440)
on conflict (id) do nothing;

