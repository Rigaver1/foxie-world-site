-- An invitation identifies a recovery request. It cannot authorize a password change.
create table studio_private.reader_vk_resets (
 user_id uuid primary key references auth.users(id) on delete cascade,
 request_id uuid not null unique default gen_random_uuid(),
 issued_by uuid not null,
 linked_at timestamptz not null,
 vk_user_id text not null,
 expires_at timestamptz not null default (now()+interval '15 minutes'),
 proof_hash text,
 proof_until timestamptz,
 used_at timestamptz
);
alter table studio_private.reader_vk_resets enable row level security;
revoke all on studio_private.reader_vk_resets from public,anon,authenticated,service_role;

create function public.foxie_vk_reset_v1(
 op text, actor uuid default null, sid uuid default null, target uuid default null,
 invitation uuid default null, vk text default null, proof text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 link public.foxie_vk_identity_links%rowtype;
 req studio_private.reader_vk_resets%rowtype;
 backup studio_private.reader_recovery_codes%rowtype;
 reader uuid;
begin
 -- Settle a reserved ticket once. A failed password update must not erase the backup code.
 if op in ('changed','rejected') then
  update studio_private.reader_vk_resets set
   proof_hash=case when op='changed' then null else proof_hash end,
   used_at=case when op='rejected' then null else used_at end
   where request_id=invitation and proof_hash=proof and used_at is not null returning * into req;
  if not found then return null;end if;
  if op='changed' then
   delete from studio_private.reader_recovery_codes where user_id=req.user_id and expires_at-interval '365 days'<=req.used_at;
  end if;
  return jsonb_build_object('ok',true);
 end if;
 if op in ('status','invite','cancel','revoke') then
  if not exists(select from public.foxie_studio_admins a join auth.sessions s on s.user_id=a.user_id
   where a.user_id=actor and s.id=sid and (s.not_after is null or s.not_after>now())) then return null; end if;
  reader:=target;
 elsif op in ('start','verify','consume') then
  select * into req from studio_private.reader_vk_resets where request_id=invitation for update;
  if not found or req.used_at is not null or req.expires_at<=now() or
   not exists(select from public.foxie_studio_admins where user_id=req.issued_by) then return null; end if;
  reader:=req.user_id;
 else return null;
 end if;
 if not exists(select from auth.users u where u.id=reader and u.raw_app_meta_data->>'foxie_nickname'='true'
    and u.email ~ '^nick-[0-9a-f]{32}@accounts\.miafan\.invalid$' and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until<=now()))
    or exists(select from public.foxie_studio_admins where user_id=reader)
    or exists(select from auth.mfa_factors where user_id=reader and status='verified') then return null; end if;
 select * into link from public.foxie_vk_identity_links where user_id=reader for share;
 if op in ('start','verify','consume') then
  if link.user_id is null or link.linked_at is distinct from req.linked_at or link.vk_user_id is distinct from req.vk_user_id then return null; end if;
  if op='start' then return jsonb_build_object('ok',true);end if;
  if proof is null or proof !~ '^[a-f0-9]{64}$' then return null;end if;
  if op='verify' then
   if vk is distinct from link.vk_user_id then return null;end if;
   update studio_private.reader_vk_resets set proof_hash=proof,proof_until=least(expires_at,now()+interval '5 minutes') where user_id=reader;
   return jsonb_build_object('ok',true);
  end if;
  if req.proof_hash is distinct from proof or req.proof_until is null or req.proof_until<=now() then return null;end if;
  update studio_private.reader_vk_resets set used_at=now() where user_id=reader;
  return jsonb_build_object('reader',reader);
 end if;
 if op='invite' then
  if link.user_id is null then return null;end if;
  insert into studio_private.reader_vk_resets(user_id,issued_by,linked_at,vk_user_id)
   values(reader,actor,link.linked_at,link.vk_user_id)
   on conflict(user_id) do update set request_id=excluded.request_id,issued_by=actor,linked_at=excluded.linked_at,
   vk_user_id=excluded.vk_user_id,expires_at=excluded.expires_at,proof_hash=null,proof_until=null,used_at=null;
 elsif op='cancel' then
  delete from studio_private.reader_vk_resets where user_id=reader and request_id=invitation and used_at is null;
 elsif op='revoke' then
  delete from studio_private.reader_recovery_codes where user_id=reader and used_at is null;
 end if;
 select * into backup from studio_private.reader_recovery_codes where user_id=reader;
 select * into req from studio_private.reader_vk_resets where user_id=reader;
 return jsonb_build_object('linked',link.user_id is not null,
  'issued',backup.expires_at-interval '365 days','expires',backup.expires_at,'used',backup.used_at,
  'lastReset',req.used_at,
  'request',case when req.used_at is null and req.expires_at>now() and req.vk_user_id=link.vk_user_id and req.linked_at=link.linked_at
   then jsonb_build_object('id',req.request_id,'until',req.expires_at) end);
end
$$;
revoke all on function public.foxie_vk_reset_v1(text,uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.foxie_vk_reset_v1(text,uuid,uuid,uuid,uuid,text,text) to service_role;
