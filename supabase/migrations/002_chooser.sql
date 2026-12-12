-- Migration for databases created before the "owner chooses the next color" rule.
-- Safe to run on a live database: keeps users, passwords, and bids.
-- (Fresh installs only need schema.sql, which already includes this.)

alter table public.game_state
  add column if not exists chooser_user_id int references public.users (id) on delete set null;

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

revoke all on function public._begin_color(int) from public, anon, authenticated;
