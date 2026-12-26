-- Isolated beta only. No subscription endpoint, encryption key, title, or
-- watchlist information is stored. VAPID private key stays encrypted in Vault.
begin;
create schema frame153_push_private;
revoke all on schema frame153_push_private from public,anon,authenticated,service_role;
grant usage on schema frame153_push_private to service_role;
create table frame153_push_private.test_attempt (
 user_id uuid primary key references auth.users(id) on delete cascade,
 attempt_id uuid not null,
 requested_at timestamptz not null,
 window_start timestamptz not null,
 attempts smallint not null check(attempts between 1 and 5),
 status text not null check(status in ('queued','sending','accepted','failed','cancelled'))
);
alter table frame153_push_private.test_attempt enable row level security;
revoke all on frame153_push_private.test_attempt from public,anon,authenticated,service_role;

-- Private definer code is deliberately restricted to trusted server role and
-- exposed only through an invoker wrapper. Clients cannot retrieve a private key.
create function frame153_push_private.vapid(p_public text,p_private text) returns jsonb
 language plpgsql security definer set search_path='' as $$
 declare pair jsonb;
begin
 if (auth.jwt()->>'role') is distinct from 'service_role'
   or p_public is null or p_private is null
   or p_public !~ '^B[A-Za-z0-9_-]{86}$' or p_private !~ '^[A-Za-z0-9_-]{43}$'
 then raise exception 'Server authorization required' using errcode='28000';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('frame153-vapid',0));
 select decrypted_secret::jsonb into pair from vault.decrypted_secrets where name='frame153-beta-vapid';
 if pair is null then
  pair:=jsonb_build_object('publicKey',p_public,'privateKey',p_private);
  perform vault.create_secret(pair::text,'frame153-beta-vapid','FRAME beta Web Push signing key');
 end if;
 return pair;
end $$;
revoke all on function frame153_push_private.vapid(text,text) from public,anon,authenticated,service_role;
grant execute on function frame153_push_private.vapid(text,text) to service_role;
create function public.frame153_vapid(p_public text,p_private text) returns jsonb
 language sql security invoker set search_path='' as $$ select frame153_push_private.vapid(p_public,p_private) $$;
revoke all on function public.frame153_vapid(text,text) from public,anon,authenticated,service_role;
grant execute on function public.frame153_vapid(text,text) to service_role;

create function frame153_push_private.control(p_action text,p_owner uuid,p_session uuid,p_attempt uuid) returns text
 language plpgsql security definer set search_path='' as $$
 declare r frame153_push_private.test_attempt%rowtype; t timestamptz:=pg_catalog.clock_timestamp();
begin
 if (auth.jwt()->>'role') is distinct from 'service_role'
 or p_owner is null or p_session is null or p_action not in ('check','queue','claim','accepted','failed','cancel','status')
 then raise exception 'Server authorization required' using errcode='28000';end if;
 -- Deleted, signed-out, anonymous, unverified and pending-deletion accounts
 -- cannot accept new background tests, even if an old JWT remains unexpired.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('frame148:'||p_owner::text,0));
 if not exists(select 1 from auth.users where id=p_owner and email_confirmed_at is not null and coalesce(is_anonymous,false)=false)
 or not exists(select 1 from auth.sessions where id=p_session and user_id=p_owner)
 or exists(select 1 from frame147_private.account_deletion_requests where user_id=p_owner and status='pending')
 then return 'unauthorized';end if;
 if p_action='check' then return 'ready';end if;
 if p_attempt is null then return 'unknown';end if;
 select * into r from frame153_push_private.test_attempt where user_id=p_owner for update;
 if p_action='queue' then
  if r.user_id is null then
   insert into frame153_push_private.test_attempt(user_id,attempt_id,requested_at,window_start,attempts,status)
    values(p_owner,p_attempt,t,t,1,'queued');
  else
   if r.requested_at>t-interval '60 seconds' or (r.attempts>=5 and r.window_start>t-interval '24 hours') then return 'rate-limited';end if;
   update frame153_push_private.test_attempt set attempt_id=p_attempt,requested_at=t,
    attempts=case when window_start<=t-interval '24 hours' then 1 else attempts+1 end,
    window_start=case when window_start<=t-interval '24 hours' then t else window_start end,
    status='queued' where user_id=p_owner;
  end if;
  return 'queued';
 end if;
 if r.attempt_id is distinct from p_attempt then return 'unknown';end if;
 if r.status in ('queued','sending') and r.requested_at<t-interval '2 minutes' then return 'expired';end if;
 if p_action='status' then return r.status;end if;
 if p_action='cancel' and r.status='queued' then
   update frame153_push_private.test_attempt set status='cancelled' where user_id=p_owner;
   return 'cancelled';
 end if;
 if p_action='claim' and r.status='queued' and r.requested_at<=t-interval '15 seconds' then
   update frame153_push_private.test_attempt set status='sending' where user_id=p_owner;
   return 'sending';
 end if;
 if p_action='claim' then return 'not-claimed';end if;
 if p_action in ('accepted','failed') and r.status='sending' then
   update frame153_push_private.test_attempt set status=p_action where user_id=p_owner;
   return p_action;
 end if;
 return r.status;
end $$;
revoke all on function frame153_push_private.control(text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function frame153_push_private.control(text,uuid,uuid,uuid) to service_role;
create function public.frame153_test_control(p_action text,p_owner uuid,p_session uuid,p_attempt uuid default null) returns text
 language sql security invoker set search_path='' as $$ select frame153_push_private.control(p_action,p_owner,p_session,p_attempt) $$;
revoke all on function public.frame153_test_control(text,uuid,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.frame153_test_control(text,uuid,uuid,uuid) to service_role;
commit;
