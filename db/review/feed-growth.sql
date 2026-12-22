begin;
alter table studio_private.feed_entries add column auto_score boolean;
alter table studio_private.feed_entries alter column auto_score set default true;
alter table studio_private.news_posts add column auto_score boolean;
alter table studio_private.news_posts alter column auto_score set default true;
create function studio_private.studio_score(p uuid, age_seconds numeric) returns integer language sql immutable strict set search_path=pg_catalog as $$
 with t as (select greatest(0,least(3,age_seconds/86400)) d,decode(md5(p::text),'hex') h),
 targets as (select d,array[0,1+get_byte(h,0)%100,101+get_byte(h,1)%100,201+get_byte(h,2)%100] v,least(2,floor(d)::int) i from t)
 select floor(v[i+1]+(v[i+2]-v[i+1])*(d-i))::int from targets
$$;
revoke all on function studio_private.studio_score(uuid,numeric) from public,anon,authenticated;
grant execute on function studio_private.studio_score(uuid,numeric) to service_role;
CREATE OR REPLACE FUNCTION public.foxie_studio_art_command(actor_id uuid, operation text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare d public.foxie_studio_drafts; c studio_private.art_checks; a studio_private.artworks;
  prior studio_private.receipts; fingerprint_value bytea; out jsonb; v_idem uuid; request uuid;
  rev studio_private.art_revisions; revision_id uuid; feed uuid; added timestamptz;
  original_id uuid; preview_id uuid; draft_target uuid; original_key text; preview_key text;
  expects bigint; expects_art bigint; checked uuid; collection_id uuid; next_access text; next_tier smallint; changed boolean:=false;
begin
  if actor_id is null or not exists(select 1 from public.foxie_studio_admins m where m.user_id=actor_id for share) then
    raise exception 'STUDIO_REQUIRED';
  end if;
  if operation is null or operation not in ('list','get','create','save','attach','preview','publish','archive','collections','collection-create') or jsonb_typeof(args) is distinct from 'object' then
    raise exception 'INVALID_REQUEST';
  end if;
  if operation='collections' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) order by x.normalized_name, x.id)
      from (select * from studio_private.art_collections order by normalized_name,id limit 500) x),'[]'::jsonb);
  end if;
  if operation='collection-create' then
    if jsonb_typeof(args->'name') is distinct from 'string' or char_length(btrim(args->>'name')) not between 1 and 80 then
      raise exception 'INVALID_DRAFT';
    end if;
    insert into studio_private.art_collections(name) values (btrim(args->>'name'))
    on conflict(normalized_name) do update set name=art_collections.name
    returning jsonb_build_object('id', id, 'name', name) into out;
    return out;
  end if;
  if operation='list' then
    return coalesce((select jsonb_agg(studio_private.draft_json(x) order by x.updated_at desc,x.id desc)
      from (select * from public.foxie_studio_drafts where kind='art' order by updated_at desc,id desc limit 50) x),'[]'::jsonb);
  end if;
  if operation in ('create','publish','archive') then
    v_idem:=(args->>'key')::uuid; request:=(args->>'requestId')::uuid;
    if v_idem is null or request is null then raise exception 'INVALID_REQUEST'; end if;
    fingerprint_value:=sha256(convert_to((args-'requestId'-'key')::text,'UTF8'));
    insert into studio_private.receipts(actor,operation,idem,fingerprint) values(actor_id,operation,v_idem,fingerprint_value) on conflict do nothing;
    select t.* into strict prior from studio_private.receipts t
      where t.actor=actor_id and t.operation=foxie_studio_art_command.operation and t.idem=v_idem for update;
    if prior.fingerprint is distinct from fingerprint_value then raise exception 'KEY_REUSED'; end if;
    if prior.result is not null then return prior.result; end if;
  end if;
  if operation in ('create','save') and args ? 'access' and
    (jsonb_typeof(args->'access') is distinct from 'string' or args->>'access' not in ('free','paid','club')) then
    raise exception 'INVALID_DRAFT';
  end if;
  if operation in ('create','save') and args ? 'clubTier' and args->'clubTier' is distinct from 'null'::jsonb then
    if jsonb_typeof(args->'clubTier') is distinct from 'number' or (args->>'clubTier') !~ '^[123]$'
      then raise exception 'INVALID_DRAFT'; end if;
    next_tier := (args->>'clubTier')::smallint;
  end if;
  if operation='create' then
    next_access := coalesce(args->>'access','free');
    if (next_access='club') is distinct from (next_tier is not null) then raise exception 'INVALID_DRAFT'; end if;
    insert into public.foxie_studio_drafts(author_id,kind,title,body,art_access,club_tier)
      values(actor_id,'art',btrim(args->>'title'),coalesce(args->>'body',''),next_access,next_tier) returning * into d;
    out:=jsonb_build_object('id',d.id,'draftRevision',d.revision,'access',d.art_access,'clubTier',d.club_tier);
  else
    draft_target:=(args->>'draftId')::uuid;
    if operation='archive' then
      select x.draft_id into draft_target from studio_private.artworks x where x.id=(args->>'artId')::uuid;
    end if;
    if operation in ('get','preview') then
      select * into d from public.foxie_studio_drafts x where x.id=draft_target and x.kind='art';
    else
      select * into d from public.foxie_studio_drafts x where x.id=draft_target and x.kind='art' for update;
    end if;
    if not found and operation='get' then
      select x.* into d from public.foxie_studio_drafts x
      join studio_private.artworks y on y.draft_id=x.id
      where y.id=draft_target and x.kind='art' and y.archived_at is null;
    end if;
    if not found then raise exception 'NOT_FOUND'; end if;
    if operation='get' then return studio_private.draft_json(d); end if;
    if operation='preview' then
      if d.revision is distinct from (args->>'expectedDraftRevision')::bigint then raise exception 'DRAFT_CHANGED'; end if;
      if d.active_check_id is distinct from (args->>'previewCheckId')::uuid then raise exception 'PREVIEW_CHANGED'; end if;
      select * into c from studio_private.art_checks x where x.draft_id=d.id and x.id=d.active_check_id;
      if not found then raise exception 'PREVIEW_NOT_READY'; end if;
      return (select jsonb_build_object('key',m.object_key,'sha256',c.preview_sha256,'bytes',c.preview_bytes)
        from public.foxie_media m where m.id=c.preview_media_id and m.bucket='miafan-studio-private' and m.access_kind='restricted');
    end if;
    select * into a from studio_private.artworks x where x.draft_id=d.id for update;
    if operation='archive' then
      if a.id is null then raise exception 'NOT_FOUND'; end if;
      expects_art:=(args->>'expectedArtRevisionLock')::bigint;
      if a.archived_at is not null and (expects_art=a.revision_lock-1 or expects_art=a.revision_lock) then
        null; -- A concurrent retry converges to the same archived revision.
      elsif expects_art is distinct from a.revision_lock then raise exception 'ART_CHANGED';
      elsif a.archived_at is null then
        update studio_private.artworks x set archived_at=clock_timestamp(),revision_lock=x.revision_lock+1 where x.id=a.id returning * into a;
        changed:=true;
      end if;
      select x.id into strict feed from studio_private.feed_entries x where x.art_id=a.id;
      out:=jsonb_build_object('artId',a.id,'feedId',feed,'artRevisionId',a.current_revision_id,
        'revisionLock',a.revision_lock,'archivedAt',a.archived_at);
    else
      if a.archived_at is not null then raise exception 'ART_ARCHIVED'; end if;
      expects:=(args->>'expectedDraftRevision')::bigint;
      if expects is null then raise exception 'INVALID_REQUEST'; end if;
      if operation='attach' then
        -- Object keys are derived exclusively from trusted draft ID and digests, not client paths.
        original_key:='studio-art/original/'||d.id||'/'||(args->>'originalSha256');
        preview_key:='studio-art/preview/'||d.id||'/'||(args->>'previewSha256');
        select * into c from studio_private.art_checks x where x.draft_id=d.id and
          x.original_sha256=args->>'originalSha256' and x.preview_sha256=args->>'previewSha256';
        if c.id is not null and d.active_check_id=c.id and d.revision=expects+1 then
          return studio_private.draft_json(d);
        end if;
        if d.revision is distinct from expects then raise exception 'DRAFT_CHANGED'; end if;
        if c.id is null then
          insert into public.foxie_media(bucket,object_key,access_kind) values ('miafan-studio-private',original_key,'restricted')
            on conflict(bucket,object_key) do nothing;
          insert into public.foxie_media(bucket,object_key,access_kind) values ('miafan-studio-private',preview_key,'restricted')
            on conflict(bucket,object_key) do nothing;
          select m.id into strict original_id from public.foxie_media m where m.bucket='miafan-studio-private' and m.object_key=original_key and m.access_kind='restricted' and m.published_at is null;
          select m.id into strict preview_id from public.foxie_media m where m.bucket='miafan-studio-private' and m.object_key=preview_key and m.access_kind='restricted' and m.published_at is null;
          insert into studio_private.art_checks(draft_id,original_media_id,preview_media_id,original_sha256,preview_sha256,
            original_mime,original_bytes,original_width,original_height,preview_bytes,preview_width,preview_height)
            values(d.id,original_id,preview_id,args->>'originalSha256',args->>'previewSha256',
              args->>'originalMime',(args->>'originalBytes')::int,(args->>'originalWidth')::int,(args->>'originalHeight')::int,
              (args->>'previewBytes')::int,(args->>'previewWidth')::int,(args->>'previewHeight')::int) returning * into c;
        end if;
        update public.foxie_studio_drafts set active_check_id=c.id where id=d.id returning * into d;
        return studio_private.draft_json(d);
      end if;
      if d.revision is distinct from expects then raise exception 'DRAFT_CHANGED'; end if;
      if operation='save' then
        if (args ? 'author' and (jsonb_typeof(args->'author') is distinct from 'string' or args->>'author' <> all(array_prepend('studio'::text,public.foxie_character_ids())))) or
           (args ? 'heroIds' and jsonb_typeof(args->'heroIds') is distinct from 'array') then
          raise exception 'INVALID_DRAFT';
        end if;
        if args ? 'heroIds' and not studio_private.valid_art_heroes(array(select jsonb_array_elements_text(args->'heroIds'))) then
          raise exception 'INVALID_DRAFT';
        end if;
        next_access:=coalesce(args->>'access',d.art_access);
        if not (args ? 'clubTier') and next_access='club' then next_tier:=d.club_tier; end if;
        if (next_access='club') is distinct from (next_tier is not null) then raise exception 'INVALID_DRAFT'; end if;
        if a.id is not null then
          select r.* into strict rev from studio_private.art_revisions r where r.art_id=a.id and r.id=a.current_revision_id;
          if (next_access,next_tier) is distinct from (rev.art_access,rev.club_tier)
          and not (rev.art_access in ('free','club') and next_access in ('free','club') and args ? 'access') then
            raise exception 'ART_ACCESS_FIXED';
          end if;
        end if;
        collection_id:=d.art_collection_id;
        if args ? 'collectionId' then
          if args->'collectionId'='null'::jsonb then collection_id:=null;
          elsif jsonb_typeof(args->'collectionId') is distinct from 'string' or
                coalesce(args->>'collectionId','') !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
            raise exception 'INVALID_DRAFT';
          else
            select id into collection_id from studio_private.art_collections where id=(args->>'collectionId')::uuid;
            if not found then raise exception 'INVALID_DRAFT'; end if;
          end if;
        end if;
        update public.foxie_studio_drafts set art_collection_id=collection_id,art_access=next_access,club_tier=next_tier,title=btrim(args->>'title'),body=coalesce(args->>'body',''),
          art_author=case when args ? 'author' then args->>'author' else d.art_author end,
          art_heroes=case when args ? 'heroIds' then array(select jsonb_array_elements_text(args->'heroIds')) else d.art_heroes end
          where id=d.id returning * into d;
        return studio_private.draft_json(d);
      end if;
      checked:=(args->>'previewCheckId')::uuid;
      expects_art:=(args->>'expectedArtRevisionLock')::bigint;
      if d.active_check_id is null then raise exception 'PREVIEW_NOT_READY'; end if;
      if checked is distinct from d.active_check_id then raise exception 'PREVIEW_CHANGED'; end if;
      select c0.* into c from studio_private.art_checks c0
        join public.foxie_media p on p.id=c0.preview_media_id join public.foxie_media o on o.id=c0.original_media_id
        where c0.id=checked and c0.draft_id=d.id and p.bucket='miafan-studio-private' and o.bucket='miafan-studio-private'
          and p.access_kind='restricted' and o.access_kind='restricted' and p.published_at is null and o.published_at is null
          and p.object_key='studio-art/preview/'||d.id||'/'||c0.preview_sha256
          and o.object_key='studio-art/original/'||d.id||'/'||c0.original_sha256 for share of p,o;
      if not found then raise exception 'PREVIEW_NOT_READY'; end if;
      if a.id is not null then
        select r.* into strict rev from studio_private.art_revisions r where r.art_id=a.id and r.id=a.current_revision_id;
      end if;
      -- A Studio admin can correct a free or Club classification.
      -- A prior downloaded copy cannot be revoked. Existing one-off purchases keep their rules.
      if rev.id is not null and (d.art_access,d.club_tier) is distinct from (rev.art_access,rev.club_tier)
        and not (rev.art_access in ('free','club') and d.art_access in ('free','club') and args ? 'expectedAccess') then
        raise exception 'ART_ACCESS_FIXED';
      end if;
      if (args ? 'expectedAccess' and (args->>'expectedAccess') is distinct from d.art_access)
          or (d.art_access='club' and (not (args ? 'expectedAccess') or not (args ? 'expectedClubTier')))
          or (args ? 'expectedClubTier' and args->'expectedClubTier' is distinct from coalesce(to_jsonb(d.club_tier),'null'::jsonb)) then
        raise exception 'ART_CHANGED';
      end if;
      if rev.id is not null and rev.source_draft_revision=d.revision and rev.check_id=checked then
        select x.id into strict feed from studio_private.feed_entries x where x.art_id=a.id;
      else
        if expects_art is distinct from a.revision_lock then raise exception 'ART_CHANGED'; end if;
        added:=clock_timestamp(); revision_id:=gen_random_uuid();
        if a.id is null then
          insert into studio_private.artworks(draft_id,current_revision_id,first_published_at) values(d.id,revision_id,added) returning * into a;
        else
          update studio_private.artworks x set current_revision_id=revision_id,revision_lock=x.revision_lock+1 where x.id=a.id returning * into a;
        end if;
        insert into studio_private.art_revisions(id,art_id,source_draft_revision,check_id,title,body,created_by,art_author,art_heroes,art_collection_id,art_access,club_tier)
          values(revision_id,a.id,d.revision,c.id,d.title,d.body,actor_id,d.art_author,d.art_heroes,d.art_collection_id,d.art_access,d.club_tier);
        insert into studio_private.feed_entries(art_id,published_at,studio_start)
 values(a.id,a.first_published_at,0)
          on conflict (art_id) do nothing returning id into feed;
        if feed is null then select x.id into strict feed from studio_private.feed_entries x where x.art_id=a.id; end if;
        changed:=true;
      end if;
      out:=jsonb_build_object('artId',a.id,'feedId',feed,'artRevisionId',a.current_revision_id,
        'revisionLock',a.revision_lock,'publishedAt',a.first_published_at,'draftRevision',d.revision,'access',d.art_access,'clubTier',d.club_tier);
    end if;
  end if;
  if changed then
    insert into studio_private.art_audit(actor,operation,art_id,revision_id,request_id)
      values(actor_id,operation,a.id,a.current_revision_id,request);
  end if;
  update studio_private.receipts t set result=out
    where t.actor=actor_id and t.operation=foxie_studio_art_command.operation and t.idem=v_idem;
  return out;
end $function$
;
CREATE OR REPLACE FUNCTION studio_private.feed_engagement_summary(p uuid, who uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
 with post as (
 select r.art_access='free' ok,f.published_at ts,f.auto_score auto,f.studio_start initial
 from studio_private.feed_entries f join studio_private.artworks w on w.id=f.art_id
 join studio_private.art_revisions r on r.id=w.current_revision_id where f.id=p
 union all select true,n.first_published_at,n.auto_score,0 from studio_private.news_posts n where n.feed_id=p)
 select jsonb_build_object('postId',p,
  'studioStart',case when not ok then 0 when auto then studio_private.studio_score(p,extract(epoch from now()-ts)) else initial end,
  'likes',case when ok then (select count(*) from studio_private.feed_likes l where l.post_id=p) else 0 end,
  'comments',(select count(*) from studio_private.feed_comments c where c.post_id=p and c.hidden_at is null),
  'liked',ok and exists(select 1 from studio_private.feed_likes l where l.post_id=p and l.actor_id=who)) from post
$function$
;
CREATE OR REPLACE FUNCTION public.foxie_feed_engagement(p_op text, p_actor uuid, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
declare p uuid; cid uuid; rid uuid; ts timestamptz; c studio_private.feed_comments; n text; author_name text; items jsonb;
begin
 if p_op='top_arts' then
  if p_actor is not null or (p_data is distinct from '{}'::jsonb) then raise exception 'INVALID_REQUEST'; end if;
  return jsonb_build_object('items',coalesce((
   select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('artId', a.art_id, 'title', a.title, 'likes', case when a.art_access='free' then a.likes else 0 end,
       'access',a.art_access,'clubTier',case when a.art_access='club' then a.club_tier end))
       order by a.likes desc,a.published_at desc,a.art_id desc)
   from (
     select p.art_id,p.title,p.art_access,p.club_tier,p.published_at,
      (select count(*) from studio_private.feed_likes l where l.post_id=p.feed_id) likes
     from studio_private.published_art p
     join studio_private.artworks w on w.id=p.art_id
     where not exists(select 1 from studio_private.launch_hidden h where h.kind='art' and h.id=p.art_id)
       and (p.art_access='free' or (p.art_access in ('club','paid') and exists
        (select 1 from studio_private.art_teasers_v2 t where t.revision_id=w.current_revision_id)))
     order by likes desc,p.published_at desc,p.art_id desc limit 5
   ) a
  ),'[]'::jsonb));
 end if;
 if p_op='summary' then
  if jsonb_typeof(p_data->'ids') is distinct from 'array' or jsonb_array_length(p_data->'ids') not between 1 and 40 then raise exception 'INVALID_REQUEST'; end if;
  select coalesce(jsonb_agg(studio_private.feed_engagement_summary(value::uuid,p_actor)), '[]'::jsonb) into items
   from (select distinct value from jsonb_array_elements_text(p_data->'ids')) x
   where studio_private.feed_post_is_live(value::uuid);
  return jsonb_build_object('items',items);
 end if;
 p=(p_data->>'postId')::uuid;
 if not studio_private.feed_post_is_live(p) then raise exception 'POST_NOT_FOUND'; end if;
 if p_op='list' then
  cid=(p_data->>'after')::uuid;
  if cid is not null then
   select created_at into ts from studio_private.feed_comments where id=cid and post_id=p and hidden_at is null;
   if not found then raise exception 'INVALID_CURSOR'; end if;
  end if;
  with chosen as (
   select id,body,author,created_at,row_number() over(order by created_at desc,id desc) as rn
    from studio_private.feed_comments where post_id=p and hidden_at is null
      and (cid is null or (created_at,id)<(ts,cid)) order by created_at desc,id desc limit 21)
  select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',id,'body',body,'author',author,'createdAt',created_at) order by rn) filter(where rn<=20),'[]'::jsonb),
    'nextCursor',case when count(*)>20 then max(id::text) filter(where rn=20) else null end) into items from chosen;
  return items;
 end if;
 if p_actor is null then raise exception 'SESSION_REQUIRED'; end if;
 if p_op='like' then
  if exists(select from studio_private.feed_entries f join studio_private.artworks w on w.id=f.art_id
    join studio_private.art_revisions r on r.id=w.current_revision_id where f.id=p and r.art_access is distinct from 'free')
  then raise exception 'INVALID_REQUEST'; end if;
  if jsonb_typeof(p_data->'liked') is distinct from 'boolean' then raise exception 'INVALID_REQUEST'; end if;
  if (p_data->>'liked')::boolean then
   insert into studio_private.feed_likes(post_id,actor_id) values(p,p_actor) on conflict do nothing;
  else
   delete from studio_private.feed_likes where post_id=p and actor_id=p_actor;
  end if;
  return studio_private.feed_engagement_summary(p,p_actor);
 end if;
 if p_op='comment' then
  rid=(p_data->>'requestId')::uuid;
  n=btrim(p_data->>'body'); author_name=coalesce(nullif(btrim(p_data->>'author'),''),'Читатель');
  if rid is null or n is null or char_length(n) not between 1 and 1000 or char_length(author_name)>40 then raise exception 'INVALID_COMMENT'; end if;
  perform pg_advisory_xact_lock(hashtextextended('foxie-comments:'||p_actor::text,0));
  select * into c from studio_private.feed_comments where actor_id=p_actor and request_id=rid;
  if found then
   if c.post_id<>p or c.body<>n or c.hidden_at is not null then raise exception 'REQUEST_CONFLICT'; end if;
  else
   if (select count(*) from studio_private.feed_comments where actor_id=p_actor and created_at>=now()-interval '1 minute')>=6 then raise exception 'RATE_LIMITED'; end if;
   insert into studio_private.feed_comments(post_id,actor_id,request_id,body,author) values(p,p_actor,rid,n,author_name) returning * into c;
  end if;
  return jsonb_build_object('item',jsonb_build_object('id',c.id,'body',c.body,'author',c.author,'createdAt',c.created_at),
   'summary',studio_private.feed_engagement_summary(p,p_actor));
 end if;
 raise exception 'INVALID_REQUEST';
end $function$
;
commit;
