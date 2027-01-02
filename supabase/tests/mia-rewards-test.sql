begin;
do $test$
declare u uuid:=gen_random_uuid(); s jsonb; t uuid; f bigint;
begin
 insert into auth.users(id) values(u);
 perform set_config('request.jwt.claim.sub',u::text,true);
 insert into studio_private.mia_pool select id from studio_private.mia_catalog where art_access='club' limit 2 on conflict do nothing;
 s:=public.foxie_mia_state(true);t:=(s->>'target')::uuid;
 if t is null then raise exception 'need two club fixtures';end if;
 perform public.foxie_mia_begin((s->>'seq')::bigint,1,false);
 begin
 perform public.foxie_mia_round((s->>'seq')::bigint,true,'{"moves":[{"type":"pick","ids":[0]}]}');
 raise exception 'false win accepted';
 exception when others then if sqlerrm<>'INVALID_OUTCOME' then raise;end if;end;
 for i in 1..6 loop perform public.foxie_mia_begin((s->>'seq')::bigint,1,false); s:=public.foxie_mia_round((s->>'seq')::bigint,i not in(3,6),case when i not in(3,6) then '{"moves":[{"type":"pick","ids":[1]}]}'::jsonb else '{"moves":[{"type":"pick","ids":[0]},{"type":"pick","ids":[2]}]}'::jsonb end);end loop;
 s:=public.foxie_mia_state(true);
 if (s->>'target')::uuid=t or s->>'wins'<>'0' or s->>'losses'<>'0' then raise exception 'reset';end if;
 t:=(s->>'target')::uuid; f:=(s->>'seq')::bigint;
 for i in 1..6 loop perform public.foxie_mia_begin((s->>'seq')::bigint,1,false); s:=public.foxie_mia_round((s->>'seq')::bigint,i<>4,case when i <>4 then '{"moves":[{"type":"pick","ids":[1]}]}'::jsonb else '{"moves":[{"type":"pick","ids":[0]},{"type":"pick","ids":[2]}]}'::jsonb end);end loop;
 if public.foxie_studio_art_club_read('preview',u,t) is not null or jsonb_array_length(public.foxie_mia_state(false)->'album')<>1 then raise exception 'reward';end if;
if has_function_privilege('anon','public.foxie_mia_state(boolean)','EXECUTE') then raise exception 'anon'; end if;end $test$;
rollback;