create table studio_private.mia_pool(art uuid primary key references studio_private.artworks(id));
create table studio_private.mia_wallet(
 player uuid primary key references auth.users(id) on delete cascade,
 balance bigint not null default 0 check(balance>=0),
 slot int, defense boolean, opened timestamptz, target uuid, previous uuid, wins int not null default 0 check(wins between 0 and 4),
 losses int not null default 0 check(losses between 0 and 1), seq bigint not null default 0);
create table studio_private.mia_owned(player uuid references studio_private.mia_wallet on delete cascade,
 art uuid references studio_private.artworks(id),earned timestamptz default now(),primary key(player,art));
create table studio_private.mia_round(player uuid references studio_private.mia_wallet on delete cascade,
 seq bigint, art uuid not null, won boolean not null, evidence jsonb not null, verified boolean default false,primary key(player,seq));
revoke all on studio_private.mia_wallet,studio_private.mia_pool,studio_private.mia_owned,studio_private.mia_round from public,anon,authenticated;
create view studio_private.mia_catalog as
 select a.id,r.title,r.art_access from studio_private.artworks a join studio_private.art_revisions r on r.id=a.current_revision_id
 where a.archived_at is null and a.first_published_at<=now() and r.art_access in ('free','club');
revoke all on studio_private.mia_catalog from public,anon,authenticated;

create function public.foxie_mia_pool(p_art uuid,p_enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.foxie_studio_admins where user_id=auth.uid()) then raise exception 'ADMIN_REQUIRED'; end if;
 if p_enabled then
  if not exists(select from studio_private.mia_catalog where id=p_art) then raise exception 'NOT_AVAILABLE'; end if;
  insert into studio_private.mia_pool values(p_art) on conflict do nothing;
 else delete from studio_private.mia_pool where art=p_art; end if;
end $$;

create function public.foxie_mia_state(p_start boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w studio_private.mia_wallet; pick uuid;
begin
 if u is null then raise exception 'AUTH_REQUIRED'; end if;
 insert into studio_private.mia_wallet(player) values(u) on conflict do nothing;
 select * into w from studio_private.mia_wallet where player=u for update;
 if p_start and not exists(select from studio_private.mia_catalog c where c.id=w.target) then
  select c.id into pick from studio_private.mia_catalog c join studio_private.mia_pool p on p.art=c.id
   where not exists(select from studio_private.mia_owned o where o.player=u and o.art=c.id)
   order by (c.id=w.previous) asc,random() limit 1;
  if pick is distinct from w.target then
   update studio_private.mia_wallet set slot=null,target=pick,wins=0,losses=0,seq=seq+1 where player=u returning * into w;
  end if;
 end if;
 return jsonb_build_object('balance',w.balance,'target',w.target,'wins',w.wins,'losses',w.losses,'seq',w.seq,
 'pool',(select coalesce(jsonb_agg(c),'[]') from studio_private.mia_catalog c where exists(select from studio_private.mia_pool p where p.art=c.id) or (p_start and c.id=w.target)),
 'album',(select coalesce(jsonb_agg(c order by o.earned desc),'[]') from studio_private.mia_owned o join studio_private.mia_catalog c on c.id=o.art where o.player=u),
 'pending',(select count(*) from studio_private.mia_round where player=u and not verified));
end $$;

create function public.foxie_mia_begin(p_seq bigint,p_slot int,p_defense boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 update studio_private.mia_wallet set slot=p_slot,defense=p_defense,opened=clock_timestamp()
 where player=auth.uid() and seq=p_seq and target is not null and p_slot between 0 and 4 and p_defense is not null
 and (slot is null or (slot=p_slot and defense=p_defense) or opened<now()-interval '10 minutes');
 if not found then raise exception 'ROUND_BUSY'; end if;
end $$;
revoke all on function public.foxie_mia_begin(bigint,int,boolean) from public,anon;
grant execute on function public.foxie_mia_begin(bigint,int,boolean) to authenticated;

create function public.foxie_mia_round(p_seq bigint,p_won boolean,p_evidence jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w studio_private.mia_wallet; done boolean; e jsonb; i int; j int; spent int:=0; hit boolean:=false; blocked int[]:='{}'; asked int:=0; checked boolean:=false; last_lie boolean;
begin
 select * into w from studio_private.mia_wallet where player=u for update;
 if not found or p_seq is distinct from w.seq or w.target is null or p_won is null or jsonb_typeof(p_evidence) is distinct from 'object' or length(p_evidence::text)>8192 then raise exception 'INVALID_ROUND'; end if;
 if not exists(select from studio_private.mia_catalog c where c.id=w.target) then raise exception 'RETIRED';end if;
 if w.slot is null or jsonb_typeof(p_evidence->'moves') is distinct from 'array' or jsonb_array_length(p_evidence->'moves')>5 then raise exception 'NO_ROUND'; end if;
 for e in select value from jsonb_array_elements(p_evidence->'moves') loop
  if hit or spent>=2 then raise exception 'EXTRA_ACTION';end if;
  i:=(e#>>'{ids,0}')::int;
  if e->>'type' in ('pick','out','ask') and (i is null or i not between 0 and 4 or i=any(blocked)) then raise exception 'BAD_CARD';end if;
  case e->>'type'
  when 'pick' then
   hit:=i=w.slot;spent:=spent+1;blocked:=array_append(blocked,i);last_lie:=null;
  when 'ask' then
   j:=(e#>>'{ids,1}')::int;
   if asked>=2 or j is null or j=i or j not between 0 and 4 or j=any(blocked) or jsonb_typeof(e->'yes') is distinct from 'boolean' then raise exception 'BAD_PAIR';end if;
   asked:=asked+1;last_lie:=((e->>'yes')::boolean<>(w.slot in(i,j)));
   if last_lie is distinct from (e->>'lie')::boolean then raise exception 'BAD_ANSWER';end if;
  when 'out' then
   if checked or last_lie is not true or i=w.slot then raise exception 'BAD_REMOVAL';end if;
   checked:=true;blocked:=array_append(blocked,i);
  when 'dispute' then
   if checked or last_lie is not false then raise exception 'BAD_DISPUTE';end if;
   checked:=true;spent:=spent+1;
  else raise exception 'BAD_ACTION';end case;
 end loop;
 if (not hit and spent<>2) or p_won is distinct from (hit<>w.defense) then raise exception 'INVALID_OUTCOME';end if;
 insert into studio_private.mia_round(player,seq,art,won,evidence) values(u,w.seq,w.target,p_won,jsonb_build_object('moves',p_evidence->'moves','slot',w.slot,'defense',w.defense));

 if p_won and w.wins=4 then
  insert into studio_private.mia_owned(player,art) values(u,w.target) on conflict do nothing;
 end if;
 done:=(p_won and w.wins=4) or (not p_won and w.losses=1);
 update studio_private.mia_wallet set slot=null,seq=seq+1,previous=case when done then target else previous end,
 target=case when not done then target end,wins=case when done then 0 else wins+p_won::int end,
 losses=case when done then 0 else losses+(not p_won)::int end where player=u;
 return public.foxie_mia_state(false);
end $$;

revoke all on function public.foxie_mia_pool(uuid,boolean),public.foxie_mia_state(boolean),public.foxie_mia_round(bigint,boolean,jsonb) from public,anon;
grant execute on function public.foxie_mia_pool(uuid,boolean),public.foxie_mia_state(boolean),public.foxie_mia_round(bigint,boolean,jsonb) to authenticated;
