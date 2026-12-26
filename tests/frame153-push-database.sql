-- No device endpoint and no actual push delivery. Synthetic users/sessions only.
begin;
insert into auth.users(id,email,aud,role,email_confirmed_at) values
('11111111-1530-4000-8000-000000000001','frame153-a@example.invalid','authenticated','authenticated',now()),
('11111111-1530-4000-8000-000000000002','frame153-b@example.invalid','authenticated','authenticated',now());
insert into auth.sessions(id,user_id) values
('21111111-1530-4000-8000-000000000001','11111111-1530-4000-8000-000000000001'),
('21111111-1530-4000-8000-000000000002','11111111-1530-4000-8000-000000000002');
do $fixture$
begin
 if has_function_privilege('authenticated','public.frame153_vapid(text,text)','execute') or has_function_privilege('anon','public.frame153_vapid(text,text)','execute')
 or has_function_privilege('authenticated','public.frame153_test_control(text,uuid,uuid,uuid)','execute')
 or has_table_privilege('authenticated','frame153_push_private.test_attempt','select') then raise exception 'Excess grants';end if;
end $fixture$;
set local role service_role;
select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $fixture$
declare a uuid:='11111111-1530-4000-8000-000000000001'; b uuid:='11111111-1530-4000-8000-000000000002';
 sa uuid:='21111111-1530-4000-8000-000000000001'; sb uuid:='21111111-1530-4000-8000-000000000002';
 one uuid:='31111111-1530-4000-8000-000000000001'; two uuid:='31111111-1530-4000-8000-000000000002';
begin
 if public.frame153_test_control('check',a,sa) is distinct from 'ready' then raise exception 'Verified session rejected';end if;
 if public.frame153_test_control('check',a,sb) is distinct from 'unauthorized' then raise exception 'Wrong session accepted';end if;
 if public.frame153_test_control('queue',a,sa,one) is distinct from 'queued' then raise exception 'Queue failed';end if;
 if public.frame153_test_control('claim',a,sa,one) is distinct from 'not-claimed' then raise exception 'Early claim accepted';end if;
 if public.frame153_test_control('status',b,sb,one) is distinct from 'unknown' then raise exception 'Cross-owner status';end if;
 if public.frame153_test_control('queue',a,sa,two) is distinct from 'rate-limited' then raise exception 'Rate limit failed';end if;
 if public.frame153_test_control('cancel',a,sa,one) is distinct from 'cancelled' then raise exception 'Cancel failed';end if;
 if public.frame153_test_control('claim',a,sa,one) is distinct from 'not-claimed' then raise exception 'Cancelled test claimed';end if;
end $fixture$;
reset role;
-- Move only the exact synthetic fixture row, not real accounts.
update frame153_push_private.test_attempt set requested_at=clock_timestamp()-interval '61 seconds' where user_id='11111111-1530-4000-8000-000000000001';
set local role service_role;
do $fixture$
declare a uuid:='11111111-1530-4000-8000-000000000001';sa uuid:='21111111-1530-4000-8000-000000000001';two uuid:='31111111-1530-4000-8000-000000000002';
begin
 if public.frame153_test_control('queue',a,sa,two)<>'queued' then raise exception 'Second test failed';end if;
end $fixture$;
reset role;
update frame153_push_private.test_attempt set requested_at=clock_timestamp()-interval '20 seconds' where user_id='11111111-1530-4000-8000-000000000001';
set local role service_role;
do $fixture$
declare a uuid:='11111111-1530-4000-8000-000000000001';sa uuid:='21111111-1530-4000-8000-000000000001';two uuid:='31111111-1530-4000-8000-000000000002';
begin
 if public.frame153_test_control('claim',a,sa,two)<>'sending' then raise exception 'Claim failed';end if;
 if public.frame153_test_control('claim',a,sa,two)<>'not-claimed' then raise exception 'Duplicate claim';end if;
 if public.frame153_test_control('accepted',a,sa,two)<>'accepted' or public.frame153_test_control('status',a,sa,two)<>'accepted' then raise exception 'Status failed';end if;
end $fixture$;
reset role;
-- A pending deletion must block even an otherwise active session.
insert into frame147_private.account_deletion_requests(user_id,status) values('11111111-1530-4000-8000-000000000001','pending');
set local role service_role;
do $fixture$
begin
 if public.frame153_test_control('check','11111111-1530-4000-8000-000000000001','21111111-1530-4000-8000-000000000001')<>'unauthorized' then raise exception 'Pending deletion allowed push';end if;
end $fixture$;
reset role;
select 'PASS: service-only grants, session isolation, rate limit, delay, cancellation, one claim, accepted status, deletion pause' as result;
rollback;
