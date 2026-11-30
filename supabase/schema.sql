-- OneClick Content — Supabase schema
-- Run in Supabase Dashboard → SQL Editor

-- users (mirrors auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free','creator','pro','agency')),
  stripe_customer_id text,
  generations_used int not null default 0,
  period_reset_date date not null default (current_date + interval '1 month')
);

-- brand kits
create table if not exists public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users on delete cascade,
  name text not null,
  audience text,
  voice text,
  banned_words text,
  default_hashtags text,
  created_at timestamptz not null default now()
);

-- projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users on delete cascade,
  brand_kit_id uuid references public.brand_kits on delete set null,
  source_type text not null check (source_type in ('url','youtube','text')),
  source_input text not null,
  tone text not null,
  platforms jsonb not null,
  days int not null,
  created_at timestamptz not null default now()
);

-- posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  day int not null,
  platform text not null,
  copy text not null,
  hashtags jsonb not null default '[]',
  image_idea text,
  post_time text,
  is_favorite boolean not null default false,
  sort_index int not null default 0
);

alter table public.users enable row level security;
alter table public.brand_kits enable row level security;
alter table public.projects enable row level security;
alter table public.posts enable row level security;

create policy "own user row" on public.users for select using (auth.uid() = id);
create policy "own brand kits" on public.brand_kits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own projects" on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own posts" on public.posts for all
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));

-- Auto-create users row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
