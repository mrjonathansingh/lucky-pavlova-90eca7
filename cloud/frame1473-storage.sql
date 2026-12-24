-- FRAME 147.3: use one complete head and up to four reverse changes.
-- Apply only to the isolated FRAME 147 Beta project. Legacy RPCs keep their shape.
-- Existing legacy backup rows remain readable; only normal five-revision retention
-- expires old history. No user data or original tables are dropped.
begin;
create table frame147_private.reverse_history (
 user_id uuid not null references auth.users(id) on delete cascade,
 revision bigint not null check(revision between 1 and 9007199254740990),
 reverse_change jsonb not null,
 created_at timestamptz not null default now(),
 primary key(user_id,revision)
);
alter table frame147_private.reverse_history enable row level security;
revoke all on frame147_private.reverse_history from public,anon,authenticated;
grant select on frame147_private.reverse_history to authenticated;
create policy frame1473_owner_history on frame147_private.reverse_history for select to authenticated
 using (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');

-- Index library records by exact string identity while retaining order and original
-- id type in the value. Invalid legacy identities use the full-snapshot fallback.
create function frame147_private.snapshot_tree(p_snapshot jsonb) returns jsonb
 language plpgsql immutable security invoker set search_path = ''
 as $$
 declare entries jsonb; ordering jsonb; n bigint; unique_ids bigint;
 begin
  if jsonb_typeof(p_snapshot) is distinct from 'object' or jsonb_typeof(p_snapshot->'library') is distinct from 'array' then return null; end if;
  if exists(select 1 from jsonb_array_elements(p_snapshot->'library') a
     where jsonb_typeof(a) is distinct from 'object' or jsonb_typeof(a->'id') not in ('string','number')
        or a->>'id' is null or btrim(a->>'id')='' or char_length(a->>'id')>180
        or a->>'id' in ('__proto__','prototype','constructor')) then return null; end if;
  select count(*),count(distinct a->>'id') into n,unique_ids from jsonb_array_elements(p_snapshot->'library') a;
  if n<>unique_ids then return null; end if;
  select coalesce(jsonb_object_agg(a->>'id',a),'{}'::jsonb),coalesce(jsonb_agg(to_jsonb(a->>'id') order by pos),'[]'::jsonb)
     into entries,ordering from jsonb_array_elements(p_snapshot->'library') with ordinality x(a,pos);
  return jsonb_build_object('base',p_snapshot-'library','rows',entries,'order',ordering);
 end $$;
create function frame147_private.tree_snapshot(p_tree jsonb) returns jsonb
 language sql immutable security invoker set search_path = ''
 as $$
  select (p_tree->'base')||jsonb_build_object('library',
      coalesce((select jsonb_agg((p_tree->'rows')->id order by pos)
               from jsonb_array_elements_text(p_tree->'order') with ordinality x(id,pos)),'[]'::jsonb))
 $$;

-- Reverse operation is set prior value (including JSON null) or remove a new key.
-- Arrays other than the identity-indexed watchlist are preserved atomically.
create function frame147_private.reverse_ops(p_new jsonb,p_old jsonb,p_path text[]) returns setof jsonb
 language plpgsql immutable security invoker set search_path = ''
 as $$
 declare k text; next_path text[];
 begin
  if p_new is not distinct from p_old then return; end if;
  if jsonb_typeof(p_new)='object' and jsonb_typeof(p_old)='object' and cardinality(p_path)<20 then
   for k in select key from jsonb_object_keys(p_new) x(key) union select key from jsonb_object_keys(p_old) x(key) loop
    next_path:=p_path||k;
    return query select * from frame147_private.reverse_ops(p_new->k,p_old->k,next_path);
   end loop;
  elsif p_old is null then return next jsonb_build_object('p',to_jsonb(p_path));
  else return next jsonb_build_object('p',to_jsonb(p_path),'v',p_old);
  end if;
  return;
 end $$;
create function frame147_private.apply_reverse(p_head jsonb,p_change jsonb) returns jsonb
 language plpgsql immutable security invoker set search_path = ''
 as $$
 declare tree jsonb; op jsonb; path text[];
 begin
  if p_change->'format'='0'::jsonb then return p_change->'snapshot'; end if;
  if p_change->'format' is distinct from '1'::jsonb or jsonb_typeof(p_change->'ops') is distinct from 'array' then raise exception 'Invalid backup format'; end if;
  tree:=frame147_private.snapshot_tree(p_head);
  if tree is null then raise exception 'Invalid backup head'; end if;
  for op in select value from jsonb_array_elements(p_change->'ops') loop
   path:=array(select jsonb_array_elements_text(op->'p'));
   if cardinality(path)=0 then raise exception 'Empty backup path'; end if;
   if op?'v' then tree:=jsonb_set(tree,path,op->'v',true);
   else tree:=tree#-path;
   end if;
  end loop;
  return frame147_private.tree_snapshot(tree);
 end $$;
create function frame147_private.make_reverse(p_new jsonb,p_old jsonb) returns jsonb
 language plpgsql immutable security invoker set search_path = ''
 as $$
 declare new_tree jsonb; old_tree jsonb; patch jsonb; full_copy jsonb;
 begin
  new_tree:=frame147_private.snapshot_tree(p_new);old_tree:=frame147_private.snapshot_tree(p_old);
  full_copy:=jsonb_build_object('format',0,'snapshot',p_old);
  if new_tree is null or old_tree is null then return full_copy; end if;
  select jsonb_build_object('format',1,'ops',coalesce(jsonb_agg(op),'[]'::jsonb)) into patch
   from frame147_private.reverse_ops(new_tree,old_tree,array[]::text[]) x(op);
  if octet_length(patch::text)>=octet_length(full_copy::text) then return full_copy; end if;
  if frame147_private.apply_reverse(p_new,patch) is distinct from p_old then raise exception 'Backup round-trip failed'; end if;
  return patch;
 end $$;

-- Unchanged state can be checked without transferring any watchlist or note data.
create function public.frame147_revision(p_owner uuid) returns bigint
 language sql stable security invoker set search_path = ''
 as $$
  select coalesce((select revision from public.frame147_state
   where user_id=(select auth.uid()) and user_id=p_owner),0::bigint)
 $$;

-- The same public history contract reconstructs exactly the latest 5 revisions,
-- combining new deltas and legacy full snapshots during an upgrade.
create or replace function public.frame147_history(p_owner uuid) returns jsonb
 language plpgsql stable security invoker set search_path = ''
 as $$
 declare head_revision bigint; target_revision bigint; current_snapshot jsonb;
  stored_change jsonb; result jsonb;
 begin
  if auth.uid() is null or auth.uid() is distinct from p_owner or coalesce(auth.jwt()->>'is_anonymous','false')='true' then return '[]'::jsonb; end if;
  select s.revision,s.snapshot into head_revision,current_snapshot from public.frame147_state s where s.user_id=p_owner;
  if head_revision is null then return '[]'::jsonb; end if;
  result:=jsonb_build_array(jsonb_build_object('revision',head_revision,'snapshot',current_snapshot));
  target_revision:=head_revision-1;
  while target_revision>=greatest(1,head_revision-4) loop
   select h.reverse_change into stored_change from frame147_private.reverse_history h where h.user_id=p_owner and h.revision=target_revision;
   if found then current_snapshot:=frame147_private.apply_reverse(current_snapshot,stored_change);
   else
    select b.snapshot into current_snapshot from public.frame147_backups b where b.user_id=p_owner and b.revision=target_revision;
    if not found then raise exception 'Backup revision unavailable'; end if;
   end if;
   result:=result||jsonb_build_array(jsonb_build_object('revision',target_revision,'snapshot',current_snapshot));
   target_revision:=target_revision-1;
  end loop;
  return result;
 end $$;
create or replace function frame147_private.commit_snapshot(p_owner uuid,p_expected bigint,p_snapshot jsonb) returns jsonb
 language plpgsql security definer set search_path = ''
 as $$
 declare caller uuid:=auth.uid(); next_revision bigint; prior_snapshot jsonb; reverse_change jsonb;
 begin
  if caller is null or caller is distinct from p_owner or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_expected is null or p_expected<0 or p_expected>=9007199254740991
   or p_snapshot is null or jsonb_typeof(p_snapshot) is distinct from 'object'
   or p_snapshot->'schema' is distinct from '1'::jsonb
   or jsonb_typeof(p_snapshot->'library') is distinct from 'array'
   or jsonb_typeof(p_snapshot->'metadata') is distinct from 'object'
   or jsonb_typeof(p_snapshot->'hunter') is distinct from 'object'
   or (p_snapshot-'schema'-'library'-'metadata'-'hunter')<>'{}'::jsonb
   or octet_length(p_snapshot::text)>1000000 then
    raise exception 'Invalid FRAME snapshot' using errcode='22023';
  end if;
  if jsonb_array_length(p_snapshot->'library')>5000
   or jsonb_typeof(p_snapshot->'hunter'->'seriesRatings') is distinct from 'object'
   or jsonb_typeof(p_snapshot->'hunter'->'seasonRatings') is distinct from 'object'
   or jsonb_typeof(p_snapshot->'hunter'->'seriesNotes') is distinct from 'object'
   or jsonb_typeof(p_snapshot->'hunter'->'seasonNotes') is distinct from 'object'
   or jsonb_typeof(p_snapshot->'hunter'->'shelves') is distinct from 'array'
   or jsonb_typeof(p_snapshot->'hunter'->'rewatches') is distinct from 'object'
   or ( (p_snapshot->'hunter')-'seriesRatings'-'seasonRatings'-'seriesNotes'-'seasonNotes'-'shelves'-'rewatches')<>'{}'::jsonb then
    raise exception 'Invalid FRAME snapshot shape' using errcode='22023';
  end if;
  if frame147_private.snapshot_tree(p_snapshot) is null then raise exception 'Invalid anime identities' using errcode='22023'; end if;
  if p_expected=0 then
   insert into public.frame147_state(user_id,revision,snapshot)
    values(caller,1,p_snapshot) on conflict(user_id) do nothing returning revision into next_revision;
  else
   -- Lock the exact expected revision while computing its reverse change.
   select snapshot into prior_snapshot from public.frame147_state
     where user_id=caller and revision=p_expected for update;
   if not found then return null; end if;
   reverse_change:=frame147_private.make_reverse(p_snapshot,prior_snapshot);
   update public.frame147_state set revision=revision+1,snapshot=p_snapshot,updated_at=now()
    where user_id=caller and revision=p_expected returning revision into next_revision;
  end if;
  if next_revision is null then return null; end if;
  if p_expected>0 then
   insert into frame147_private.reverse_history(user_id,revision,reverse_change)
      values(caller,p_expected,reverse_change);
  end if;
  delete from frame147_private.reverse_history where user_id=caller and revision<=next_revision-5;
  delete from public.frame147_backups where user_id=caller and revision<=next_revision-5;
  return jsonb_build_object('revision',next_revision,'snapshot',p_snapshot);
 end;
 $$;
-- The private mutation RPC retains its explicit caller check and previous grants.
-- New helper functions are not accessible through PostgREST's public schema.
revoke all on function frame147_private.snapshot_tree(jsonb),
 frame147_private.tree_snapshot(jsonb),frame147_private.reverse_ops(jsonb,jsonb,text[]),
 frame147_private.apply_reverse(jsonb,jsonb),frame147_private.make_reverse(jsonb,jsonb)
 from public,anon,authenticated;
grant execute on function frame147_private.snapshot_tree(jsonb),
 frame147_private.tree_snapshot(jsonb),frame147_private.apply_reverse(jsonb,jsonb) to authenticated;
revoke all on function public.frame147_revision(uuid) from public,anon,authenticated;
grant execute on function public.frame147_revision(uuid) to authenticated;
commit;
