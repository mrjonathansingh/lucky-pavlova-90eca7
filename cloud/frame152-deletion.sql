-- FRAME 152, isolated beta only. No account is deleted by installing this.
-- The processor is deliberately admin-only, one explicitly matched request at a time.
begin;
alter table frame147_private.account_deletion_requests
 add column receipt uuid not null default pg_catalog.gen_random_uuid() unique;

create schema frame152_receipts_private;
revoke all on schema frame152_receipts_private from public,anon,authenticated,service_role;
grant usage on schema frame152_receipts_private to anon,authenticated;
create table frame152_receipts_private.completed (
 receipt_hash bytea primary key check(octet_length(receipt_hash)=32),
 expires_at timestamptz not null
);
alter table frame152_receipts_private.completed enable row level security;
revoke all on frame152_receipts_private.completed from public,anon,authenticated,service_role;

-- Rotate the receipt after a cancellation/re-request. Repeating a pending request
-- does not invalidate the receipt the user already copied.
create function frame147_private.rotate_deletion_receipt() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if old.status='cancelled' and new.status='pending' then
  new.receipt:=pg_catalog.gen_random_uuid();
 end if;
 return new;
end $$;
revoke all on function frame147_private.rotate_deletion_receipt() from public,anon,authenticated,service_role;
create trigger frame152_rotate_receipt before update on frame147_private.account_deletion_requests
 for each row execute function frame147_private.rotate_deletion_receipt();

create or replace function public.frame148_deletion_status(p_owner uuid) returns jsonb
 language sql stable security invoker set search_path = '' as $$
 select case when auth.uid()=p_owner and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true'
 then coalesce((select jsonb_build_object('status',status,'requested_at',requested_at,'updated_at',updated_at,
   'receipt',case when status='pending' then receipt else null end)
   from frame147_private.account_deletion_requests where user_id=p_owner),jsonb_build_object('status','none'))
 else null end
$$;
-- Keep existing internal request mutation and permissions. Return the current
-- owner-only status from the same successful request transaction.
create or replace function public.frame148_set_deletion(p_owner uuid,p_pending boolean) returns jsonb
 language plpgsql security invoker set search_path='' as $$
begin
 perform frame147_private.set_deletion_request(p_owner,p_pending);
 return public.frame148_deletion_status(p_owner);
end $$;

-- Auth-less receipt confirmation intentionally reveals only one boolean, keyed
-- by an unguessable receipt. No identity, account data, or pending status.
create function frame152_receipts_private.is_complete(p_receipt uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select coalesce(exists(select 1 from frame152_receipts_private.completed
   where receipt_hash=pg_catalog.sha256(pg_catalog.uuid_send(p_receipt))
     and expires_at>pg_catalog.now()),false)
$$;
revoke all on function frame152_receipts_private.is_complete(uuid) from public,anon,authenticated,service_role;
grant execute on function frame152_receipts_private.is_complete(uuid) to anon,authenticated;
create function public.frame152_receipt_complete(p_receipt uuid) returns boolean
 language sql stable security invoker set search_path='' as $$
 select frame152_receipts_private.is_complete(p_receipt)
$$;
revoke all on function public.frame152_receipt_complete(uuid) from public,anon,authenticated,service_role;
grant execute on function public.frame152_receipt_complete(uuid) to anon,authenticated;

create function frame147_private.process_deletion(p_owner uuid,p_receipt uuid,p_confirm text) returns boolean
 language plpgsql security invoker set search_path='' as $$
 declare matched uuid;
begin
 if current_user<>'postgres' or p_owner is null or p_receipt is null
    or p_confirm is distinct from 'DELETE ONE FRAME ACCOUNT' then
  raise exception 'Administrative confirmation required' using errcode='28000';
 end if;
 -- Serialize with the existing owner request/cancel and snapshot-write lock.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('frame148:'||p_owner::text,0));
 select receipt into matched from frame147_private.account_deletion_requests
 where user_id=p_owner and status='pending' and receipt=p_receipt for update;
 if matched is null then return false; end if;
 -- Unexpected object storage must be reviewed by an administrator, not deleted blindly.
 if exists(select 1 from storage.objects where owner_id=p_owner::text or owner=p_owner) then
  raise exception 'Owned storage needs separate review' using errcode='55000';
 end if;
 -- Existing auth/session and all FRAME state/history/request foreign keys cascade.
 -- If any deletion, FK, or receipt write fails, the transaction rolls back.
 delete from auth.users where id=p_owner;
 if not found then raise exception 'Account missing' using errcode='55000'; end if;
 if exists(select 1 from public.frame147_state where user_id=p_owner)
 or exists(select 1 from public.frame147_backups where user_id=p_owner)
 or exists(select 1 from frame147_private.reverse_history where user_id=p_owner)
 or exists(select 1 from frame147_private.account_deletion_requests where user_id=p_owner)
 or exists(select 1 from auth.sessions where user_id=p_owner) then
  raise exception 'Cascade verification failed' using errcode='55000';
 end if;
 delete from frame152_receipts_private.completed where expires_at<=pg_catalog.now();
 insert into frame152_receipts_private.completed(receipt_hash,expires_at)
 values(pg_catalog.sha256(pg_catalog.uuid_send(p_receipt)),pg_catalog.now()+interval '30 days');
 return true;
end $$;
revoke all on function frame147_private.process_deletion(uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function frame147_private.process_deletion(uuid,uuid,text) to postgres;
commit;
