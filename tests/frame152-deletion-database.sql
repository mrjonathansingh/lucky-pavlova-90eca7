-- ONLY synthetic UUIDs inside one rolled-back transaction. Run on isolated beta.
begin;
insert into auth.users(id,email,aud,role,email_confirmed_at) values
('11111111-1520-4000-8000-000000000001','frame152-fixture-a@example.invalid','authenticated','authenticated',now()),
('11111111-1520-4000-8000-000000000002','frame152-fixture-b@example.invalid','authenticated','authenticated',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1520-4000-8000-000000000001',true),
 set_config('request.jwt.claims','{"sub":"11111111-1520-4000-8000-000000000001","role":"authenticated","is_anonymous":false}',true);
do $fixture$
declare a uuid:='11111111-1520-4000-8000-000000000001'; b uuid:='11111111-1520-4000-8000-000000000002';
 old_receipt uuid; receipt uuid; snap jsonb:='{"schema":1,"library":[{"id":"1","title":"Sample anime","watched":2}],"metadata":{},"hunter":{"seriesRatings":{},"seasonRatings":{},"seriesNotes":{},"seasonNotes":{},"shelves":[],"rewatches":{}}}';
begin
 if public.frame147_commit(a,0,snap)->>'revision' is distinct from '1' then raise exception 'Save failed'; end if;
 if public.frame147_commit(a,1,jsonb_set(snap,'{library,0,watched}','4'))->>'revision' is distinct from '2' then raise exception 'Second save failed'; end if;
 perform public.frame148_set_deletion(a,true);
 old_receipt:=(public.frame148_deletion_status(a)->>'receipt')::uuid;
 if old_receipt is null or public.frame152_receipt_complete(old_receipt) then raise exception 'Invalid pending receipt'; end if;
 perform public.frame148_set_deletion(a,true);
 if (public.frame148_deletion_status(a)->>'receipt')::uuid is distinct from old_receipt then raise exception 'Pending receipt changed'; end if;
 perform public.frame148_set_deletion(a,false);
 if public.frame148_deletion_status(a)->>'receipt' is not null then raise exception 'Cancelled receipt exposed'; end if;
 perform public.frame148_set_deletion(a,true);
 receipt:=(public.frame148_deletion_status(a)->>'receipt')::uuid;
 if receipt is null or receipt=old_receipt then raise exception 'Receipt not rotated'; end if;
 perform set_config('frame152.fixture_receipt',receipt::text,true);
 perform set_config('frame152.fixture_old_receipt',old_receipt::text,true);
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','is_anonymous',false)::text,true);
 if public.frame148_deletion_status(a) is not null then raise exception 'Cross-account receipt visible'; end if;
 if has_function_privilege('authenticated','frame147_private.process_deletion(uuid,uuid,text)','execute')
 or has_function_privilege('anon','frame147_private.process_deletion(uuid,uuid,text)','execute')
 or has_function_privilege('service_role','frame147_private.process_deletion(uuid,uuid,text)','execute')
 or has_table_privilege('anon','frame152_receipts_private.completed','select')
 or has_table_privilege('authenticated','frame152_receipts_private.completed','select') then raise exception 'Unsafe processor or receipt grants'; end if;
end $fixture$;
reset role;
do $fixture$
declare a uuid:='11111111-1520-4000-8000-000000000001'; b uuid:='11111111-1520-4000-8000-000000000002';
 receipt uuid:=current_setting('frame152.fixture_receipt')::uuid; old_receipt uuid:=current_setting('frame152.fixture_old_receipt')::uuid;
begin
 if frame147_private.process_deletion(a,old_receipt,'DELETE ONE FRAME ACCOUNT') then raise exception 'Stale receipt deleted account'; end if;
 if frame147_private.process_deletion(b,receipt,'DELETE ONE FRAME ACCOUNT') then raise exception 'Wrong account deleted'; end if;
 begin
  perform frame147_private.process_deletion(a,receipt,'WRONG');raise exception 'Missing confirmation accepted';
 exception when invalid_authorization_specification then null; end;
 if not frame147_private.process_deletion(a,receipt,'DELETE ONE FRAME ACCOUNT') then raise exception 'Processing failed'; end if;
 if exists(select 1 from auth.users where id=a) or not exists(select 1 from auth.users where id=b) then raise exception 'Owner deletion wrong'; end if;
 if frame147_private.process_deletion(a,receipt,'DELETE ONE FRAME ACCOUNT') then raise exception 'Repeat deleted'; end if;
 if public.frame152_receipt_complete(old_receipt) or not public.frame152_receipt_complete(receipt) then raise exception 'Receipt state wrong'; end if;
end $fixture$;
set local role anon;
do $fixture$
begin
 if not public.frame152_receipt_complete(current_setting('frame152.fixture_receipt')::uuid) then raise exception 'Guest confirmation failed'; end if;
 if public.frame152_receipt_complete('11111111-1520-4000-8000-000000000099') then raise exception 'Unknown receipt confirmed'; end if;
end $fixture$;
reset role;
select 'PASS: synthetic request, cancellation/re-request receipt rotation, ownership, admin authorization, wrong/stale receipt rejection, cascade, guest confirmation, repeat safe' as result;
rollback;
