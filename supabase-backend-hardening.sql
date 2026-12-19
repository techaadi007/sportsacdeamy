-- Safe, repeatable backend hardening for the existing Maa Anusuiya project.
-- Run this file against the configured Supabase project before deploying the frontend.

-- Anonymous visitors may check which slots are taken. They must not receive
-- authenticated access to customer names and phone numbers.
drop policy if exists "public read cricket booking slots" on public.cricket_bookings;
create policy "public read cricket booking slots"
on public.cricket_bookings for select
to anon
using (true);

-- Public website forms are submitted without an authenticated user session.
drop policy if exists "public insert admissions" on public.admissions;
create policy "public insert admissions"
on public.admissions for insert
to anon
with check (
  length(trim(full_name)) between 2 and 120
  and phone ~ '^[0-9+() -]{7,20}$'
  and age between 5 and 65
  and gender in ('Male', 'Female', 'Other')
  and sport in ('Cricket', 'Swimming', 'Rifle Shooting', 'Skating')
  and photo_name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
  and (email is null or email = '' or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$')
);

drop policy if exists "public insert cricket bookings" on public.cricket_bookings;
create policy "public insert cricket bookings"
on public.cricket_bookings for insert
to anon
with check (
  booking_date >= current_date
  and length(trim(name)) between 2 and 120
  and phone ~ '^[0-9+() -]{7,20}$'
  and slot_id ~ '^[0-9]+-[0-9]+$'
  and length(trim(slot_label)) between 8 and 40
);

drop policy if exists "public insert contact messages" on public.contact_messages;
create policy "public insert contact messages"
on public.contact_messages for insert
to anon
with check (
  length(trim(name)) between 2 and 120
  and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  and length(trim(message)) between 3 and 2000
);

-- Admission photos contain personal information. Keep the bucket private and
-- let anonymous visitors upload only image files; only the admin can view them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'admission-photos',
  'admission-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public upload admission photos" on storage.objects;
create policy "public upload admission photos"
on storage.objects for insert
to anon
with check (
  bucket_id = 'admission-photos'
  and name ~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
);

drop policy if exists "admin read admission photos" on storage.objects;
create policy "admin read admission photos"
on storage.objects for select
to authenticated
using (
  bucket_id = 'admission-photos'
  and ((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com'
);

drop policy if exists "admin delete admission photos" on storage.objects;
create policy "admin delete admission photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'admission-photos'
  and ((select auth.jwt()) ->> 'email') = 'maaanusiyasportscomplex007@gmail.com'
);

