-- Applied through Supabase migration credit_reservations_and_admin on 2026-11-30.
-- Existing tables/data are preserved. All privileged functions are service-role only.
alter table public.generations add column if not exists status text not null default 'completed' check(status in ('pending','completed','failed'));
alter table public.generations add column if not exists credit_cost integer not null default 0 check(credit_cost>=0);
alter table public.generations add column if not exists error_code text;
alter table public.generations add column if not exists completed_at timestamptz;
alter table public.generations add column if not exists expires_at timestamptz;
alter table public.credit_transactions add column if not exists request_key text;
alter table public.credit_transactions add column if not exists balance_after integer;
alter table public.credit_transactions add column if not exists actor_id uuid references auth.users(id);
create unique index if not exists credit_transaction_request_key on public.credit_transactions(request_key) where request_key is not null;
create index if not exists pending_generation_expiration on public.generations(expires_at) where status='pending';
create index if not exists generation_user_created on public.generations(user_id,created_at desc);
create index if not exists saved_content_user_created on public.saved_contents(user_id,created_at desc,id desc);

create or replace function public.reserve_generation(p_user_id uuid,p_request_id uuid,p_tool text,p_input jsonb,p_cost integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare g public.generations; balance integer;
begin
  if p_cost < 1 or p_cost > 100 or p_tool not in ('anuncio','mensagem','vender-hoje') or p_input is null or octet_length(p_input::text)>16000 then raise exception 'INVALID_REQUEST'; end if;
  -- A unique generation ID serializes retries. Only the winner debits the balance.
  insert into public.generations(id,user_id,tool,input,status,credit_cost,expires_at)
  values(p_request_id,p_user_id,p_tool,p_input,'pending',p_cost,now()+interval '5 minutes') on conflict(id) do nothing;
  if not found then
    select * into g from public.generations where id=p_request_id for update;
    if g.user_id<>p_user_id or g.tool<>p_tool or g.input<>p_input then raise exception 'REQUEST_CONFLICT'; end if;
    return jsonb_build_object('state',g.status,'output',g.output,'error_code',g.error_code,'reused',true);
  end if;
  update public.profiles set credits=credits-p_cost where id=p_user_id and credits>=p_cost returning credits into balance;
  if not found then raise exception 'INSUFFICIENT_CREDITS'; end if;
  if (select count(*) from public.generations where user_id=p_user_id and status='pending')>2 or (select count(*) from public.generations where user_id=p_user_id and created_at>now()-interval '1 minute')>5 then raise exception 'RATE_LIMIT'; end if;
  insert into public.credit_transactions(user_id,amount,reason,request_key,balance_after)
  values(p_user_id,-p_cost,'Geração de conteúdo com IA','generation:'||p_request_id||':reserve',balance);
  return jsonb_build_object('state','pending','reused',false,'credits',balance);
end $$;

create or replace function public.finish_generation(p_user_id uuid,p_request_id uuid,p_output text,p_error_code text default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare g public.generations; balance integer;
begin
  select * into g from public.generations where id=p_request_id and user_id=p_user_id for update;
  if not found then raise exception 'GENERATION_NOT_FOUND'; end if;
  if g.status<>'pending' then return jsonb_build_object('state',g.status,'output',g.output,'error_code',g.error_code); end if;
  if p_error_code is null and (p_output is null or length(trim(p_output))=0 or length(p_output)>30000) then raise exception 'INVALID_OUTPUT'; end if;
  if p_error_code is null then
    update public.generations set status='completed',output=jsonb_build_object('text',p_output),completed_at=now() where id=g.id;
    insert into public.usage_logs(user_id,tool,credits) values(p_user_id,g.tool,g.credit_cost);
  else
    update public.profiles set credits=credits+g.credit_cost where id=p_user_id returning credits into balance;
    if not found then raise exception 'PROFILE_NOT_FOUND'; end if;
    insert into public.credit_transactions(user_id,amount,reason,request_key,balance_after)
    values(p_user_id,g.credit_cost,'Reembolso de geração não concluída','generation:'||g.id||':refund',balance);
    update public.generations set status='failed',error_code=left(p_error_code,80),completed_at=now() where id=g.id;
  end if;
  return (select jsonb_build_object('state',status,'output',output,'error_code',error_code) from public.generations where id=g.id);
end $$;

create or replace function public.expire_generation_reservations(p_user_id uuid default null)
returns integer language plpgsql security invoker set search_path = '' as $$
declare g record; total integer:=0;
begin
  -- Bounded batch with SKIP LOCKED avoids blocking active completions.
  for g in select id,user_id from public.generations where status='pending' and expires_at<now() and (p_user_id is null or user_id=p_user_id) order by expires_at limit 100 for update skip locked loop
    perform public.finish_generation(g.user_id,g.id,null,'RESERVATION_EXPIRED'); total:=total+1;
  end loop;
  return total;
end $$;

create or replace function public.admin_grant_credits(p_actor_id uuid,p_user_id uuid,p_amount integer,p_request_id uuid,p_reason text)
returns integer language plpgsql security invoker set search_path = '' as $$
declare balance integer; previous public.credit_transactions;
begin
  if not exists(select 1 from auth.users where id=p_actor_id and raw_app_meta_data->>'role'='admin') then raise exception 'ADMIN_REQUIRED'; end if;
  if p_amount<1 or p_amount>100000 or length(trim(p_reason))<3 or length(p_reason)>200 then raise exception 'INVALID_GRANT'; end if;
  -- Serialize grants for a profile; replay never credits twice.
  select credits into balance from public.profiles where id=p_user_id for update;
  if not found then raise exception 'PROFILE_NOT_FOUND'; end if;
  select * into previous from public.credit_transactions where request_key='admin:'||p_request_id;
  if found then
    if previous.user_id<>p_user_id or previous.amount<>p_amount or previous.actor_id<>p_actor_id then raise exception 'REQUEST_CONFLICT'; end if;
    return balance;
  end if;
  update public.profiles set credits=credits+p_amount where id=p_user_id returning credits into balance;
  insert into public.credit_transactions(user_id,amount,reason,request_key,balance_after,actor_id) values(p_user_id,p_amount,trim(p_reason),'admin:'||p_request_id,balance,p_actor_id);
  return balance;
end $$;

revoke all on function public.reserve_generation(uuid,uuid,text,jsonb,integer) from public,anon,authenticated;
revoke all on function public.finish_generation(uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.expire_generation_reservations(uuid) from public,anon,authenticated;
revoke all on function public.admin_grant_credits(uuid,uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_generation(uuid,uuid,text,jsonb,integer) to service_role;
grant execute on function public.finish_generation(uuid,uuid,text,text) to service_role;
grant execute on function public.expire_generation_reservations(uuid) to service_role;
grant execute on function public.admin_grant_credits(uuid,uuid,integer,uuid,text) to service_role;

grant select(id,raw_app_meta_data) on auth.users to service_role;

-- Stale reservations are refunded even when the browser never retries.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('criarte-expire-credit-reservations','* * * * *','select public.expire_generation_reservations(null);');

create index if not exists credit_transactions_actor_id_idx on public.credit_transactions(actor_id);
create index if not exists subscriptions_plan_id_idx on public.subscriptions(plan_id);
