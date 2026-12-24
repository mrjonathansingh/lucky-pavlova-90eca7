-- Rollback-only tests: no real user is deleted or modified.
begin;
insert into auth.users(id,email,aud,role,email_confirmed_at) values
('11111111-1480-4000-8000-000000000001','frame148-fixture-a@example.invalid','authenticated','authenticated',now()),
('11111111-1480-4000-8000-000000000002','frame148-fixture-b@example.invalid','authenticated','authenticated',now()),
('11111111-1480-4000-8000-000000000003','frame148-fixture-c@example.invalid','authenticated','authenticated',null);
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1480-4000-8000-000000000001',true),
 set_config('request.jwt.claims','{"sub":"11111111-1480-4000-8000-000000000001","role":"authenticated","is_anonymous":false}',true);
do $fixture$
declare a uuid:='11111111-1480-4000-8000-000000000001'; b uuid:='11111111-1480-4000-8000-000000000002'; c uuid:='11111111-1480-4000-8000-000000000003';
 snap jsonb:='{"schema":1,"library":[{"id":"1","title":"Sample anime","watched":2}],"metadata":{},"hunter":{"seriesRatings":{},"seasonRatings":{},"seriesNotes":{},"seasonNotes":{},"shelves":[],"rewatches":{}}}';
 result jsonb;
begin
 if public.frame148_deletion_status(a)->>'status' is distinct from 'none' then raise exception 'Unexpected initial status'; end if;
 if public.frame147_commit(a,0,snap)->>'revision' is distinct from '1' then raise exception 'Initial save failed'; end if;
 if public.frame148_set_deletion(a,true)->>'status' is distinct from 'pending' then raise exception 'Request not saved'; end if;
 if public.frame148_set_deletion(a,true)->>'status' is distinct from 'pending' then raise exception 'Repeat request failed'; end if;
 if public.frame148_deletion_status(a)->>'status' is distinct from 'pending' then raise exception 'Status mismatch'; end if;
 if public.frame147_read(a)->'snapshot' is distinct from snap or jsonb_array_length(public.frame147_history(a))<>1 then raise exception 'Pending request erased backup'; end if;
 begin
  perform public.frame147_commit(a,1,jsonb_set(snap,'{library,0,watched}','4'));
  raise exception 'Pending deletion write accepted';
 exception when object_not_in_prerequisite_state then null;
 end;
 if public.frame147_revision(a)<>1 then raise exception 'Paused commit changed revision'; end if;
 if public.frame148_set_deletion(a,false)->>'status' is distinct from 'cancelled' then raise exception 'Cancellation failed'; end if;
 if public.frame147_commit(a,1,jsonb_set(snap,'{library,0,watched}','4'))->>'revision' is distinct from '2' then raise exception 'Sync not resumed after cancel'; end if;
 if public.frame147_history(a)->1->'snapshot' is distinct from snap then raise exception 'History lost on cancel'; end if;
 if has_table_privilege('authenticated','frame147_private.account_deletion_requests','INSERT') or has_table_privilege('authenticated','frame147_private.account_deletion_requests','UPDATE') or has_table_privilege('authenticated','frame147_private.account_deletion_requests','DELETE') or has_function_privilege('anon','public.frame148_set_deletion(uuid,boolean)','EXECUTE') then raise exception 'Unexpected write privileges'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','is_anonymous',false)::text,true);
 if public.frame148_deletion_status(a) is not null or (select count(*) from frame147_private.account_deletion_requests where user_id=a)<>0 then raise exception 'Cross-account request visible'; end if;
 begin
  perform public.frame148_set_deletion(a,true);raise exception 'Cross-account deletion request accepted';
 exception when invalid_authorization_specification then null; end;
 -- Request when no cloud save exists also blocks an initial upload.
 if public.frame148_set_deletion(b,true)->>'status' is distinct from 'pending' then raise exception 'New account request failed'; end if;
 begin
  perform public.frame147_commit(b,0,snap);raise exception 'Initial upload accepted during pending deletion';
 exception when object_not_in_prerequisite_state then null; end;
 if public.frame147_revision(b)<>0 then raise exception 'Unexpected upload'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','is_anonymous',true)::text,true);
 if public.frame148_deletion_status(b) is not null then raise exception 'Anonymous request visible'; end if;
 begin
  perform public.frame148_set_deletion(b,false);raise exception 'Anonymous cancel accepted';
 exception when invalid_authorization_specification then null; end;
 perform set_config('request.jwt.claim.sub',c::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated','is_anonymous',false)::text,true);
 begin
  perform public.frame148_set_deletion(c,true);raise exception 'Unverified account request accepted';
 exception when invalid_authorization_specification then null; end;
end $fixture$;
reset role;
select 'PASS: verified owner request, idempotence, no automatic deletion, cloud write pause, cancellation, intact backups, new-account pause, RLS isolation, no direct write grants, anonymous and unverified rejection' as result;
rollback;
