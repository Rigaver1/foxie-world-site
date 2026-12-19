-- Studio handoff: a temporary, high-entropy bearer code, not a password or session.
create table studio_private.reader_manual_resets (
 user_id uuid primary key references auth.users(id) on delete cascade,
 issued_by uuid not null,
 digest_hex text not null unique check (digest_hex ~ '^[0-9a-f]{64}$'),
 issued_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 used_at timestamptz
);
alter table studio_private.reader_manual_resets enable row level security;
revoke all on studio_private.reader_manual_resets from public,anon,authenticated,service_role;

create function public.foxie_manual_reset_v1(
 op text, actor uuid default null, sid uuid default null, target uuid default null, proof text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 req studio_private.reader_manual_resets%rowtype;
 reader uuid;
begin
 if op in ('status','issue','revoke') then
  if not exists(select from public.foxie_studio_admins a join auth.sessions s on s.user_id=a.user_id
   where a.user_id=actor and s.id=sid and (s.not_after is null or s.not_after>now())) then return null; end if;
  reader:=target;
 elsif op in ('consume','changed','rejected') then
  if proof is null or proof !~ '^[a-f0-9]{64}$' then return null; end if;
  select * into req from studio_private.reader_manual_resets where digest_hex=proof for update;
  if not found then return null; end if;
  reader:=req.user_id;
 else return null;
 end if;
 if not exists(select from auth.users u where u.id=reader and u.raw_app_meta_data->>'foxie_nickname'='true'
    and u.email ~ '^nick-[0-9a-f]{32}@accounts\.miafan\.invalid$' and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until<=now()))
    or exists(select from public.foxie_studio_admins where user_id=reader)
    or exists(select from auth.mfa_factors where user_id=reader and status='verified') then return null; end if;
 if op='consume' then
  if req.used_at is not null or req.expires_at<=now() or
   not exists(select from public.foxie_studio_admins where user_id=req.issued_by) then return null; end if;
  update studio_private.reader_manual_resets set used_at=now() where user_id=reader;
  return jsonb_build_object('reader',reader);
 elsif op='rejected' then
  if req.used_at is null or req.expires_at<=now() then return null;end if;
  update studio_private.reader_manual_resets set used_at=null where user_id=reader;
  return jsonb_build_object('ok',true);
 elsif op='changed' then
  if req.used_at is null then return null;end if;
  -- A successful reset invalidates older recovery credentials, not newly issued ones.
  delete from studio_private.reader_recovery_codes where user_id=reader and expires_at-interval '365 days'<=req.used_at;
  delete from studio_private.reader_vk_resets where user_id=reader and expires_at-interval '15 minutes'<=req.used_at;
  return jsonb_build_object('ok',true);
 elsif op='issue' then
  if proof is null or proof !~ '^[a-f0-9]{64}$' then return null;end if;
  insert into studio_private.reader_manual_resets(user_id,issued_by,digest_hex)
   values(reader,actor,proof)
   on conflict(user_id) do update set issued_by=actor,digest_hex=proof,issued_at=now(),expires_at=now()+interval '24 hours',used_at=null;
 elsif op='revoke' then
  delete from studio_private.reader_manual_resets where user_id=reader and used_at is null;
 end if;
 select * into req from studio_private.reader_manual_resets where user_id=reader;
 return jsonb_build_object('issued',req.issued_at,'expires',req.expires_at,'used',req.used_at);
end
$$;
revoke all on function public.foxie_manual_reset_v1(text,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.foxie_manual_reset_v1(text,uuid,uuid,uuid,text) to service_role;
