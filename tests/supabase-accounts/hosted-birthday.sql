-- Transaction-isolated integration test. No test users, sets, copies or ownership survive.
begin;
select set_config('glb.test.a',gen_random_uuid()::text,true),set_config('glb.test.b',gen_random_uuid()::text,true),set_config('glb.test.session',gen_random_uuid()::text,true),set_config('glb.test.set','test-'||gen_random_uuid()::text,true);
insert into auth.users(id,email) select current_setting('glb.test.a')::uuid,'collecting-test-a@example.invalid' union all select current_setting('glb.test.b')::uuid,'collecting-test-b@example.invalid';
insert into public.glb_profiles(id,user_id) select current_setting('glb.test.a')::uuid,'testa_'||substr(md5(current_setting('glb.test.a')),1,12) union all select current_setting('glb.test.b')::uuid,'testb_'||substr(md5(current_setting('glb.test.b')),1,12);
insert into auth.sessions(id,user_id,created_at,updated_at) values(current_setting('glb.test.session')::uuid,current_setting('glb.test.a')::uuid,now(),now());
select set_config('request.jwt.claim.sub',current_setting('glb.test.a'),true),set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('glb.test.a'),'role','authenticated','session_id',current_setting('glb.test.session'))::text,true);
set local role authenticated;

select public.glb_save_birthday(extract(month from now() at time zone 'America/New_York')::int,extract(day from now() at time zone 'America/New_York')::int);
reset role;
select glb_private.deliver_birthdays();
select glb_private.deliver_birthdays();
set local role authenticated;
do $$ declare p uuid; a jsonb; b jsonb; begin
 select id into strict p from public.glb_packs where reward_key like 'birthday:%';
 a:=public.glb_open_pack(p); b:=public.glb_open_pack(p);
 if jsonb_array_length(a)<>6 or a<>b or (select count(*) from jsonb_array_elements(a) x where x->>'edition_id' like 'BD-%' and x->>'serial'='1')<>1 then raise exception 'Birthday contents failed'; end if;
 if jsonb_array_length(public.glb_my_album())<>6 then raise exception 'Collector book count failed';end if;
end $$; reset role;rollback;