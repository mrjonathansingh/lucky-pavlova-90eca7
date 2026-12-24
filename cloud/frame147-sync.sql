-- Apply ONLY to a new isolated Supabase Free project, never FRAME production.
-- Each authenticated account owns its state. The app cannot supply an account ID to RPCs.
begin;
create schema frame147_private;
revoke all on schema frame147_private from public, anon, authenticated;
grant usage on schema frame147_private to authenticated;
create table public.frame147_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check (revision between 1 and 9007199254740991),
 snapshot jsonb not null,
 updated_at timestamptz not null default now()
);
create table public.frame147_backups (
 user_id uuid not null references auth.users(id) on delete cascade,
 revision bigint not null check (revision between 1 and 9007199254740991),
 snapshot jsonb not null,
 created_at timestamptz not null default now(),
 primary key (user_id, revision)
);
alter table public.frame147_state enable row level security;
alter table public.frame147_backups enable row level security;
create policy frame147_owner_state on public.frame147_state for select to authenticated
 using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy frame147_owner_backups on public.frame147_backups for select to authenticated
 using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
revoke all on public.frame147_state, public.frame147_backups from public, anon, authenticated;
grant select on public.frame147_state, public.frame147_backups to authenticated;
create function public.frame147_read(p_owner uuid) returns jsonb
 language sql stable security invoker set search_path = ''
 as $$
  select jsonb_build_object('revision',revision,'snapshot',snapshot)
  from public.frame147_state where user_id=(select auth.uid()) and user_id=p_owner
 $$;
create function public.frame147_history(p_owner uuid) returns jsonb
 language sql stable security invoker set search_path = ''
 as $$
  select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'snapshot',snapshot) order by revision desc),'[]'::jsonb)
  from public.frame147_backups where user_id=(select auth.uid()) and user_id=p_owner
 $$;
create function frame147_private.commit_snapshot(p_owner uuid,p_expected bigint,p_snapshot jsonb) returns jsonb
 language plpgsql security definer set search_path = ''
 as $$
 declare caller uuid:=auth.uid(); next_revision bigint;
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
  if p_expected=0 then
   insert into public.frame147_state(user_id,revision,snapshot)
    values(caller,1,p_snapshot) on conflict(user_id) do nothing returning revision into next_revision;
  else
   update public.frame147_state set revision=revision+1,snapshot=p_snapshot,updated_at=now()
    where user_id=caller and revision=p_expected returning revision into next_revision;
  end if;
  if next_revision is null then return null; end if;
  insert into public.frame147_backups(user_id,revision,snapshot)
   values(caller,next_revision,p_snapshot);
  delete from public.frame147_backups where user_id=caller and revision<=next_revision-5;
  return jsonb_build_object('revision',next_revision,'snapshot',p_snapshot);
 end;
 $$;
create function public.frame147_commit(p_owner uuid,p_expected bigint,p_snapshot jsonb) returns jsonb
 language sql security invoker set search_path = ''
 as $$ select frame147_private.commit_snapshot(p_owner,p_expected,p_snapshot) $$;
revoke all on function frame147_private.commit_snapshot(uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function frame147_private.commit_snapshot(uuid,bigint,jsonb) to authenticated;
revoke all on function public.frame147_read(uuid),public.frame147_history(uuid),public.frame147_commit(uuid,bigint,jsonb)
 from public, anon, authenticated;
grant execute on function public.frame147_read(uuid),public.frame147_history(uuid),public.frame147_commit(uuid,bigint,jsonb) to authenticated;
commit;
