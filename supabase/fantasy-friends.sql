create table glb_private.weekly_groups (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(trim(name)) between 1 and 48),
 invite uuid not null unique default gen_random_uuid(),
 creator uuid not null references public.glb_profiles(id)
);
create table glb_private.weekly_group_members (
 group_id uuid not null references glb_private.weekly_groups(id),
 member_id uuid not null references public.glb_profiles(id),
 primary key(group_id,member_id)
);
alter table glb_private.weekly_groups enable row level security;
alter table glb_private.weekly_group_members enable row level security;
revoke all on glb_private.weekly_groups,glb_private.weekly_group_members from public,anon,authenticated;

create function glb_private.fantasy_create_group(p_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare gid uuid;
begin
 insert into glb_private.weekly_groups(name,creator) values(trim(p_name),auth.uid()) returning id into gid;
 insert into glb_private.weekly_group_members values(gid,auth.uid());
 return gid;
end $$;
create function glb_private.fantasy_join_group(p_invite uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare gid uuid;
begin
 select id into strict gid from glb_private.weekly_groups where invite=p_invite;
 insert into glb_private.weekly_group_members values(gid,auth.uid()) on conflict do nothing;
 return gid;
end $$;
create function glb_private.fantasy_my_groups() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('name',g.name,'id',g.id,'invite',case when g.creator=auth.uid() then g.invite end,
  'handles',(select jsonb_agg(p.user_id order by p.user_id) from glb_private.weekly_group_members m join public.glb_profiles p on p.id=m.member_id where m.group_id=g.id)) order by g.name,g.id),'[]')
 from glb_private.weekly_groups g join glb_private.weekly_group_members mine on mine.group_id=g.id where mine.member_id=auth.uid()
$$;
create function glb_private.fantasy_week_scores(p_week text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(r.game_id,r.points),'{}') from glb_private.weekly_results r join glb_private.weekly_tournaments w on w.id=r.tournament_id
 where w.id=p_week and now()>=w.lock_at
$$;

create function public.fantasy_create_group(p_name text) returns uuid language sql security invoker set search_path='' as $$ select glb_private.fantasy_create_group(p_name) $$;
revoke all on function glb_private.fantasy_create_group(text),public.fantasy_create_group(text) from public,anon,authenticated;
grant execute on function glb_private.fantasy_create_group(text),public.fantasy_create_group(text) to authenticated;

create function public.fantasy_join_group(p_invite uuid) returns uuid language sql security invoker set search_path='' as $$ select glb_private.fantasy_join_group(p_invite) $$;
revoke all on function glb_private.fantasy_join_group(uuid),public.fantasy_join_group(uuid) from public,anon,authenticated;
grant execute on function glb_private.fantasy_join_group(uuid),public.fantasy_join_group(uuid) to authenticated;

create function public.fantasy_my_groups() returns jsonb language sql security invoker set search_path='' as $$ select glb_private.fantasy_my_groups() $$;
revoke all on function glb_private.fantasy_my_groups(),public.fantasy_my_groups() from public,anon,authenticated;
grant execute on function glb_private.fantasy_my_groups(),public.fantasy_my_groups() to authenticated;

create function public.fantasy_week_scores(p_week text) returns jsonb language sql security invoker set search_path='' as $$ select glb_private.fantasy_week_scores(p_week) $$;
revoke all on function glb_private.fantasy_week_scores(text),public.fantasy_week_scores(text) from public,anon,authenticated;
grant execute on function glb_private.fantasy_week_scores(text),public.fantasy_week_scores(text) to authenticated;
