-- AthleteNet schema. Run in the Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'athlete'
    check (role in ('athlete', 'scout', 'club')),
  position text default 'SF',
  height_cm integer default 205,
  weight_kg integer default 98,
  wingspan_cm integer default 215,
  passport text default 'EU (Latvia) / USA',
  status text default 'OPEN TO CONTRACT OFFERS',
  ppg numeric(4,1) default 21.4,
  rpg numeric(4,1) default 8.7,
  apg numeric(4,1) default 3.2,
  spg numeric(4,1) default 1.8,
  fg_pct numeric(4,1) default 54.2,
  team text,
  country text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists full_name text,
  add column if not exists role text not null default 'athlete',
  add column if not exists position text default 'SF',
  add column if not exists height_cm integer default 205,
  add column if not exists weight_kg integer default 98,
  add column if not exists wingspan_cm integer default 215,
  add column if not exists passport text default 'EU (Latvia) / USA',
  add column if not exists status text default 'OPEN TO CONTRACT OFFERS',
  add column if not exists ppg numeric(4,1) default 21.4,
  add column if not exists rpg numeric(4,1) default 8.7,
  add column if not exists apg numeric(4,1) default 3.2,
  add column if not exists spg numeric(4,1) default 1.8,
  add column if not exists fg_pct numeric(4,1) default 54.2,
  add column if not exists team text,
  add column if not exists country text,
  add column if not exists is_verified boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

alter table public.profiles
  drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('athlete', 'scout', 'club'));

alter table public.profiles enable row level security;
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can update own profile except role" on public.profiles;
revoke insert, update, delete on public.profiles from public, anon, authenticated;
grant select on public.profiles to anon, authenticated;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete set null,
  category text not null default 'game_film',
  content text not null,
  video_url text,
  applauds integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.posts
  add column if not exists category text not null default 'game_film',
  add column if not exists video_url text,
  add column if not exists applauds integer not null default 0;

do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'posts'
      and column_name = 'tag'
  ) then
    execute $sql$
      update public.posts
      set category = coalesce(nullif(category, 'game_film'), tag)
    $sql$;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'posts'
      and column_name = 'likes_count'
  ) then
    execute $sql$
      update public.posts
      set applauds = coalesce(applauds, likes_count, 0)
    $sql$;
  end if;
end
$migration$;

alter table public.posts enable row level security;
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select using (true);
drop policy if exists "Authenticated users can create posts" on public.posts;
create policy "Authenticated users can create posts"
  on public.posts for insert with check (auth.uid() = author_id);
drop policy if exists "Authors can update own posts" on public.posts;
create policy "Authors can update own posts"
  on public.posts for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);
drop policy if exists "Authors can delete own posts" on public.posts;
create policy "Authors can delete own posts"
  on public.posts for delete using (auth.uid() = author_id);

create table if not exists public.tryouts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles (id) on delete set null,
  club_name text not null,
  league text not null,
  location text not null,
  position_needed text not null,
  passport_req text not null,
  deadline text not null,
  salary_tier text not null,
  created_at timestamptz not null default now()
);

alter table public.tryouts
  add column if not exists creator_id uuid references public.profiles (id) on delete set null,
  add column if not exists club_name text,
  add column if not exists league text,
  add column if not exists location text,
  add column if not exists position_needed text,
  add column if not exists passport_req text,
  add column if not exists deadline text,
  add column if not exists salary_tier text,
  add column if not exists created_at timestamptz not null default now();

do $migration$
declare
  legacy_column text;
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tryouts'
      and column_name = 'created_by'
  ) then
    execute 'update public.tryouts set creator_id = coalesce(creator_id, created_by)';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tryouts'
      and column_name = 'position'
  ) then
    execute 'update public.tryouts set position_needed = coalesce(position_needed, position)';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tryouts'
      and column_name = 'event_date'
  ) then
    execute 'update public.tryouts set deadline = coalesce(deadline, event_date::text)';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tryouts'
      and column_name = 'compensation_tier'
  ) then
    execute 'update public.tryouts set salary_tier = coalesce(salary_tier, compensation_tier)';
  end if;

  foreach legacy_column in array array['title', 'position', 'age_range', 'event_date', 'spots_left', 'compensation_tier'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'tryouts'
        and column_name = legacy_column
    ) then
      execute format(
        'alter table public.tryouts alter column %I drop not null',
        legacy_column
      );
    end if;
  end loop;
end
$migration$;

update public.tryouts
set club_name = coalesce(club_name, 'Independent'),
    league = coalesce(league, 'International'),
    location = coalesce(location, 'TBD'),
    position_needed = coalesce(position_needed, 'All positions'),
    passport_req = coalesce(passport_req, 'Open International'),
    deadline = coalesce(deadline, 'TBD'),
    salary_tier = coalesce(salary_tier, 'Standard');

alter table public.tryouts
  alter column club_name set not null,
  alter column league set not null,
  alter column location set not null,
  alter column position_needed set not null,
  alter column passport_req set not null,
  alter column deadline set not null,
  alter column salary_tier set not null;

alter table public.tryouts enable row level security;
drop policy if exists "Tryouts are viewable by everyone" on public.tryouts;
create policy "Tryouts are viewable by everyone"
  on public.tryouts for select using (true);
drop policy if exists "Recruiters can create tryouts" on public.tryouts;
create policy "Recruiters can create tryouts"
  on public.tryouts for insert
  with check (
    auth.uid() = creator_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );
drop policy if exists "Recruiters can update own tryouts" on public.tryouts;
create policy "Recruiters can update own tryouts"
  on public.tryouts for update
  using (
    auth.uid() = creator_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  )
  with check (
    auth.uid() = creator_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );
drop policy if exists "Recruiters can delete own tryouts" on public.tryouts;
create policy "Recruiters can delete own tryouts"
  on public.tryouts for delete
  using (
    auth.uid() = creator_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );

create table if not exists public.tryout_applications (
  id uuid primary key default gen_random_uuid(),
  tryout_id uuid not null references public.tryouts (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'invited', 'declined')),
  created_at timestamptz not null default now(),
  unique (tryout_id, athlete_id)
);

alter table public.tryout_applications enable row level security;
create index if not exists tryout_applications_tryout_status_idx
  on public.tryout_applications (tryout_id, status);
drop policy if exists "Participants can read tryout applications" on public.tryout_applications;
create policy "Participants can read tryout applications"
  on public.tryout_applications for select
  using (
    auth.uid() = athlete_id
    or exists (
      select 1 from public.tryouts
      where id = tryout_id and creator_id = auth.uid()
    )
  );
drop policy if exists "Athletes can apply to tryouts" on public.tryout_applications;
create policy "Athletes can apply to tryouts"
  on public.tryout_applications for insert
  with check (
    auth.uid() = athlete_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'athlete'
    )
  );
drop policy if exists "Recruiters can update applications for own tryouts" on public.tryout_applications;
create policy "Recruiters can update applications for own tryouts"
  on public.tryout_applications for update
  using (
    exists (
      select 1 from public.tryouts
      where id = tryout_id and creator_id = auth.uid()
    )
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  )
  with check (
    exists (
      select 1 from public.tryouts
      where id = tryout_id and creator_id = auth.uid()
    )
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );

create table if not exists public.shortlists (
  id uuid primary key default gen_random_uuid(),
  scout_id uuid not null references public.profiles (id) on delete cascade,
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  stage text not null default 'watching'
    check (stage in ('watching', 'reviewed', 'invited')),
  private_note text not null default '',
  created_at timestamptz not null default now(),
  unique (scout_id, athlete_id)
);

alter table public.shortlists enable row level security;
create index if not exists shortlists_scout_stage_idx
  on public.shortlists (scout_id, stage);
drop policy if exists "Recruiters can read own shortlists" on public.shortlists;
drop policy if exists "Recruiters can create own shortlists" on public.shortlists;
drop policy if exists "Recruiters can update own shortlists" on public.shortlists;
drop policy if exists "Recruiters can delete own shortlists" on public.shortlists;
drop policy if exists "Scouts can read own shortlists" on public.shortlists;
drop policy if exists "Scouts can create own shortlists" on public.shortlists;
drop policy if exists "Scouts can update own shortlists" on public.shortlists;
drop policy if exists "Scouts can delete own shortlists" on public.shortlists;

create policy "Scouts can read own shortlists"
  on public.shortlists for select
  using (
    auth.uid() = scout_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );
create policy "Scouts can create own shortlists"
  on public.shortlists for insert
  with check (
    auth.uid() = scout_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
    and exists (
      select 1 from public.profiles
      where id = athlete_id and role = 'athlete'
    )
  );
create policy "Scouts can update own shortlists"
  on public.shortlists for update
  using (
    auth.uid() = scout_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  )
  with check (
    auth.uid() = scout_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );
create policy "Scouts can delete own shortlists"
  on public.shortlists for delete
  using (
    auth.uid() = scout_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('scout', 'club')
    )
  );

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  attachment_type text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages
  add column if not exists content text,
  add column if not exists is_read boolean not null default false;

do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages'
      and column_name = 'body'
  ) then
    execute 'update public.messages set content = coalesce(content, body)';
    execute 'alter table public.messages alter column body drop not null';
  end if;
end
$migration$;

update public.messages set content = coalesce(content, '');
alter table public.messages alter column content set not null;
alter table public.messages enable row level security;
drop policy if exists "Users can read their own messages" on public.messages;
drop policy if exists "Users can send messages" on public.messages;
drop policy if exists "Participants can read own messages" on public.messages;
drop policy if exists "Participants can send messages" on public.messages;
drop policy if exists "Participants can update own messages" on public.messages;
drop policy if exists "Participants can delete own messages" on public.messages;

create policy "Participants can read own messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);
create policy "Participants can send messages"
  on public.messages for insert
  with check (auth.uid() = sender_id);
create policy "Participants can update own messages"
  on public.messages for update
  using (auth.uid() = sender_id or auth.uid() = receiver_id)
  with check (auth.uid() = sender_id or auth.uid() = receiver_id);
create policy "Participants can delete own messages"
  on public.messages for delete
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_role text;
  assigned_role text;
begin
  raw_role := lower(coalesce(new.raw_app_meta_data ->> 'role', 'athlete'));
  assigned_role := case raw_role
    when 'scout' then 'scout'
    when 'club' then 'club'
    else 'athlete'
  end;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', 'AthleteNet User'),
    assigned_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

notify pgrst, 'reload schema';
