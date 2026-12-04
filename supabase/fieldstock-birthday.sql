create extension if not exists pg_cron;
create table glb_private.birthdays (
 owner_id uuid primary key references public.glb_profiles(id) on delete cascade,
 month integer not null, day integer not null, next_due date not null,
 check(make_date(2000,month,day) is not null)
);
create table glb_private.birthday_gifts (
 pack_id uuid primary key references public.glb_packs(id),
 edition_id text unique not null default ('BD-'||gen_random_uuid()::text),
 issue bigint generated always as identity unique
);
revoke all on glb_private.birthdays,glb_private.birthday_gifts from public,anon,authenticated;
create function glb_private.birthday_date(y int,m int,d int) returns date language sql immutable strict set search_path='' as $$
 select make_date(y,m,1)+least(d,extract(day from make_date(y,m,1)+interval '1 month - 1 day')::int)-1
$$;
create function public.glb_my_birthday() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('month',month,'day',day) from glb_private.birthdays where owner_id=auth.uid()
$$;
create function public.glb_save_birthday(p_month int,p_day int) returns void language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'America/New_York')::date; due date;
begin
 perform glb_private.require_session();
 if p_month is null and p_day is null then delete from glb_private.birthdays where owner_id=auth.uid();return;end if;
 if p_month is null or p_day is null then raise exception 'Choose a month and day';end if;
 perform make_date(2000,p_month,p_day);
 due:=glb_private.birthday_date(extract(year from today)::int,p_month,p_day);
 if due<today then due:=glb_private.birthday_date(extract(year from today)::int+1,p_month,p_day);end if;
 insert into glb_private.birthdays values(auth.uid(),p_month,p_day,due)
 on conflict(owner_id) do update set month=excluded.month,day=excluded.day,next_due=excluded.next_due
 where (birthdays.month,birthdays.day) is distinct from (excluded.month,excluded.day);
end $$;
insert into public.glb_sets(id,title,season,cards_per_pack) values('fieldstock-birthday','FIELDSTOCK Birthday Inserts',2026,1);
CREATE OR REPLACE FUNCTION glb_private.guard_editions()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if TG_TABLE_NAME='glb_sets' then
  if new.release_at is not null then raise exception 'Create a draft first, prepare inventory, then release'; end if;
 elsif TG_TABLE_NAME='glb_editions' then
  if new.set_id='fieldstock-birthday' and new.quantity=1 and exists(select 1 from glb_private.birthday_gifts where edition_id=new.id) then return new; end if;
  if exists(select 1 from public.glb_sets where id=new.set_id and release_at is not null) then raise exception 'Edition list is frozen'; end if;
 end if;
 return new;
end; $function$;

CREATE OR REPLACE FUNCTION glb_private.buy_pack(p_set text, p_request uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid:=auth.uid(); s public.glb_sets; balance bigint; slots bigint; pid uuid; key text:='pack:'||p_request::text;
begin
 perform glb_private.require_session();
 if p_set='fieldstock-birthday' then raise exception 'Birthday inserts are exclusive to birthday packs';end if;
 if uid is null or p_request is null or not exists(select 1 from public.glb_profiles where id=uid) then raise exception 'Sign in and choose a User ID';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select pack_id into pid from glb_private.credit_ledger where owner_id=uid and reward_key=key;
 if pid is not null then
 if not exists(select 1 from public.glb_packs where id=pid and set_id=p_set) then raise exception 'Request already used for a different pack';end if;return pid;end if;
 select * into s from public.glb_sets where id=p_set for update;
 if not found or s.release_at is null or s.release_at>now() then raise exception 'This pack has not been released';end if;
 select coalesce(sum(amount),0) into balance from glb_private.credit_ledger where owner_id=uid;
 if balance<100 then raise exception 'You need 100 credits for this pack';end if;
 select count(*) into slots from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null;
 slots:=slots-(select count(*)*s.cards_per_pack from public.glb_packs where set_id=s.id and opened_at is null);
 if slots<s.cards_per_pack then raise exception 'This pack is sold out';end if;
 insert into public.glb_packs(owner_id,set_id,reward_key,earned_for) values(uid,s.id,key,'100 collection credits') returning id into pid;
 insert into glb_private.credit_ledger(owner_id,reward_key,amount,reason,pack_id) values(uid,key,-100,s.title||' pack',pid);
 return pid;
end;$function$;

CREATE OR REPLACE FUNCTION glb_private.pack_catalog()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'season',s.season,'cards_per_pack',s.cards_per_pack,'cost',100,'released',coalesce(s.release_at<=now(),false),
 'available_packs',case when s.release_at<=now() then greatest(0,((select count(*) from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null)/s.cards_per_pack)-(select count(*) from public.glb_packs p where p.set_id=s.id and p.opened_at is null)) else 0 end,
 'odds',(select coalesce(jsonb_agg(to_jsonb(v)),'[]') from (select e.variant,count(*) as remaining from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null group by e.variant order by e.variant)v)
 ) order by s.id),'[]') from public.glb_sets s where s.id<>'fieldstock-birthday';
$function$;

create function glb_private.deliver_birthdays() returns void language plpgsql security definer set search_path='' as $$
declare b record; s public.glb_sets; pid uuid; gift glb_private.birthday_gifts; used int; today date:=(now() at time zone 'America/New_York')::date; y int;
begin
 for b in select * from glb_private.birthdays where next_due<=today order by next_due,owner_id limit 200 for update skip locked loop
  y:=extract(year from b.next_due)::int;
  if not exists(select 1 from public.glb_packs where owner_id=b.owner_id and reward_key='birthday:'||y) then
   select * into s from public.glb_sets where release_at<=now() and cards_per_pack=5 and id<>'fieldstock-birthday' order by release_at desc limit 1 for update;
   if s.id is null then return;end if;
   select count(*)*5 into used from public.glb_packs where set_id=s.id and opened_at is null;
   if (select count(*) from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null)<used+5 then return; end if;
   insert into public.glb_packs(owner_id,set_id,earned_for,reward_key) values(b.owner_id,s.id,'Birthday pack · includes a unique 1/1','birthday:'||y) returning id into pid;
   insert into glb_private.birthday_gifts(pack_id) values(pid) returning * into gift;
   insert into public.glb_editions(id,set_id,subject_id,name,variant,quantity,front_image,facts)
   values(gift.edition_id,'fieldstock-birthday',gift.edition_id,'Rafael Montoya · Birthday '||gift.issue,'Birthday',1,'assets/fieldstock/birthday/rafael-montoya-table.webp',jsonb_build_object('insert_title','Rafael Montoya','club','Tijuana Técnicos','caption','A teammate lights the candle while Rafael Montoya holds the cake in the Tijuana dugout.','birthday_issue',gift.issue,'issue_year',y,'design',replace(substr(gift.edition_id,4),'-','')));
   insert into glb_private.copies(edition_id,serial) values(gift.edition_id,1);
   update public.glb_sets set release_at=now() where id='fieldstock-birthday' and release_at is null;
  end if;
  update glb_private.birthdays set next_due=glb_private.birthday_date(y+1,b.month,b.day) where owner_id=b.owner_id;
 end loop;
end $$;
create function glb_private.open_birthday_insert() returns trigger language plpgsql security definer set search_path='' as $$
declare eid text; cid uuid;
begin
 select edition_id into eid from glb_private.birthday_gifts where pack_id=new.id;
 if eid is null then return new;end if;
 loop
  begin
   update glb_private.copies set owner_id=new.owner_id,opened_at=new.opened_at,code=glb_private.card_code() where edition_id=eid and owner_id is null returning id into strict cid;
   exit;
  exception when unique_violation then null;end;
 end loop;
 insert into glb_private.pack_cards(pack_id,copy_id) values(new.id,cid);
 insert into glb_private.ownership_history(copy_id,to_owner) values(cid,new.owner_id);
 return new;
end $$;
create trigger deliver_birthday_insert before update of opened_at on public.glb_packs for each row
 when(old.opened_at is null and new.opened_at is not null and new.reward_key like 'birthday:%') execute function glb_private.open_birthday_insert();
revoke all on function glb_private.deliver_birthdays(),glb_private.open_birthday_insert(),glb_private.birthday_date(int,int,int),public.glb_save_birthday(int,int),public.glb_my_birthday() from public,anon,authenticated;
grant execute on function public.glb_save_birthday(int,int),public.glb_my_birthday() to authenticated;
select cron.schedule('glb-birthday-packs','*/10 * * * *','select glb_private.deliver_birthdays()');

CREATE OR REPLACE FUNCTION glb_private.collection_hub()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform glb_private.require_session();
 return jsonb_build_object(
 'balance',(select coalesce(sum(amount),0) from glb_private.credit_ledger where owner_id=auth.uid()),
 'ledger',(select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc),'[]') from (select amount,reason,created_at from glb_private.credit_ledger where owner_id=auth.uid() order by created_at desc,id desc limit 50)t),
 'catalog',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'season',s.season,'cards_per_pack',s.cards_per_pack,'cost',100,'released',coalesce(s.release_at<=now(),false),
 'available_packs',case when s.release_at<=now() then greatest(0,((select count(*) from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null)/s.cards_per_pack)-(select count(*) from public.glb_packs p where p.set_id=s.id and p.opened_at is null)) else 0 end,
 'odds',(select coalesce(jsonb_agg(to_jsonb(v)),'[]') from (select e.variant,count(*) as remaining from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null group by e.variant order by e.variant)v)
 ) order by s.id),'[]') from public.glb_sets s where s.id<>'fieldstock-birthday'),
 'trade_copies',(select coalesce(jsonb_agg(l.copy_id),'[]') from glb_private.trade_listings l join glb_private.copies c on c.id=l.copy_id where l.owner_id=auth.uid() and c.owner_id=auth.uid()));
end;$function$;
CREATE OR REPLACE FUNCTION glb_private.weekly_claim(p_week text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare reward glb_private.weekly_rewards;s public.glb_sets;pid uuid;slots bigint;key text:='weekly-winner:'||p_week;
begin
 perform glb_private.require_session();select * into reward from glb_private.weekly_rewards where tournament_id=p_week and owner_id=auth.uid()for update;
 if not found then raise exception 'No winning pack for this week';end if;if reward.pack_id is not null then return reward.pack_id;end if;
 select * into s from public.glb_sets where id<>'fieldstock-birthday' and release_at<=now() order by release_at desc,id limit 1 for update;
 if not found then return null;end if;
 select count(*) into slots from glb_private.copies c join public.glb_editions e on e.id=c.edition_id where e.set_id=s.id and c.owner_id is null;
 slots:=slots-(select count(*)*s.cards_per_pack from public.glb_packs where set_id=s.id and opened_at is null);
 if slots<s.cards_per_pack then return null;end if;
 insert into public.glb_packs(owner_id,set_id,reward_key,earned_for)values(auth.uid(),s.id,key,'GLB Fantasy weekly winner')on conflict(owner_id,reward_key)do update set earned_for=excluded.earned_for returning id into pid;
 update glb_private.weekly_rewards set pack_id=pid where tournament_id=p_week and owner_id=auth.uid();return pid;
end;$function$;
