create function glb_private.fieldstock_run() returns jsonb
language sql stable security definer set search_path='' as $$
 with editions as (
  select e.id,e.name,e.variant,e.quantity,count(c.id) as printed,
         count(c.id) filter(where c.owner_id is null) as unpulled
  from public.glb_editions e left join glb_private.copies c on c.edition_id=e.id
  where e.set_id='fieldstock-2026' group by e.id,e.name,e.variant,e.quantity
 ), totals as (
  select coalesce(sum(printed),0) as printed,coalesce(sum(unpulled),0) as unpulled from editions
 )
 select jsonb_build_object('released',coalesce(s.release_at<=now(),false),'printed',t.printed,'unpulled',t.unpulled,
 'pack_size',s.cards_per_pack,'packs',case when s.release_at<=now() then greatest(0,floor(t.unpulled/s.cards_per_pack)-
 (select count(*) from public.glb_packs p where p.set_id=s.id and p.opened_at is null)) else 0 end,
 'editions',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'variant',variant,'size',quantity,'printed',printed,'unpulled',unpulled) order by quantity,name,id),'[]') from editions))
 from public.glb_sets s cross join totals t where s.id='fieldstock-2026'
$$;
create function public.glb_fieldstock_run() returns jsonb language sql stable security invoker set search_path='' as $$ select glb_private.fieldstock_run() $$;
revoke all on function public.glb_fieldstock_run(),glb_private.fieldstock_run() from public;
grant execute on function public.glb_fieldstock_run(),glb_private.fieldstock_run() to anon,authenticated;