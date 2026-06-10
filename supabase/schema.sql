create extension if not exists pgcrypto;

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  phase text not null default 'lobby' check (phase in ('lobby', 'picking', 'revealing', 'results', 'finished')),
  current_round integer not null default 1 check (current_round >= 1),
  max_rounds integer not null default 4 check (max_rounds >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.picks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  round integer not null check (round >= 1),
  country_name text not null,
  country_code text not null,
  country_group text not null,
  created_at timestamptz not null default now(),
  constraint picks_one_per_player_round unique (room_id, player_id, round)
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  round integer not null check (round >= 1),
  country_name text not null,
  country_code text not null,
  country_group text not null,
  winner_player_id uuid not null references public.players(id) on delete cascade,
  participant_player_ids uuid[] not null,
  created_at timestamptz not null default now(),
  constraint results_one_per_country_round unique (room_id, round, country_code)
);

create index if not exists players_room_id_idx on public.players(room_id);
create index if not exists picks_room_round_idx on public.picks(room_id, round);
create index if not exists picks_player_round_idx on public.picks(player_id, round);
create index if not exists results_room_round_idx on public.results(room_id, round);
create index if not exists results_winner_player_id_idx on public.results(winner_player_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_rooms_updated_at on public.rooms;
create trigger set_rooms_updated_at
before update on public.rooms
for each row
execute function public.set_updated_at();

alter table public.rooms disable row level security;
alter table public.players disable row level security;
alter table public.picks disable row level security;
alter table public.results disable row level security;

alter table public.rooms replica identity full;
alter table public.players replica identity full;
alter table public.picks replica identity full;
alter table public.results replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.rooms;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.players;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.picks;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.results;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
