begin;
-- Establish the 2026 circulation before opening packs.
alter table public.glb_editions drop constraint glb_editions_quantity_check,
 add check (quantity between 1 and 3000);
alter table public.glb_checklist_variants drop constraint glb_checklist_variants_print_quantity_check,
 add check (print_quantity between 1 and 3000);

update public.glb_checklist_variants v
set print_quantity = q.quantity
from public.glb_checklist_cards c,
 (values ('Base',3000),('Refractor',100),('Gold',25),('Black',1)) q(variant,quantity)
where c.id=v.card_id and c.set_id='fieldstock-2026' and c.inclusion='planned'
 and v.variant=q.variant and v.print_quantity is distinct from q.quantity;

insert into public.glb_editions(id,set_id,subject_id,name,variant,quantity,front_image,back_image)
select v.id,c.set_id,c.subject_key,c.subject_name,v.variant,v.print_quantity,
 coalesce(v.front_image,c.source_image),v.back_image
from public.glb_checklist_variants v join public.glb_checklist_cards c on c.id=v.card_id
where c.set_id='fieldstock-2026' and c.inclusion='planned';

do $$begin
 if (select count(*) from public.glb_editions where set_id='fieldstock-2026') <>1056
 or (select sum(quantity) from public.glb_editions where set_id='fieldstock-2026') <>825264 then
 raise exception 'Unexpected FIELDSTOCK checklist'; end if;
end$$;

insert into glb_private.copies(edition_id,serial)
select e.id,n from public.glb_editions e cross join lateral generate_series(1,e.quantity) n
where e.set_id='fieldstock-2026';

create function glb_private.lock_2026_circulation() returns trigger language plpgsql set search_path='' as $$
begin
 raise exception 'The 2026 FIELDSTOCK circulation is fixed';
end$$;
create trigger lock_2026_editions before insert on public.glb_editions for each row
 when (new.set_id='fieldstock-2026') execute function glb_private.lock_2026_circulation();
create trigger lock_2026_edition_identity before update of set_id,quantity,id,subject_id,variant on public.glb_editions for each row
 when (old.set_id='fieldstock-2026' or new.set_id='fieldstock-2026') execute function glb_private.lock_2026_circulation();
create function glb_private.check_copy_serial() returns trigger language plpgsql set search_path='' as $$
begin
 if new.serial > (select e.quantity from public.glb_editions e where e.id=new.edition_id) then
 raise exception 'Serial exceeds edition size'; end if;
 return new;
end$$;
create trigger check_copy_serial before insert or update of edition_id,serial on glb_private.copies
 for each row execute function glb_private.check_copy_serial();
revoke all on function glb_private.lock_2026_circulation(),glb_private.check_copy_serial() from public,anon,authenticated;
-- Both numbered DONK series in the 2026 archive share the player-card pack pool.
alter table public.glb_editions disable trigger lock_2026_editions;
with archive(card,name,photo,series) as (values
('DB-001','NuMONEY','assets/events/donk-base/numoney-candid-v1.webp','DONK DRIVERS'),
('DB-002','Toi Boi Roi','assets/events/donk-base/toi-boi-roi-candid-v1.webp','DONK DRIVERS'),
('DB-003','Big Rell','assets/events/donk-base/big-rell-candid-v1.webp','DONK DRIVERS'),
('DB-004','Donny Miles','assets/events/donk-base/donny-miles-candid-v1.webp','DONK DRIVERS'),
('DB-005','Clementine Latham','assets/events/donk-base/clementine-latham-candid-v1.webp','DONK DRIVERS'),
('DB-006','Michael Bonnehomme','assets/events/donk-base/michael-bonnehomme-candid-v1.webp','DONK DRIVERS'),
('DB-007','Daryl Deez','assets/events/donk-base/daryl-deez-candid-v1.webp','DONK DRIVERS'),
('DB-008','Omar Azul','assets/events/donk-base/omar-azul-candid-v1.webp','DONK DRIVERS'),
('DB-009','Luthar Pineberry','assets/events/donk-base/luthar-pineberry-candid-v1.webp','DONK DRIVERS'),
('DB-010','Vic Katz','assets/events/donk-base/vic-katz-candid-v1.webp','DONK DRIVERS'),
('DB-011','Ron Draper','assets/events/donk-base/ron-draper-candid-v1.webp','DONK DRIVERS'),
('DB-012','Octavio “Tavo” Saldaña','assets/events/donk-base/tavo-saldana-candid-v1.webp','DONK DRIVERS'),
('DB-013','Yoshiko Futaba','assets/events/donk-base/yoshiko-futaba-candid-v1.webp','DONK DRIVERS'),
('DB-014','Placido Pojo','assets/events/donk-base/placido-pojo-candid-v1.webp','DONK DRIVERS'),
('DB-015','Lutis Cujifrita','assets/events/donk-base/lutis-cujifrita-candid-v1.webp','DONK DRIVERS'),
('DB-016','Victor Lumelo','assets/events/donk-base/victor-lumelo-candid-v1.webp','DONK DRIVERS'),
('DB-017','Renato Cifuentes','assets/events/donk-base/renato-cifuentes-candid-v1.webp','DONK DRIVERS'),
('DB-018','Flo Troup','assets/events/donk-base/flo-troup-candid-v1.webp','DONK DRIVERS'),
('DB-019','Bobby Boulineau','assets/events/donk-base/bobby-boulineau-candid-v1.webp','DONK DRIVERS'),
('DB-020','Mavis Quill','assets/events/donk-base/mavis-quill-candid-v1.webp','DONK DRIVERS'),
('D26-001','NuMONEY','assets/events/driver-cards/d26-001-tabletop.webp','ROAD TO TIJUANA'),
('D26-002','Toi Boi Roi','assets/events/driver-cards/d26-002-tabletop.webp','ROAD TO TIJUANA'),
('D26-003','Big Rell','assets/events/driver-cards/d26-003-tabletop.webp','ROAD TO TIJUANA'),
('D26-004','Donny Miles','assets/events/driver-cards/d26-004-tabletop.webp','ROAD TO TIJUANA'),
('D26-005','Clementine Latham','assets/events/driver-cards/d26-005-tabletop.webp','ROAD TO TIJUANA'),
('D26-006','Michael Bonnehomme','assets/events/driver-cards/d26-006-road-v3.webp','ROAD TO TIJUANA'),
('D26-007','Daryl Deez','assets/events/driver-cards/d26-007-road-v2.webp','ROAD TO TIJUANA'),
('D26-008','Omar Azul','assets/events/driver-cards/d26-008-tabletop.webp','ROAD TO TIJUANA'),
('D26-009','Toi Boi Roi','assets/events/road-to-tijuana/toi-boi-roi-2026-victory.webp','ROAD TO TIJUANA'))
insert into public.glb_editions(id,set_id,subject_id,name,variant,quantity,front_image,facts)
select a.card||'-'||lower(q.variant),'fieldstock-2026',a.card,
 a.name||' · '||a.card,q.variant,q.quantity,a.photo,jsonb_build_object('subset',a.series,'card_number',a.card)
from archive a cross join (values ('Base',500),('Gold',5),('Black',1)) q(variant,quantity);
alter table public.glb_editions enable trigger lock_2026_editions;

insert into glb_private.copies(edition_id,serial)
select e.id,n from public.glb_editions e cross join lateral generate_series(1,e.quantity) n
where e.set_id='fieldstock-2026' and e.facts->>'subset' in ('DONK DRIVERS','ROAD TO TIJUANA');
commit;
