-- LiTC workspace database. Run this once in the Supabase SQL editor. Running it again is safe.
--
-- The tables sit in their own schema, which the public API does not expose. The browser can reach only the three
-- workspace_ functions at the bottom, and each one first checks that the signed-in account is one of the four members.

create schema if not exists litc;
revoke all on schema litc from public, anon, authenticated;

create table if not exists litc.members (
  member  text primary key check (member in ('rob', 'maria', 'brian', 'arturo')),
  user_id uuid not null unique references auth.users (id) on delete cascade
);

-- body is json, not jsonb, because jsonb reorders keys and the browser compares records as text.
-- A deleted record keeps its row with a null body, so other browsers hear about the deletion.
create table if not exists litc.records (
  collection text not null check (collection in ('EVENTS', 'VENUES', 'people', 'pathway', 'orgs', 'deals', 'intros', 'talent',
    'calls', 'shifts', 'surveys', 'tellus', 'inbox', 'actions', 'decisions', 'privacy', 'projects', 'tasks', 'hours',
    'REPORTS', 'budgets', 'activity', 'affiliations', 'lists', 'cards')),
  id         text not null check (length(id) between 1 and 200),
  body       json,
  rev        bigint not null unique,
  created    bigint not null,
  updated_by text not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

-- What each record said before each change.
create table if not exists litc.history (
  rev        bigint primary key,
  collection text not null,
  id         text not null,
  before     json,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

alter table litc.members enable row level security;
alter table litc.records enable row level security;
alter table litc.history enable row level security;
revoke all on all tables in schema litc from public, anon, authenticated;

create or replace function litc.who() returns text
language plpgsql stable security definer set search_path = '' as $$
declare m text;
begin
  select member into m from litc.members where user_id = auth.uid();
  if m is null then raise exception 'This account is not a workspace member.' using errcode = '42501'; end if;
  return m;
end $$;

-- Everything, for opening the workspace.
create or replace function public.workspace_state() returns json
language plpgsql stable security definer set search_path = '' as $$
declare m text := litc.who();
begin
  return json_build_object('member', m,
    'rev', (select coalesce(max(rev), 0) from litc.records),
    'records', (select coalesce(json_agg(json_build_object('c', collection, 'id', id, 'body', body, 'rev', rev) order by created), '[]'::json)
                from litc.records where body is not null));
end $$;

-- What changed after a revision.
create or replace function public.workspace_changes(since bigint) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform litc.who();
  return json_build_object(
    'rev', (select coalesce(max(rev), 0) from litc.records),
    'records', (select coalesce(json_agg(json_build_object('c', collection, 'id', id, 'body', body, 'rev', rev, 'by', updated_by) order by rev), '[]'::json)
                from litc.records where rev > since));
end $$;

-- Save changes: [{ c, id, body, base }]. base is the revision the edit started from. If someone else saved the record
-- since then, that change is refused and the current version goes back, so nobody's work is silently overwritten.
create or replace function public.workspace_save(changes json) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  m text := litc.who();
  ch json; cur record; next bigint; new_body json;
  saved json[] := '{}'; conflicts json[] := '{}';
begin
  if json_typeof(changes) is distinct from 'array' or json_array_length(changes) > 20000 then
    raise exception 'Send a list of at most 20000 changes.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(712027); -- one save at a time, so revisions appear in order
  select coalesce(max(rev), 0) into next from litc.records;
  for ch in select value from json_array_elements(changes) loop
    new_body := case when json_typeof(ch -> 'body') = 'null' then null else ch -> 'body' end;
    if json_typeof(ch -> 'body') is null or json_typeof(ch -> 'body') not in ('object', 'null') then
      raise exception 'A record must be an object.' using errcode = '22023';
    end if;
    select body, rev, created, updated_by into cur from litc.records where collection = ch ->> 'c' and id = ch ->> 'id';
    if coalesce(cur.rev, 0) is distinct from (ch ->> 'base')::bigint then
      conflicts := conflicts || json_build_object('c', ch ->> 'c', 'id', ch ->> 'id', 'body', cur.body, 'rev', coalesce(cur.rev, 0), 'by', cur.updated_by);
      continue;
    end if;
    next := next + 1;
    insert into litc.history (rev, collection, id, before, updated_by) values (next, ch ->> 'c', ch ->> 'id', cur.body, m);
    insert into litc.records (collection, id, body, rev, created, updated_by)
      values (ch ->> 'c', ch ->> 'id', new_body, next, coalesce(cur.created, next), m)
      on conflict (collection, id) do update set body = excluded.body, rev = excluded.rev, updated_by = excluded.updated_by, updated_at = now();
    saved := saved || json_build_object('c', ch ->> 'c', 'id', ch ->> 'id', 'rev', next);
  end loop;
  return json_build_object('saved', to_json(saved), 'conflicts', to_json(conflicts));
end $$;

revoke all on function litc.who(), public.workspace_state(), public.workspace_changes(bigint), public.workspace_save(json) from public, anon, authenticated;
grant execute on function public.workspace_state(), public.workspace_changes(bigint), public.workspace_save(json) to authenticated;
notify pgrst, 'reload schema';
