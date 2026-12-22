create table glb_private.people_art(
 number text not null, face text not null check(face in ('Base','Refractor','Gold','Black','Back')),
 artwork bytea not null check (substring(artwork from 1 for 4)='RIFF'::bytea and substring(artwork from 9 for 4)='WEBP'::bytea),
 primary key(number,face) );
revoke all on glb_private.people_art from public,anon,authenticated;
alter table glb_private.people_art enable row level security;
-- Only the private issuer can stage a new edition. Existing identity and update locks stay intact.
create table glb_private.people_issues(
 number text primary key, card_id text unique not null references public.glb_checklist_cards(id),
 issuing_xid bigint not null default txid_current());
alter table glb_private.people_issues enable row level security;
revoke all on glb_private.people_issues from public,anon,authenticated;
create function glb_private.people_issue_allowed(e public.glb_editions)
returns boolean language sql volatile set search_path='' as $$
 select exists(select from glb_private.people_issues i
 join public.glb_checklist_cards c on c.id=i.card_id
 join public.glb_checklist_variants v on v.card_id=c.id
 where i.issuing_xid=txid_current() and i.number=e.facts->>'card_number'
 and e.set_id='fieldstock-2026' and e.subject_id=c.subject_key and e.id=v.id
 and e.variant=v.variant and e.quantity=v.print_quantity and e.name=c.subject_name);
$$;
revoke all on function glb_private.people_issue_allowed(public.glb_editions) from public,anon,authenticated;
create or replace function glb_private.guard_editions() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_TABLE_NAME='glb_sets' then
  if new.release_at is not null then raise exception 'Create a draft first, prepare inventory, then release'; end if;
 elsif TG_TABLE_NAME='glb_editions' then
  if new.set_id='fieldstock-birthday' and new.quantity=1 and exists(select 1 from glb_private.birthday_gifts where edition_id=new.id) then return new; end if;
  if new.set_id='fieldstock-2026' and current_user='postgres' then
    if glb_private.people_issue_allowed(new) then return new; end if;
  end if;
  if exists(select 1 from public.glb_sets where id=new.set_id and release_at is not null) then raise exception 'Edition list is frozen'; end if;
 end if;
 return new;
end; $$;
create or replace function glb_private.lock_2026_circulation() returns trigger language plpgsql set search_path='' as $$
begin
 if TG_OP='INSERT' and current_user='postgres' then
   if glb_private.people_issue_allowed(new) then return new; end if;
 end if;
 raise exception 'The 2026 FIELDSTOCK circulation is fixed';
end $$;
create function glb_private.issue_person(p_number text,p_slug text,p_name text,p_team text,p_club text,p_photo text,p_bio text,p_facts jsonb,p_stats jsonb)
returns text language plpgsql set search_path='' as $$
declare n int; cid text; subject text:='person/'||p_team||'/'||p_slug; meta jsonb;
begin
 perform 1 from public.glb_sets where id='fieldstock-2026' for update;
 if p_number !~ '^[A-Z0-9]+-[0-9]+$' or p_slug !~ '^[a-z0-9-]+$' or p_team !~ '^[a-z0-9-]+$' or p_photo !~ '^assets/[a-zA-Z0-9_/-]+[.](webp|jpg|png)$' or coalesce(trim(p_bio),'')='' then raise exception 'Invalid profile';end if;
 if (select count(distinct artwork) from glb_private.people_art where number=p_number)<>5 then raise exception 'Require four distinct fronts and a shared back';end if;
 if exists(select from public.glb_editions where subject_id=subject or facts->>'card_number'=p_number)
 or exists(select from public.glb_checklist_cards where set_id='fieldstock-2026' and (lower(subject_name)=lower(p_name) and team_slug=p_team or id=p_number)) then raise exception 'Already indexed';end if;
 select max(card_number)+1 into n from public.glb_checklist_cards where set_id='fieldstock-2026';
 cid:='FS26-'||lpad(n::text,greatest(4,length(n::text)),'0');
 meta:=p_facts||jsonb_build_object('subset','People','card_number',p_number,'team',p_club,'private_person',true);
 insert into public.glb_checklist_cards(id,set_id,card_number,subject_key,subject_type,subject_name,team_slug,team_name,inclusion,bio,facts,statistics,source_image,source_details,content_status,notes)
 values(cid,'fieldstock-2026',n,subject,'other',p_name,p_team,p_club,'planned',p_bio,meta,p_stats,p_photo,jsonb_build_object('printed_number',p_number),'approved','People · private print');
 insert into glb_private.people_issues(number,card_id) values(p_number,cid);
 insert into public.glb_checklist_variants(id,card_id,variant,print_quantity,artwork_status,notes)
 select cid||'-'||lower(v),cid,v,q,'approved','Private print · '||p_number from (values('Base',500),('Refractor',100),('Gold',25),('Black',1)) r(v,q);
 insert into public.glb_editions(id,set_id,subject_id,name,variant,quantity,front_image,facts)
 select id,'fieldstock-2026',subject,p_name,variant,print_quantity,p_photo,meta from public.glb_checklist_variants where card_id=cid;
 insert into glb_private.copies(edition_id,serial)
 select id,g from public.glb_editions cross join lateral generate_series(1,quantity) g where subject_id=subject;
 if (select count(*) from glb_private.copies c join public.glb_editions e on c.edition_id=e.id where e.subject_id=subject and c.owner_id is null)<>626 then raise exception 'Inventory mismatch';end if;
 return cid;
end $$;
revoke all on function glb_private.issue_person(text,text,text,text,text,text,text,jsonb,jsonb) from public,anon,authenticated;
create function public.glb_person_face(p_copy uuid,p_back boolean) returns text
language sql stable security definer set search_path='' as $$
 select replace(encode(a.artwork,'base64'),chr(10),'')
 from glb_private.copies c join public.glb_editions e on c.edition_id=e.id
 join glb_private.people_art a on a.number=e.facts->>'card_number' and a.face=case when p_back then 'Back' else e.variant end
 where c.id=p_copy and c.owner_id=auth.uid() and c.opened_at is not null and e.facts->>'private_person'='true'
$$;
revoke all on function public.glb_person_face(uuid,boolean) from public,anon;
grant execute on function public.glb_person_face(uuid,boolean) to authenticated;
create function public.glb_people_index() returns table(number text,name text,club text,photo text,bio text,subject text,editions jsonb)
language sql stable security definer set search_path='' as $$
 select i.number,c.subject_name,c.team_name,c.source_image,c.bio,c.subject_key,jsonb_object_agg(e.variant,e.quantity)
 from glb_private.people_issues i join public.glb_checklist_cards c on c.id=i.card_id
 join public.glb_editions e on e.subject_id=c.subject_key and e.set_id=c.set_id
 group by i.number,c.id order by c.subject_name
$$;
revoke all on function public.glb_people_index() from public;
grant execute on function public.glb_people_index() to anon,authenticated;
notify pgrst,'reload schema';
