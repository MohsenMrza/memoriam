-- Memoriam: memorial pages, permissions and photo storage.

create table public.memorials (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  headstone_text text not null default '' check (char_length(headstone_text) <= 200),
  born text not null default '' check (char_length(born) <= 40),
  died text not null default '' check (char_length(died) <= 40),
  photo_path text,
  cemetery text not null default '' check (char_length(cemetery) <= 160),
  section text not null default '' check (char_length(section) <= 40),
  plot text not null default '' check (char_length(plot) <= 40),
  lot text not null default '' check (char_length(lot) <= 40),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  sections jsonb not null default '[]' check (jsonb_typeof(sections) = 'array' and pg_column_size(sections) <= 200000),
  gallery jsonb not null default '[]' check (jsonb_typeof(gallery) = 'array' and jsonb_array_length(gallery) <= 30),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger memorials_touch before update on public.memorials
  for each row execute function public.touch_updated_at();

-- Who can do what: anyone reads published pages; only the creator changes a page.
alter table public.memorials enable row level security;

create policy "read published or own" on public.memorials for select
  using (published or owner_id = auth.uid());
create policy "create own" on public.memorials for insert to authenticated
  with check (owner_id = auth.uid());
create policy "update own" on public.memorials for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "delete own" on public.memorials for delete to authenticated
  using (owner_id = auth.uid());

grant select on public.memorials to anon, authenticated;
grant insert, update, delete on public.memorials to authenticated;

-- Photos: each user writes only inside a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memorial-photos', 'memorial-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'memorial-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "see own photos" on storage.objects for select to authenticated
  using (bucket_id = 'memorial-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'memorial-photos' and (storage.foldername(name))[1] = auth.uid()::text);
