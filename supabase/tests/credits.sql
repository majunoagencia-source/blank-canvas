begin;
insert into auth.users(id,email,raw_app_meta_data) values ('92cb3414-7089-4f3a-b4b5-4a752eb08021','credit-tests@example.invalid','{"role":"admin"}');
insert into public.profiles(id,credits) values ('92cb3414-7089-4f3a-b4b5-4a752eb08021',2);
set local role service_role;
do $$ declare r jsonb; b integer; u uuid:='92cb3414-7089-4f3a-b4b5-4a752eb08021'; a uuid:='92cb3414-7089-4f3a-b4b5-4a752eb08101'; c uuid:='92cb3414-7089-4f3a-b4b5-4a752eb08102'; d uuid:='92cb3414-7089-4f3a-b4b5-4a752eb08103'; begin
  perform public.reserve_generation(u,a,'anuncio','{}',1);
  r:=public.reserve_generation(u,a,'anuncio','{}',1);
  select credits into b from public.profiles where id=u;
  if b<>1 or r->>'reused'<>'true' then raise exception 'Duplicate charge'; end if;
  perform public.finish_generation(u,a,null,'PROVIDER_ERROR');
  perform public.finish_generation(u,a,null,'PROVIDER_ERROR');
  select credits into b from public.profiles where id=u;
  if b<>2 then raise exception 'Refund failed or duplicated'; end if;
  perform public.reserve_generation(u,c,'mensagem','{}',1);
  perform public.finish_generation(u,c,'Texto de teste',null);
  perform public.finish_generation(u,c,'Texto de teste',null);
  if (select count(*) from public.usage_logs where user_id=u)<>1 then raise exception 'Duplicate usage'; end if;
  perform public.reserve_generation(u,d,'anuncio','{}',1);
  begin
    perform public.reserve_generation(u,'92cb3414-7089-4f3a-b4b5-4a752eb08104','anuncio','{}',1);
    raise exception 'Negative balance allowed';
  exception when raise_exception then if sqlerrm<>'INSUFFICIENT_CREDITS' then raise; end if; end;
  if exists(select 1 from public.generations where id='92cb3414-7089-4f3a-b4b5-4a752eb08104') then raise exception 'Failed reserve was not rolled back'; end if;
  update public.generations set expires_at=now()-interval '1 minute' where id=d;
  perform public.expire_generation_reservations(null);
  perform public.expire_generation_reservations(null);
  select credits into b from public.profiles where id=u;
  if b<>1 then raise exception 'Expiry refund failed'; end if;
  perform public.admin_grant_credits(u,u,5,'92cb3414-7089-4f3a-b4b5-4a752eb08201','Teste administrativo');
  perform public.admin_grant_credits(u,u,5,'92cb3414-7089-4f3a-b4b5-4a752eb08201','Teste administrativo');
  select credits into b from public.profiles where id=u;
  if b<>6 then raise exception 'Admin grant duplicate'; end if;
end $$;
reset role;
set local role authenticated;
do $$ begin
  begin
    perform public.reserve_generation('92cb3414-7089-4f3a-b4b5-4a752eb08021','92cb3414-7089-4f3a-b4b5-4a752eb08105','anuncio','{}',1);
    raise exception 'Client can reserve credits';
  exception when insufficient_privilege then null; end;
end $$;
select 'PASS: replay, single refund, usage, insufficient balance rollback, expiry, admin grant, client access denied' as validation;
rollback;
