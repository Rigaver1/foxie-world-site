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
 if p_start and not exists(select from studio_private.mia_catalog c join studio_private.mia_pool p on c.id=p.art where c.id=w.target) then
  select c.id into pick from studio_private.mia_catalog c join studio_private.mia_pool p on p.art=c.id
   where not exists(select from studio_private.mia_owned o where o.player=u and o.art=c.id)
   order by (c.id=w.previous) asc,random() limit 1;
  if pick is distinct from w.target then
   update studio_private.mia_wallet set slot=null,target=pick,wins=0,losses=0,seq=seq+1 where player=u returning * into w;
  end if;
 end if;
 return jsonb_build_object('balance',w.balance,'target',w.target,'wins',w.wins,'losses',w.losses,'seq',w.seq,
 'pool',(select coalesce(jsonb_agg(c),'[]') from studio_private.mia_catalog c join studio_private.mia_pool p on p.art=c.id),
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
 if not exists(select from studio_private.mia_catalog c join studio_private.mia_pool p on p.art=c.id where c.id=w.target) then raise exception 'RETIRED';end if;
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
 update studio_private.mia_round set verified=true where player=u and seq=w.seq;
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
CREATE OR REPLACE FUNCTION public.foxie_studio_art_club_read(mode text, actor_id uuid, art_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  member_rank smallint;
  member_expires timestamptz;
begin
  if actor_id is null then return null; end if;
  member_rank := coalesce(public.foxie_club_current_tier(actor_id), 0);
  if member_rank not between 0 and 3 then return null; end if;
  if mode = 'membership' and art_id is null then
    if member_rank > 0 then
      select greatest(
        (select m.expires_at from studio_private.club_memberships m
         where m.user_id = actor_id and m.tier = member_rank and m.starts_at <= now() and now() < m.expires_at),
        (select g.expires_at from studio_private.vk_donut_grants g
         left join studio_private.vk_donut_auto a on a.user_id = g.user_id and a.vk_user_id = g.vk_user_id
         where g.user_id = actor_id and g.tier = member_rank
           and (g.expires_at > now() or (a.sealed is not null and g.expires_at + interval '24 hours' > now())))
      ) into member_expires;
    end if;
    return jsonb_build_object('tier', member_rank, 'expires_at', member_expires);
  end if;
  if mode is distinct from 'preview' or art_id is null then return null; end if;
  return (select jsonb_build_object('key',m.object_key,'sha256',c.preview_sha256,'bytes',c.preview_bytes)
    from studio_private.artworks a
    join studio_private.art_revisions r on r.art_id=a.id and r.id=a.current_revision_id
    join studio_private.art_checks c on c.draft_id=a.draft_id and c.id=r.check_id
    join public.foxie_media m on m.id=c.preview_media_id
    where a.id=foxie_studio_art_club_read.art_id and a.archived_at is null and a.first_published_at<=now()
      and r.art_access='club' and (r.club_tier<=member_rank or exists(select from studio_private.mia_owned o where o.player=actor_id and o.art=a.id))
      and m.bucket='miafan-studio-private' and m.access_kind='restricted' and m.published_at is null
      and m.object_key='studio-art/preview/'||a.draft_id||'/'||c.preview_sha256);
end $function$
;
CREATE OR REPLACE FUNCTION public.foxie_studio_art_viewer_hd(p_mode text, p_art uuid, p_actor uuid DEFAULT NULL::uuid, p_data jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare row_data record; rendition studio_private.art_viewer_hd;
begin
 if p_mode not in ('public','club','source','attach') or p_mode is null or p_art is null then raise exception 'INVALID_REQUEST'; end if;
 if p_mode in ('source','attach') and (p_actor is null or not exists(select 1 from public.foxie_studio_admins where user_id=p_actor for share)) then
  raise exception 'STUDIO_REQUIRED';
 end if;
 if p_mode='attach' then
  perform 1 from studio_private.artworks where id=p_art and archived_at is null for share;
  if not found then return null; end if;
 end if;
 select a.current_revision_id revision_id,a.draft_id,r.art_access,r.club_tier,
   c.original_sha256,c.original_mime,c.original_bytes,c.original_width,c.original_height,
   c.preview_sha256,c.preview_width,c.preview_height,c.preview_bytes,o.object_key original_key
 into row_data
 from studio_private.artworks a
 join studio_private.art_revisions r on r.art_id=a.id and r.id=a.current_revision_id
 join studio_private.art_checks c on c.draft_id=a.draft_id and c.id=r.check_id
 join public.foxie_media o on o.id=c.original_media_id
 where a.id=p_art and a.archived_at is null and a.first_published_at<=now() and r.art_access in ('free','club')
  and o.bucket='miafan-studio-private' and o.access_kind='restricted' and o.published_at is null
  and o.object_key='studio-art/original/'||a.draft_id||'/'||c.original_sha256;
 if not found then return null; end if;
 if p_mode='public' and row_data.art_access<>'free' then return null; end if;
 if p_mode='club' and (p_actor is null or row_data.art_access<>'club' or (coalesce(public.foxie_club_current_tier(p_actor),0)<row_data.club_tier and not exists(select from studio_private.mia_owned o where o.player=p_actor and o.art=p_art))) then return null; end if;
 select * into rendition from studio_private.art_viewer_hd where revision_id=row_data.revision_id;
 if p_mode='source' then
  if rendition.revision_id is not null then return jsonb_build_object('ready',true); end if;
  return jsonb_build_object('revision',row_data.revision_id,'draftId',row_data.draft_id,
    'key',row_data.original_key,'sha256',row_data.original_sha256,'bytes',row_data.original_bytes,
    'mime',row_data.original_mime,'previewSha',row_data.preview_sha256,'previewWidth',row_data.preview_width,'previewHeight',row_data.preview_height);
 end if;
 if p_mode='attach' then
  if p_data->>'revision' is distinct from row_data.revision_id::text then raise exception 'ART_CHANGED'; end if;
  if p_data->>'sha256' is null or p_data->>'sha256' in (row_data.original_sha256,row_data.preview_sha256)
    or coalesce(p_data->>'sha256','') !~ '^[0-9a-f]{64}$'
    or coalesce(p_data->>'bytes','') !~ '^[0-9]{2,7}$'
    or coalesce(p_data->>'width','') !~ '^[0-9]{1,4}$'
    or coalesce(p_data->>'height','') !~ '^[0-9]{1,4}$'
    then raise exception 'INVALID_REQUEST'; end if;
  if (p_data->>'width')::int not between row_data.preview_width and least(row_data.original_width,2048)
    or (p_data->>'height')::int not between row_data.preview_height and least(row_data.original_height,2048)
    or (p_data->>'bytes')::int not between 16 and 1310720
    or abs((p_data->>'width')::bigint*row_data.original_height-(p_data->>'height')::bigint*row_data.original_width)>greatest(row_data.original_width,row_data.original_height) then raise exception 'INVALID_REQUEST'; end if;
  insert into studio_private.art_viewer_hd(revision_id,sha256,bytes,width,height)
    values(row_data.revision_id,p_data->>'sha256',(p_data->>'bytes')::int,(p_data->>'width')::int,(p_data->>'height')::int)
    on conflict do nothing;
  return jsonb_build_object('ready',true);
 end if;
 if rendition.revision_id is null then return null; end if;
 return jsonb_build_object('revision',row_data.revision_id,'key','studio-art/preview/'||row_data.draft_id||'/'||rendition.sha256,
   'sha256',rendition.sha256,'bytes',rendition.bytes,'width',rendition.width,'height',rendition.height);
end $function$
;