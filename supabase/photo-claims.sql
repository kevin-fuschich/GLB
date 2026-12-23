create or replace function public.glb_photo_claims() returns table(artifact_id text,state text)
language sql stable security definer set search_path='' as $$
 select id, case when exists(select 1 from public.glb_claims c where c.artifact_id=p.id) then 'approved'
 when exists(select 1 from public.glb_submissions s where s.artifact_id=p.id and s.kind='claim' and s.status='pending') then 'pending' else 'open' end
 from (values ('TOL-0718-WOMAN'),('FRE-HARD-ACRE-MAN'),('SPK-CHET-DRAWER'),('MAY-GONDOLA-6'),('TPE-LIN-SLIP'),('OSA-BLUE-PACKAGE'),('TPE-OBSIDIAN-WALL'),('LOU-EARL-PATCH'),('TIJ-VALE-SNAPSHOT'),('SAN-NICO-GRAPH'),('BIR-LENNY-TROPHY')) as p(id)
$$;
revoke all on function public.glb_photo_claims() from public;
grant execute on function public.glb_photo_claims() to anon,authenticated;
notify pgrst,'reload schema';
