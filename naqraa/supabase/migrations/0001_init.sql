-- Naqraa — skema awal
-- Jalankan dengan `supabase db push` atau tempel ke SQL Editor Supabase.
-- Semua tabel milik pengguna dilindungi Row Level Security (RLS):
-- pengguna hanya dapat membaca/mengubah baris yang owner_id = auth.uid().

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helper: updated_at otomatis
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 dengan auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- brand_kits
-- ---------------------------------------------------------------------------
create table public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  logo_asset_id uuid,
  primary_color text not null default '#FF5A36',
  secondary_color text not null default '#14213D',
  font_family text not null default 'Plus Jakarta Sans',
  watermark_asset_id uuid,
  watermark_position text not null default 'bottom-right'
    check (watermark_position in ('top-left','top-right','bottom-left','bottom-right','center')),
  watermark_opacity numeric(3,2) not null default 0.6 check (watermark_opacity between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- projects + project_settings
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  status text not null default 'draft'
    check (status in ('draft','ideation','scripting','visual','audio','editing','rendering','done')),
  aspect_ratio text not null default '9:16' check (aspect_ratio in ('9:16','16:9','1:1','4:5')),
  thumbnail_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc);

create table public.project_settings (
  project_id uuid primary key references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  topic text not null,
  goal text not null,
  audience text not null,
  language text not null,
  platform text not null,
  target_duration_sec integer not null check (target_duration_sec between 5 and 600),
  tone text not null,
  visual_style text not null,
  brand_kit_id uuid references public.brand_kits (id) on delete set null,
  fps integer not null default 30 check (fps in (24, 25, 30, 60)),
  ideas jsonb not null default '[]'::jsonb,       -- ide yang dihasilkan/disimpan
  selected_idea jsonb,
  audio jsonb not null default '{}'::jsonb,       -- musik latar, volume suara & musik
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- generated_assets & scene_assets (file di Storage, metadata di sini)
-- ---------------------------------------------------------------------------
create table public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  kind text not null check (kind in ('image','audio','video','subtitle','other')),
  source text not null check (source in ('upload','ai','render','system')),
  provider text,                -- nama adapter bila source = 'ai'
  prompt text,
  name text not null default '',  -- nama file asli
  storage_path text not null,   -- path di bucket, BUKAN blob
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width integer,
  height integer,
  duration_ms integer,
  created_at timestamptz not null default now()
);
create index generated_assets_project_idx on public.generated_assets (project_id, created_at desc);

alter table public.brand_kits
  add constraint brand_kits_logo_fk foreign key (logo_asset_id) references public.generated_assets (id) on delete set null,
  add constraint brand_kits_watermark_fk foreign key (watermark_asset_id) references public.generated_assets (id) on delete set null;

create table public.scenes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  position integer not null,
  title text not null default '',
  narration text not null default '',
  on_screen_text text not null default '',
  visual_description text not null default '',
  visual_prompt text not null default '',
  duration_ms integer not null default 5000 check (duration_ms between 500 and 120000),
  transition_in text not null default 'fade',
  transition_out text not null default 'fade',
  camera_notes text not null default '',
  motion jsonb not null default '{}'::jsonb,   -- layer, transform, animasi, pan/zoom
  generated_by text,                            -- 'anthropic' | 'openai' | 'demo' | null (manual)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index scenes_project_position_idx on public.scenes (project_id, position);

create table public.scene_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  scene_id uuid not null references public.scenes (id) on delete cascade,
  asset_id uuid not null references public.generated_assets (id) on delete cascade,
  role text not null default 'background' check (role in ('background','overlay','logo')),
  unique (scene_id, role),
  fit text not null default 'cover' check (fit in ('cover','contain')),
  focal_x numeric(4,3) not null default 0.5 check (focal_x between 0 and 1),
  focal_y numeric(4,3) not null default 0.5 check (focal_y between 0 and 1),
  crop jsonb,                    -- {x,y,width,height} dalam fraksi 0..1
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- voiceovers & subtitle_tracks
-- ---------------------------------------------------------------------------
create table public.voiceovers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  scene_id uuid not null references public.scenes (id) on delete cascade,
  asset_id uuid references public.generated_assets (id) on delete set null,
  source text not null check (source in ('tts','upload')),
  unique (scene_id),
  provider text,
  voice_id text,
  speed numeric(3,2) not null default 1.0 check (speed between 0.5 and 2.0),
  volume numeric(3,2) not null default 1.0 check (volume between 0 and 1),
  status text not null default 'ready' check (status in ('pending','ready','failed')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subtitle_tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  language text not null,
  timing_source text not null check (timing_source in ('estimated','transcribed','manual')),
  unique (project_id),
  cues jsonb not null default '[]'::jsonb,   -- [{id,startMs,endMs,text,highlights[]}]
  style jsonb not null default '{}'::jsonb,  -- font, ukuran, warna, outline, posisi, animasi
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- render_jobs
-- ---------------------------------------------------------------------------
create table public.render_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','rendering','succeeded','failed','cancelled')),
  progress numeric(4,3) not null default 0 check (progress between 0 and 1),
  settings jsonb not null,                   -- rasio, resolusi, fps, kualitas, watermark
  output_asset_id uuid references public.generated_assets (id) on delete set null,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index render_jobs_project_idx on public.render_jobs (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','brand_kits','projects','project_settings','scenes','voiceovers','subtitle_tracks','render_jobs']
  loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
create policy "profiles: baca milik sendiri" on public.profiles for select using (id = auth.uid());
create policy "profiles: ubah milik sendiri" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['brand_kits','projects','project_settings','generated_assets','scenes','scene_assets','voiceovers','subtitle_tracks','render_jobs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: pemilik" on public.%I for all using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t, t);
  end loop;
end $$;

-- Relasi ke proyek harus milik pemilik yang sama (mencegah menyisipkan baris ke proyek orang lain).
create or replace function public.assert_project_owner()
returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.projects p where p.id = new.project_id and p.owner_id = new.owner_id) then
    raise exception 'project tidak ditemukan atau bukan milik pengguna';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['project_settings','scenes','subtitle_tracks','render_jobs']
  loop
    execute format('create trigger %I_project_owner before insert or update on public.%I for each row execute function public.assert_project_owner()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: bucket privat per pengguna. Path wajib diawali "<user_id>/".
-- Akses file dari klien melalui signed URL yang dibuat server.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('naqraa-assets', 'naqraa-assets', false, 524288000)
on conflict (id) do nothing;

create policy "assets: baca milik sendiri" on storage.objects for select
  using (bucket_id = 'naqraa-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets: unggah milik sendiri" on storage.objects for insert
  with check (bucket_id = 'naqraa-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets: ubah milik sendiri" on storage.objects for update
  using (bucket_id = 'naqraa-assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets: hapus milik sendiri" on storage.objects for delete
  using (bucket_id = 'naqraa-assets' and (storage.foldername(name))[1] = auth.uid()::text);
