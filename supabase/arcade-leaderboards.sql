-- Complete, rerunnable Supabase setup for all four games. Run as the database owner.
-- Keep orbit_private and arcade_rpc OUT of the schemas exposed by PostgREST.
-- Browsers hold public pseudonymous IDs, not authenticated identities.
begin;
create schema if not exists orbit_private;
create schema if not exists arcade_rpc;
revoke all on schema orbit_private, arcade_rpc from public, anon, authenticated;
grant usage on schema arcade_rpc to anon;

create table if not exists orbit_private.scores (
 player uuid primary key,
 nickname text not null check (nickname ~ '^[A-Za-z0-9_]{1,16}$'),
 points integer not null check (points > 0),
 achieved timestamptz not null default clock_timestamp()
);
create table if not exists orbit_private.arcade_scores (
 game text not null check (game in ('greedy-bubble','blind-dive','switchyard')),
 player uuid not null,
 nickname text not null check (nickname ~ '^[A-Za-z0-9_]{1,16}$'),
 points integer not null check (points > 0),
 achieved timestamptz not null default clock_timestamp(),
 primary key(game,player)
);
create index if not exists orbit_ranking on orbit_private.scores(points desc,achieved,player);
create index if not exists arcade_ranking on orbit_private.arcade_scores(game,points desc,achieved,player);

-- Fixed minute buckets. Keep only a short-lived source fingerprint, never a raw address.
create table if not exists orbit_private.post_limits (
 bucket timestamptz not null, game text not null, source text not null,
 hits integer not null, primary key(bucket,game,source)
);
alter table orbit_private.scores enable row level security;
alter table orbit_private.arcade_scores enable row level security;
alter table orbit_private.post_limits enable row level security;
revoke all on orbit_private.scores,orbit_private.arcade_scores,orbit_private.post_limits
 from public,anon,authenticated;

-- Shared implementation for the existing anonymous endpoints. No dynamic SQL.
create or replace function arcade_rpc.submit_score(
 p_game text,p_player uuid,p_name text,p_points integer,p_progress integer
) returns boolean language plpgsql security definer set search_path='' as $$
declare
 v_bucket timestamptz := date_trunc('minute',clock_timestamp());
 v_ip text;
 v_name text;
 v_filtered text;
begin
 if auth.uid() is not null then raise insufficient_privilege; end if;
 if p_player is null or p_name is null or octet_length(p_name)>128
    or p_points is null or p_points<1 or p_progress is null
    or (case p_game
     when 'one-more-orbit' then p_progress not between 1 and 2000
       or p_points not between 100::bigint*p_progress and least(3000000,2550::bigint*p_progress)
     when 'greedy-bubble' then p_progress not between 1 and 500
       or p_points>least(10000000,100000::bigint*p_progress)
     when 'blind-dive' then p_progress not between 0 and 100000
       or p_points>least(5000000,50000+500::bigint*p_progress)
     when 'switchyard' then p_progress not between 1 and 10000 or p_points%10<>0
       or p_points not between 100::bigint*p_progress and 250::bigint*p_progress
     else true end)
 then raise exception 'Invalid run' using errcode='22023'; end if;
 v_name:=btrim(p_name, E' \t\r\n');
 if v_name !~ '^[A-Za-z0-9_]{1,16}$' then
   raise exception 'Invalid nickname' using errcode='PT422';
 end if;
 -- Basic English blocklist, deliberately narrow to avoid matching ordinary names.
 v_filtered:=translate(lower(v_name),'013457_','oieast');
 if v_filtered ~ '(fuck|shit|cunt|nigg(er|a)|faggot|asshole|bitch|whore|^dick$|^pussy$)' then
   raise exception 'Choose another nickname' using errcode='PT422';
 end if;

 -- Forwarded addresses are advisory. A second game-wide ceiling limits bursts
 -- even when IDs or addresses vary. Only successful/valid attempts consume quota.
 v_ip:=btrim(split_part(coalesce(nullif(current_setting('request.headers',true),'')::json->>'x-forwarded-for',''),',',1));
 insert into orbit_private.post_limits as l values(v_bucket,p_game,'total',1)
 on conflict(bucket,game,source) do update set hits=l.hits+1 where l.hits<120;
 if not found then raise exception 'Try next minute' using errcode='PT429'; end if;
 insert into orbit_private.post_limits as l values(v_bucket,p_game,
   'source:'||hashtextextended(coalesce(nullif(v_ip,''),p_player::text),extract(epoch from v_bucket)::bigint)::text,1)
 on conflict(bucket,game,source) do update set hits=l.hits+1 where l.hits<6;
 if not found then raise exception 'Try next minute' using errcode='PT429'; end if;
 delete from orbit_private.post_limits where bucket<v_bucket-interval '2 minutes' and game=p_game;

 -- A single upsert preserves each best, even under simultaneous requests.
 if p_game='one-more-orbit' then
   insert into orbit_private.scores as s(player,nickname,points) values(p_player,v_name,p_points)
   on conflict(player) do update set nickname=excluded.nickname,points=excluded.points,achieved=clock_timestamp()
   where excluded.points>s.points;
 else
   insert into orbit_private.arcade_scores as s(game,player,nickname,points) values(p_game,p_player,v_name,p_points)
   on conflict(game,player) do update set nickname=excluded.nickname,points=excluded.points,achieved=clock_timestamp()
   where excluded.points>s.points;
 end if;
 return found;
end;
$$;

create or replace function arcade_rpc.top_scores(p_game text)
returns table(nickname text, points integer) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is not null then raise insufficient_privilege; end if;
 if p_game='one-more-orbit' then
   return query select s.nickname,s.points from orbit_private.scores s
     order by s.points desc,s.achieved,s.player limit 10;
 else
   return query select s.nickname,s.points from orbit_private.arcade_scores s
     where s.game=p_game order by s.points desc,s.achieved,s.player limit 10;
 end if;
end;
$$;

create or replace function public.orbit_top()
returns table(nickname text,points integer) language sql stable security invoker set search_path='' as $$
 select * from arcade_rpc.top_scores('one-more-orbit')
$$;
create or replace function public.arcade_top(p_game text)
returns table(nickname text,points integer) language sql stable security invoker set search_path='' as $$
 select * from arcade_rpc.top_scores(p_game) where p_game in ('greedy-bubble','blind-dive','switchyard')
$$;
create or replace function public.orbit_submit(p_player uuid,p_name text,p_points integer,p_transfers integer)
returns boolean language sql security invoker set search_path='' as $$
 select arcade_rpc.submit_score('one-more-orbit',p_player,p_name,p_points,p_transfers)
$$;
create or replace function public.arcade_submit(p_game text,p_player uuid,p_name text,p_points integer,p_progress integer)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_game='one-more-orbit' then raise exception 'Invalid game' using errcode='22023'; end if;
 return arcade_rpc.submit_score(p_game,p_player,p_name,p_points,p_progress);
end;
$$;
revoke all on function arcade_rpc.submit_score(text,uuid,text,integer,integer),arcade_rpc.top_scores(text),
 public.orbit_top(),public.orbit_submit(uuid,text,integer,integer),
 public.arcade_top(text),public.arcade_submit(text,uuid,text,integer,integer)
 from public,anon,authenticated;
grant execute on function arcade_rpc.submit_score(text,uuid,text,integer,integer),arcade_rpc.top_scores(text),
 public.orbit_top(),public.orbit_submit(uuid,text,integer,integer),
 public.arcade_top(text),public.arcade_submit(text,uuid,text,integer,integer)
 to anon;
notify pgrst,'reload schema';
commit;
