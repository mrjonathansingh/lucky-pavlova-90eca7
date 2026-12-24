-- Run only in isolated beta. All fixture accounts and saves are rolled back.
begin;
insert into auth.users(id,email,aud,role) values
('11111111-1473-4000-8000-000000000001','frame1473-fixture-a@example.invalid','authenticated','authenticated'),
('11111111-1473-4000-8000-000000000002','frame1473-fixture-b@example.invalid','authenticated','authenticated'),
('11111111-1473-4000-8000-000000000003','frame1473-fixture-c@example.invalid','authenticated','authenticated');
-- Mimic a 147.0 legacy account with two full backups prior to upgrade.
insert into public.frame147_state(user_id,revision,snapshot)
values ('11111111-1473-4000-8000-000000000003',2,
 '{"schema":1,"library":[{"id":"legacy","title":"Legacy sample","watched":2}],"metadata":{},"hunter":{"seriesRatings":{},"seasonRatings":{},"seriesNotes":{},"seasonNotes":{},"shelves":[],"rewatches":{}}}');
insert into public.frame147_backups(user_id,revision,snapshot)
select user_id,1,jsonb_set(snapshot,'{library,0,watched}','1') from public.frame147_state where user_id='11111111-1473-4000-8000-000000000003'
union all select user_id,2,snapshot from public.frame147_state where user_id='11111111-1473-4000-8000-000000000003';

set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1473-4000-8000-000000000001',true),
 set_config('request.jwt.claims','{"sub":"11111111-1473-4000-8000-000000000001","role":"authenticated","is_anonymous":false}',true);
do $checks$
declare a uuid:='11111111-1473-4000-8000-000000000001'; b uuid:='11111111-1473-4000-8000-000000000002'; c uuid:='11111111-1473-4000-8000-000000000003';
 s jsonb; legacy jsonb; h jsonb; expected jsonb[]:=array[]::jsonb[]; value jsonb; i integer;
begin
 select jsonb_build_object('schema',1,'library',jsonb_agg(jsonb_build_object(
   'id',n::text,'title','Sample anime '||n,'poster','https://example.invalid/posters/'||n||'.jpg',
   'synopsis',(select string_agg(md5(n::text||':'||x::text),' ') from generate_series(1,9) x),
   'total',24,'watched',0,'status','Watching','nullable',null) order by n),
   'metadata','{}'::jsonb,'hunter','{"seriesRatings":{},"seasonRatings":{},"seriesNotes":{},"seasonNotes":{},"shelves":[],"rewatches":{}}'::jsonb)
 into s from generate_series(1,100) n;
 if public.frame147_revision(a)<>0 then raise exception 'Expected empty account'; end if;
 -- Six typical episode edits; retain exactly five revisions, with every prior value.
 for i in 1..6 loop
   s:=jsonb_set(s,array['library',(i-1)::text,'watched'],to_jsonb(i));
   expected:=array_append(expected,s);
   value:=public.frame147_commit(a,i-1,s);
   if (value->>'revision')::integer<>i or value->'snapshot' is distinct from s then raise exception 'Commit mismatch'; end if;
 end loop;
 h:=public.frame147_history(a);
 if jsonb_array_length(h)<>5 then raise exception 'Wrong history length'; end if;
 for i in 0..4 loop
  if h->i->'snapshot' is distinct from expected[6-i] or (h->i->>'revision')::integer<>6-i then raise exception 'Incorrect reconstruction'; end if;
 end loop;
 if public.frame147_revision(a)<>6 or public.frame147_read(a)->'snapshot' is distinct from s then raise exception 'Read mismatch'; end if;
 if public.frame147_commit(a,1,s) is not null then raise exception 'Stale commit accepted'; end if;
 if (select count(*) from frame147_private.reverse_history where user_id=a)<>4 then raise exception 'Wrong delta retention'; end if;
 if (select count(*) from public.frame147_backups where user_id=a)<>0 then raise exception 'Duplicated full snapshots'; end if;
 if has_table_privilege('authenticated','frame147_private.reverse_history','INSERT') or has_function_privilege('anon','public.frame147_revision(uuid)','EXECUTE') then raise exception 'Unauthorized grants'; end if;
 -- Store fixture measurement before exercising more varied changes.
 perform set_config('frame1473.old_json_bytes',(octet_length(s::text)+(select sum(octet_length((r->'snapshot')::text)) from jsonb_array_elements(h) r))::text,true);
 perform set_config('frame1473.new_json_bytes',(octet_length(s::text)+(select sum(octet_length(reverse_change::text)) from frame147_private.reverse_history where user_id=a))::text,true);
 -- Deleted, added, reordered anime; changed notes, favorites and explicit JSON null.
 s:=jsonb_set(s,'{library}',((s->'library')-0)||jsonb_build_array(jsonb_build_object('id',501,'title','New sample','watched',0,'optional',null)));
 s:=jsonb_set(s,'{library,0,nullable}','"now set"');
 s:=jsonb_set(s,'{metadata}', '{"2":{"favorite":true,"rating":9}}');
 s:=jsonb_set(s,'{hunter,seriesNotes}', '{"fixture":{"text":"Private sample note","updated":1}}');
 s:=jsonb_set(s,'{hunter,shelves}', '[{"id":"sample","name":"Sample shelf","seriesIds":["1","2"]}]');
 value:=public.frame147_commit(a,6,s);
 if value->>'revision'<>'7' then raise exception 'Complex edit failed'; end if;
 h:=public.frame147_history(a);
 if h->0->'snapshot' is distinct from s or h->1->'snapshot' is distinct from expected[6] or h->4->'snapshot' is distinct from expected[3] then raise exception 'Complex history corrupt'; end if;
 -- Invalid identity should fail before any write.
 begin
  perform public.frame147_commit(a,7,jsonb_set(s,'{library}',(s->'library')||jsonb_build_array(s->'library'->0)));
  raise exception 'Duplicate identity accepted';
 exception when invalid_parameter_value then null;
 end;
 if public.frame147_revision(a)<>7 then raise exception 'Invalid commit changed revision'; end if;
 -- Other account sees nothing and cannot mutate this owner's record.
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated','is_anonymous',false)::text,true);
 if public.frame147_revision(a)<>0 or public.frame147_read(a) is not null or public.frame147_history(a)<>'[]'::jsonb
   or (select count(*) from frame147_private.reverse_history where user_id=a)<>0 then raise exception 'Cross-account read'; end if;
 begin
  perform public.frame147_commit(a,7,s);raise exception 'Cross-account write accepted';
 exception when invalid_authorization_specification then null; end;
 -- Legacy history remains visible and exact after a new delta commit.
 perform set_config('request.jwt.claim.sub',c::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated','is_anonymous',false)::text,true);
 legacy:=public.frame147_read(c)->'snapshot';
 if jsonb_array_length(public.frame147_history(c))<>2 then raise exception 'Legacy history inaccessible'; end if;
 value:=public.frame147_commit(c,2,jsonb_set(legacy,'{library,0,watched}','3'));
 h:=public.frame147_history(c);
 if (value->>'revision')::integer<>3 or jsonb_array_length(h)<>3 or h->1->'snapshot' is distinct from legacy or h->2->'snapshot'->'library'->0->>'watched' is distinct from '1' then raise exception 'Legacy chain mismatch'; end if;
 -- Anonymous authentication claims do not grant access to stored data.
 perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated','is_anonymous',true)::text,true);
 if public.frame147_revision(c)<>0 or public.frame147_history(c)<>'[]'::jsonb then raise exception 'Anonymous data exposure'; end if;
end $checks$;
reset role;
select 'PASS: exact reconstruction, retention, stale write, identity validation, isolation, legacy compatibility, complex edits, no direct writes, anonymous denied' as result,
 current_setting('frame1473.old_json_bytes')::integer as previous_serialized_json_bytes,
 current_setting('frame1473.new_json_bytes')::integer as optimized_serialized_json_bytes;
rollback;
