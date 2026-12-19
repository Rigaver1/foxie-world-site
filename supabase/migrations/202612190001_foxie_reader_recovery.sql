-- Only the recovery Edge Function may issue or consume a reader's backup code.
create table studio_private.reader_recovery_codes (
 user_id uuid primary key references auth.users(id) on delete cascade,
 digest_hex text not null check (digest_hex ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null,
 used_at timestamptz
);
alter table studio_private.reader_recovery_codes enable row level security;
revoke all on studio_private.reader_recovery_codes from public, anon, authenticated, service_role;

create function public.foxie_reader_recovery_v1(
 p_alias text, p_digest text, p_issue_for uuid, p_rejected_for uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
 reader uuid;
 consumed uuid;
begin
 if p_alias is null or p_alias !~ '^nick-[0-9a-f]{32}@accounts\.miafan\.invalid$'
    or p_digest is null or p_digest !~ '^[0-9a-f]{64}$' then return null; end if;
 select u.id into reader from auth.users u
 where u.email = p_alias and u.raw_app_meta_data->>'foxie_nickname'='true'
   and u.deleted_at is null and not u.is_anonymous
   and (u.banned_until is null or u.banned_until<=now())
   and not exists(select from public.foxie_studio_admins a where a.user_id=u.id)
   and not exists(select from auth.mfa_factors f where f.user_id=u.id and f.status='verified');
 if reader is null then return null; end if;
 -- Only a definitive password-policy rejection may reopen the same code.
 if p_rejected_for is not null then
   update studio_private.reader_recovery_codes set used_at=null
   where user_id=reader and reader=p_rejected_for and digest_hex=p_digest
     and used_at is not null and expires_at>now() returning user_id into consumed;
   return consumed;
 end if;
 if p_issue_for is not null then
   if reader<>p_issue_for then return null; end if;
   insert into studio_private.reader_recovery_codes(user_id,digest_hex,expires_at)
    values(reader,p_digest,now()+interval '365 days')
    on conflict(user_id) do update set digest_hex=excluded.digest_hex,expires_at=excluded.expires_at,used_at=null;
   return reader;
 end if;
 -- A concurrent request cannot consume the same code, even before Auth responds.
 update studio_private.reader_recovery_codes set used_at=now()
 where user_id=reader and digest_hex=p_digest and used_at is null and expires_at>now() returning user_id into consumed;
 return consumed;
end
$$;
revoke all on function public.foxie_reader_recovery_v1(text,text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.foxie_reader_recovery_v1(text,text,uuid,uuid) to service_role;
