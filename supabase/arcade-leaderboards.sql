-- Add three independent boards. Existing One More Orbit data is untouched.
begin;
create table if not exists orbit_private.arcade_scores (
 game text not null check (game in ('greedy-bubble','blind-dive','switchyard')),
 player uuid not null,
 nickname text not null check (nickname ~ '^[A-Za-z0-9_]{1,16}$'),
 points integer not null check (points > 0),
 achieved timestamptz not null default clock_timestamp(),
 primary key(game, player)
);
alter table orbit_private.arcade_scores enable row level security;
revoke all on orbit_private.arcade_scores from public, anon, authenticated;

create or replace function public.arcade_top(p_game text)
returns table(nickname text, points integer)
language sql stable security definer set search_path = '' as $$
 select s.nickname, s.points from orbit_private.arcade_scores s
 where s.game=p_game order by s.points desc, s.achieved, s.player limit 10
$$;

create or replace function public.arcade_submit(
 p_game text, p_player uuid, p_name text, p_points integer, p_progress integer
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
 -- Progress is level, depth in metres or routed trains. These are sanity checks only.
 if p_player is null or p_name is null or p_name !~ '^[A-Za-z0-9_]{1,16}$'
 or p_points is null or p_points < 1 or p_progress is null or p_progress < 0
 or (case p_game
   when 'greedy-bubble' then p_progress < 1 or p_points > 100000::bigint*p_progress
   when 'blind-dive' then p_points > 50000+500::bigint*p_progress
   when 'switchyard' then p_points%10 <> 0 or p_points not between 100::bigint*p_progress and 250::bigint*p_progress
   else true end)
 then raise exception 'Invalid run' using errcode='22023';
 end if;
 lock table orbit_private.arcade_scores in share row exclusive mode;
 if exists (select 1 from orbit_private.arcade_scores where game=p_game and player=p_player and points>=p_points)
 or (select count(*) from orbit_private.arcade_scores where game=p_game and points>=p_points)>=10
 then return false;
 end if;
 insert into orbit_private.arcade_scores(game,player,nickname,points)
 values(p_game,p_player,p_name,p_points)
 on conflict(game,player) do update set nickname=excluded.nickname, points=excluded.points, achieved=excluded.achieved;
 delete from orbit_private.arcade_scores where game=p_game and player in (
   select player from orbit_private.arcade_scores where game=p_game order by points desc, achieved, player offset 10
 );
 return true;
end;
$$;
revoke all on function public.arcade_top(text), public.arcade_submit(text,uuid,text,integer,integer) from public, anon, authenticated;
grant execute on function public.arcade_top(text), public.arcade_submit(text,uuid,text,integer,integer) to anon;
notify pgrst, 'reload schema';
commit;
select count(*) as ranked_players from orbit_private.arcade_scores;
