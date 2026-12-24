-- FRAME 148 isolated beta: owner-only request to delete the account and cloud
-- data. A request is NOT deletion. It remains pending until properly processed.
-- Do not expose admin keys, modify auth settings or delete any actual account.
begin;
create table frame147_private.account_deletion_requests (
 user_id uuid primary key references auth.users(id) on delete cascade,
 status text not null check(status in ('pending','cancelled')),
 requested_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table frame147_private.account_deletion_requests enable row level security;
revoke all on frame147_private.account_deletion_requests from public,anon,authenticated;
grant select on frame147_private.account_deletion_requests to authenticated;
create policy frame148_owner_requests on frame147_private.account_deletion_requests for select to authenticated
 using (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create function public.frame148_deletion_status(p_owner uuid) returns jsonb
 language sql stable security invoker set search_path = ''
 as $$
 select case when auth.uid()=p_owner and coalesce(auth.jwt()->>'is_anonymous','false')<>'true'
   then coalesce((select jsonb_build_object('status',status,'requested_at',requested_at,'updated_at',updated_at)
      from frame147_private.account_deletion_requests where user_id=p_owner),jsonb_build_object('status','none'))
   else null end
 $$;
create function frame147_private.set_deletion_request(p_owner uuid,p_pending boolean) returns jsonb
 language plpgsql security definer set search_path = ''
 as $$
 declare caller uuid:=auth.uid(); result jsonb;
 begin
  if caller is null or caller is distinct from p_owner or p_pending is null
    or coalesce(auth.jwt()->>'is_anonymous','false')='true'
    or not exists(select 1 from auth.users where id=caller and email_confirmed_at is not null)
    then raise exception 'Verified account required' using errcode='28000'; end if;
  -- Serialize against cloud commits for the same owner, even across old clients.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('frame148:'||caller::text,0));
  if p_pending then
   insert into frame147_private.account_deletion_requests(user_id,status)
    values(caller,'pending') on conflict(user_id) do update
    set status='pending',requested_at=case when account_deletion_requests.status='pending'
       then account_deletion_requests.requested_at else now() end,updated_at=now();
  else
   update frame147_private.account_deletion_requests set status='cancelled',updated_at=now()
    where user_id=caller and status='pending';
  end if;
  select jsonb_build_object('status',status,'requested_at',requested_at,'updated_at',updated_at)
   into result from frame147_private.account_deletion_requests where user_id=caller;
  return coalesce(result,jsonb_build_object('status','none'));
 end $$;
create function public.frame148_set_deletion(p_owner uuid,p_pending boolean) returns jsonb
 language sql security invoker set search_path = ''
 as $$ select frame147_private.set_deletion_request(p_owner,p_pending) $$;
revoke all on function frame147_private.set_deletion_request(uuid,boolean),public.frame148_deletion_status(uuid),public.frame148_set_deletion(uuid,boolean)
 from public,anon,authenticated;
grant execute on function frame147_private.set_deletion_request(uuid,boolean),public.frame148_deletion_status(uuid),public.frame148_set_deletion(uuid,boolean) to authenticated;

-- Once an owner requests deletion, do not allow any new cloud snapshots.
-- Reads and exports remain available; cancellation permits future opt-in sync.
create function frame147_private.block_pending_deletion() returns trigger
 language plpgsql security invoker set search_path = ''
 as $$
 begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('frame148:'||new.user_id::text,0));
  if exists(select 1 from frame147_private.account_deletion_requests
     where user_id=new.user_id and status='pending') then
    raise exception 'Account deletion pending; cloud updates paused' using errcode='55000';
  end if;
  return new;
 end $$;
revoke all on function frame147_private.block_pending_deletion() from public,anon,authenticated;
create trigger frame148_block_pending_deletion before insert or update on public.frame147_state
 for each row execute function frame147_private.block_pending_deletion();
commit;
