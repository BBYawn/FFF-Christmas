-- Migration: admin can choose the next color as a backup, plus an admin "roll all" for roll-offs.
-- Safe to run on a live database (run 002_chooser.sql first if you haven't).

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

grant execute on function public.admin_roll_all(uuid) to anon, authenticated;
