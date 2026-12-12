-- FFF Christmas: database schema.
-- Run this in the Supabase SQL editor, then run seed.sql.
-- WARNING: re-running this file drops and recreates every table (all data is wiped).

create extension if not exists pgcrypto with schema extensions;

drop view if exists public.public_users;
drop table if exists public.pick_order, public.bids, public.sessions, public.game_state, public.users, public.colors cascade;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.colors (
  id          serial primary key,
  name        text not null unique,
  hex         text not null,
  sort_order  int  not null default 0,
  picked      boolean not null default false
);

create table public.users (
  id             serial primary key,
  name           text not null unique,
  color_id       int unique references public.colors (id) on delete set null,
  is_admin       boolean not null default false,
  password_hash  text
);

create table public.sessions (
  token       uuid primary key default gen_random_uuid(),
  user_id     int not null references public.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table public.bids (
  user_id   int not null references public.users (id) on delete cascade,
  color_id  int not null references public.colors (id) on delete cascade,
  points    int not null check (points >= 0),
  primary key (user_id, color_id)
);

create table public.game_state (
  id                int primary key default 1 check (id = 1),
  phase             text not null default 'bidding'
                    check (phase in ('bidding', 'waiting', 'picking', 'finished')),
  current_color_id  int references public.colors (id) on delete set null,
  -- Owner of the last finished color; they choose the next color (the admin can too, as a backup).
  chooser_user_id   int references public.users (id) on delete set null,
  turn_index        int not null default 0,
  budget            int not null default 100,
  updated_at        timestamptz not null default now()
);

insert into public.game_state default values;

-- One row per participant for the color currently being picked.
-- sort_key starts as [-points]; each tie-break roll appends -roll, so ordering
-- by sort_key (arrays compare element by element) yields the pick order.
create table public.pick_order (
  color_id      int not null references public.colors (id) on delete cascade,
  user_id       int not null references public.users (id) on delete cascade,
  points        int not null,
  sort_key      int[] not null,
  pending_roll  int,
  last_roll     int,
  roll_count    int not null default 0,
  roll_round    int not null default 0,
  primary key (color_id, user_id)
);

create view public.public_users as
  select id, name, color_id, is_admin from public.users;

-- ---------------------------------------------------------------------------
-- Row level security: clients may only read public tables; all writes go
-- through the security definer functions below.
-- ---------------------------------------------------------------------------

alter table public.colors     enable row level security;
alter table public.users      enable row level security;
alter table public.sessions   enable row level security;
alter table public.bids       enable row level security;
alter table public.game_state enable row level security;
alter table public.pick_order enable row level security;

create policy "Public read colors"     on public.colors     for select to anon, authenticated using (true);
create policy "Public read game_state" on public.game_state for select to anon, authenticated using (true);
create policy "Public read pick_order" on public.pick_order for select to anon, authenticated using (true);

revoke all on public.users, public.sessions, public.bids from anon, authenticated;
revoke insert, update, delete, truncate on public.colors, public.game_state, public.pick_order from anon, authenticated;
grant select on public.colors, public.game_state, public.pick_order, public.public_users to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

create or replace function public._session_user(p_token uuid)
returns public.users
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.users;
begin
  select usr.* into u
  from public.sessions s
  join public.users usr on usr.id = s.user_id
  where s.token = p_token;

  if not found then
    raise exception 'Invalid session. Please log in again.';
  end if;
  return u;
end;
$$;

create or replace function public._require_admin(p_token uuid)
returns public.users
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.users;
begin
  u := public._session_user(p_token);
  if not u.is_admin then
    raise exception 'Only the admin can do that.';
  end if;
  return u;
end;
$$;

-- Number of users sharing the sort_key of the current turn (>1 means an unresolved tie).
create or replace function public._current_group_size(g public.game_state)
returns int
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_key  int[];
  v_size int;
begin
  select sort_key into v_key
  from public.pick_order
  where color_id = g.current_color_id
  order by sort_key, user_id
  offset g.turn_index limit 1;

  if v_key is null then
    return 0;
  end if;

  select count(*) into v_size
  from public.pick_order
  where color_id = g.current_color_id and sort_key = v_key;
  return v_size;
end;
$$;

-- ---------------------------------------------------------------------------
-- Auth
-- ---------------------------------------------------------------------------

create or replace function public.login_status(p_user_id int)
returns boolean
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select password_hash into v_hash from public.users where id = p_user_id;
  if not found then
    raise exception 'Unknown user.';
  end if;
  return v_hash is not null;
end;
$$;

create or replace function public.set_password(p_user_id int, p_password text)
returns uuid
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_token uuid;
begin
  if p_password is null or length(p_password) < 4 then
    raise exception 'Password must be at least 4 characters.';
  end if;

  update public.users
  set password_hash = crypt(p_password, gen_salt('bf'))
  where id = p_user_id and password_hash is null;

  if not found then
    raise exception 'A password is already set for this user.';
  end if;

  insert into public.sessions (user_id) values (p_user_id) returning token into v_token;
  return v_token;
end;
$$;

create or replace function public.login(p_user_id int, p_password text)
returns uuid
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_hash  text;
  v_token uuid;
begin
  select password_hash into v_hash from public.users where id = p_user_id;
  if v_hash is null then
    raise exception 'No password set for this user yet.';
  end if;
  if crypt(p_password, v_hash) <> v_hash then
    raise exception 'Wrong password.';
  end if;

  insert into public.sessions (user_id) values (p_user_id) returning token into v_token;
  return v_token;
end;
$$;

create or replace function public.whoami(p_token uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.users;
begin
  u := public._session_user(p_token);
  return jsonb_build_object('id', u.id, 'name', u.name, 'color_id', u.color_id, 'is_admin', u.is_admin);
end;
$$;

-- ---------------------------------------------------------------------------
-- Bidding
-- ---------------------------------------------------------------------------

create or replace function public.get_my_bids(p_token uuid)
returns jsonb
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.users;
begin
  u := public._session_user(p_token);
  return coalesce(
    (select jsonb_agg(jsonb_build_object('color_id', b.color_id, 'points', b.points))
     from public.bids b where b.user_id = u.id),
    '[]'::jsonb
  );
end;
$$;

-- p_bids: [{ "color_id": 1, "points": 20 }, ...]
create or replace function public.save_bids(p_token uuid, p_bids jsonb)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u       public.users;
  g       public.game_state;
  v_total int;
  v_bad   int;
begin
  u := public._session_user(p_token);
  select * into g from public.game_state where id = 1;

  if g.phase <> 'bidding' then
    raise exception 'Bidding is closed.';
  end if;
  if jsonb_typeof(p_bids) <> 'array' then
    raise exception 'Invalid bids.';
  end if;

  with b as (
    select (e ->> 'color_id')::int as color_id, (e ->> 'points')::int as points
    from jsonb_array_elements(p_bids) e
  )
  select
    coalesce(sum(b.points), 0),
    count(*) filter (
      where b.points is null or b.points < 0
        or b.color_id is not distinct from u.color_id
        or not exists (select 1 from public.colors c where c.id = b.color_id)
    )
  into v_total, v_bad
  from b;

  if v_bad > 0 then
    raise exception 'Invalid bid: points must be 0 or more, and you cannot bid on your own color.';
  end if;
  if v_total > g.budget then
    raise exception 'You only have % points to spend.', g.budget;
  end if;

  delete from public.bids where user_id = u.id;

  insert into public.bids (user_id, color_id, points)
  select u.id, (e ->> 'color_id')::int, sum((e ->> 'points')::int)
  from jsonb_array_elements(p_bids) e
  group by (e ->> 'color_id')::int
  having sum((e ->> 'points')::int) > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- Round flow
-- ---------------------------------------------------------------------------

-- Builds the pick order for a color and switches to the picking phase.
create or replace function public._begin_color(p_color_id int)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
begin
  delete from public.pick_order where true;

  insert into public.pick_order (color_id, user_id, points, sort_key)
  select p_color_id, usr.id, coalesce(b.points, 0), array[-coalesce(b.points, 0)]
  from public.users usr
  left join public.bids b on b.user_id = usr.id and b.color_id = p_color_id
  where usr.color_id is distinct from p_color_id;

  update public.game_state
  set phase = 'picking', current_color_id = p_color_id, chooser_user_id = null, turn_index = 0, updated_at = now()
  where id = 1;
end;
$$;

-- Locks bids and starts the first round with a random color.
create or replace function public.lock_bidding(p_token uuid)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  g       public.game_state;
  v_color int;
begin
  perform public._require_admin(p_token);
  select * into g from public.game_state where id = 1 for update;
  if g.phase <> 'bidding' then
    raise exception 'Bidding is not open.';
  end if;

  select id into v_color from public.colors where not picked order by random() limit 1;
  if v_color is null then
    raise exception 'There are no colors left to pick.';
  end if;

  perform public._begin_color(v_color);
end;
$$;

-- The owner of the last finished color chooses the next one; the admin can choose as a backup.
create or replace function public.start_color(p_token uuid, p_color_id int)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u public.users;
  g public.game_state;
  c public.colors;
begin
  u := public._session_user(p_token);
  select * into g from public.game_state where id = 1 for update;
  if g.phase <> 'waiting' then
    raise exception 'You can only choose a color from the waiting screen.';
  end if;
  if not u.is_admin and u.id is distinct from g.chooser_user_id then
    raise exception 'It''s not your turn to choose the next color.';
  end if;

  select * into c from public.colors where id = p_color_id;
  if not found then
    raise exception 'Unknown color.';
  end if;
  if c.picked then
    raise exception '% has already been picked.', c.name;
  end if;

  perform public._begin_color(p_color_id);
end;
$$;

create or replace function public.next_turn(p_token uuid)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  g       public.game_state;
  v_count int;
begin
  perform public._require_admin(p_token);
  select * into g from public.game_state where id = 1 for update;
  if g.phase <> 'picking' then
    raise exception 'Picking is not in progress.';
  end if;
  if public._current_group_size(g) > 1 then
    raise exception 'The roll-off has to finish first.';
  end if;

  select count(*) into v_count from public.pick_order where color_id = g.current_color_id;

  if g.turn_index + 1 < v_count then
    update public.game_state set turn_index = turn_index + 1, updated_at = now() where id = 1;
  else
    update public.colors set picked = true where id = g.current_color_id;
    delete from public.pick_order where true;
    update public.game_state
    set phase = case when exists (select 1 from public.colors where not picked) then 'waiting' else 'finished' end,
        chooser_user_id = (select usr.id from public.users usr where usr.color_id = g.current_color_id),
        current_color_id = null,
        turn_index = 0,
        updated_at = now()
    where id = 1;
  end if;
end;
$$;

create or replace function public.reset_game(p_token uuid)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  g public.game_state;
begin
  perform public._require_admin(p_token);
  select * into g from public.game_state where id = 1 for update;
  if g.phase = 'bidding' then
    raise exception 'Bidding is already open.';
  end if;

  delete from public.pick_order where true;
  delete from public.bids where true;
  update public.colors set picked = false where picked;
  update public.game_state
  set phase = 'bidding', current_color_id = null, chooser_user_id = null, turn_index = 0, updated_at = now()
  where id = 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tie-break rolls
-- ---------------------------------------------------------------------------

create or replace function public.roll_d20(p_token uuid)
returns int
language plpgsql security definer set search_path = public, extensions
as $$
declare
  u          public.users;
  g          public.game_state;
  v_key      int[];
  v_size     int;
  v_row      public.pick_order;
  v_roll     int;
  v_unrolled int;
begin
  u := public._session_user(p_token);
  -- Lock the game row so simultaneous rolls are processed one at a time.
  select * into g from public.game_state where id = 1 for update;
  if g.phase <> 'picking' then
    raise exception 'There is nothing to roll for right now.';
  end if;

  select sort_key into v_key
  from public.pick_order
  where color_id = g.current_color_id
  order by sort_key, user_id
  offset g.turn_index limit 1;

  select count(*) into v_size
  from public.pick_order
  where color_id = g.current_color_id and sort_key = v_key;

  if v_size < 2 then
    raise exception 'There is no tie to roll for.';
  end if;

  select * into v_row
  from public.pick_order
  where color_id = g.current_color_id and user_id = u.id and sort_key = v_key;

  if not found then
    raise exception 'You are not part of this roll-off.';
  end if;
  if v_row.pending_roll is not null then
    raise exception 'You already rolled this round.';
  end if;

  v_roll := 1 + floor(random() * 20)::int;

  update public.pick_order
  set pending_roll = v_roll, last_roll = v_roll, roll_count = roll_count + 1
  where color_id = g.current_color_id and user_id = u.id;

  select count(*) into v_unrolled
  from public.pick_order
  where color_id = g.current_color_id and sort_key = v_key and pending_roll is null;

  if v_unrolled = 0 then
    update public.pick_order
    set sort_key = sort_key || (-pending_roll), pending_roll = null, roll_round = roll_round + 1
    where color_id = g.current_color_id and sort_key = v_key;
  end if;

  update public.game_state set updated_at = now() where id = 1;
  return v_roll;
end;
$$;

-- Admin testing shortcut: rolls for everyone in the current roll-off who hasn't rolled yet.
create or replace function public.admin_roll_all(p_token uuid)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
declare
  g     public.game_state;
  v_key int[];
begin
  perform public._require_admin(p_token);
  select * into g from public.game_state where id = 1 for update;
  if g.phase <> 'picking' then
    raise exception 'There is nothing to roll for right now.';
  end if;

  select sort_key into v_key
  from public.pick_order
  where color_id = g.current_color_id
  order by sort_key, user_id
  offset g.turn_index limit 1;

  if (select count(*) from public.pick_order where color_id = g.current_color_id and sort_key = v_key) < 2 then
    raise exception 'There is no tie to roll for.';
  end if;

  update public.pick_order p
  set pending_roll = r.roll, last_roll = r.roll, roll_count = p.roll_count + 1
  from (
    select user_id, 1 + floor(random() * 20)::int as roll
    from public.pick_order
    where color_id = g.current_color_id and sort_key = v_key and pending_roll is null
  ) r
  where p.color_id = g.current_color_id and p.user_id = r.user_id;

  update public.pick_order
  set sort_key = sort_key || (-pending_roll), pending_roll = null, roll_round = roll_round + 1
  where color_id = g.current_color_id and sort_key = v_key;

  update public.game_state set updated_at = now() where id = 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function permissions
-- ---------------------------------------------------------------------------

revoke all on function public._session_user(uuid)              from public, anon, authenticated;
revoke all on function public._require_admin(uuid)             from public, anon, authenticated;
revoke all on function public._current_group_size(public.game_state) from public, anon, authenticated;
revoke all on function public._begin_color(int)                from public, anon, authenticated;

grant execute on function public.login_status(int)        to anon, authenticated;
grant execute on function public.set_password(int, text)  to anon, authenticated;
grant execute on function public.login(int, text)         to anon, authenticated;
grant execute on function public.whoami(uuid)             to anon, authenticated;
grant execute on function public.get_my_bids(uuid)        to anon, authenticated;
grant execute on function public.save_bids(uuid, jsonb)   to anon, authenticated;
grant execute on function public.lock_bidding(uuid)       to anon, authenticated;
grant execute on function public.start_color(uuid, int)   to anon, authenticated;
grant execute on function public.next_turn(uuid)          to anon, authenticated;
grant execute on function public.reset_game(uuid)         to anon, authenticated;
grant execute on function public.roll_d20(uuid)           to anon, authenticated;
grant execute on function public.admin_roll_all(uuid)     to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime (bids are deliberately not published)
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.game_state, public.pick_order, public.colors;
