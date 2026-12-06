-- Signal Studio 2.0: hosted Postgres migration blueprint.
-- IMPORTANT: Current src/server.mjs still uses data/app-data.json for application records.
-- This script prepares a normalized cloud schema; it does not switch the running API to Postgres.
-- Before enabling it, map each local user.id to the matching auth.users.id / supabaseAuthUserId.

create table if not exists public.signal_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null default '',
  profile_type text not null default 'creator',
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.signal_sync_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.signal_users (id,email,name,profile_type,email_verified,created_at,updated_at)
  values (new.id,coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'name',new.raw_user_meta_data->>'full_name',''),coalesce(new.raw_user_meta_data->>'profile_type','creator'),new.email_confirmed_at is not null,coalesce(new.created_at,now()),now())
  on conflict (id) do update set email=excluded.email,name=excluded.name,profile_type=excluded.profile_type,email_verified=excluded.email_verified,updated_at=now();
  return new;
end; $$;

drop trigger if exists signal_sync_auth_user_trigger on auth.users;
create trigger signal_sync_auth_user_trigger after insert or update on auth.users for each row execute function public.signal_sync_auth_user();

create table if not exists public.signal_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.signal_workspace_members (
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','viewer')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id,user_id)
);
create index if not exists signal_workspace_members_user_idx on public.signal_workspace_members(user_id);

create table if not exists public.signal_content_items (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete set null,
  title text not null, body text not null default '', platform text not null default 'Instagram',
  format text not null default 'Post', status text not null default 'idea', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.signal_calendar_items (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  title text not null, caption text not null default '', platform text not null default 'Instagram', format text not null default 'Post',
  scheduled_at timestamptz not null, status text not null default 'draft' check (status in ('draft','review','scheduled','published')),
  published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists signal_calendar_schedule_idx on public.signal_calendar_items(user_id,scheduled_at);
create table if not exists public.signal_competitors (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  name text not null, profile_url text not null default '', platform text not null default 'Instagram',
  followers bigint check (followers is null or followers >= 0), posts bigint check (posts is null or posts >= 0),
  engagement_rate numeric(7,3) check (engagement_rate is null or engagement_rate between 0 and 100),
  notes text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.signal_campaigns (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  title text not null, brief text not null default '', objective text not null default '', start_date date, end_date date,
  plan jsonb not null default '{}'::jsonb, status text not null default 'draft', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.signal_brand_kits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  brand_name text not null default '', sector text not null default '', audience text not null default '', voice text not null default '',
  preferred_words text not null default '', avoid_words text not null default '', primary_color text not null default '#7657c8',
  accent_color text not null default '#d9f27e', website text not null default '', updated_at timestamptz not null default now()
);
create table if not exists public.signal_metrics (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  platform text not null, title text not null default '', published_at timestamptz,
  views bigint not null default 0 check (views >= 0), likes bigint not null default 0 check (likes >= 0),
  comments bigint not null default 0 check (comments >= 0), shares bigint not null default 0 check (shares >= 0),
  saves bigint not null default 0 check (saves >= 0), source text not null default 'manual', created_at timestamptz not null default now()
);
create index if not exists signal_metrics_user_date_idx on public.signal_metrics(user_id,published_at desc);
create table if not exists public.signal_notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade,
  title text not null, message text not null default '', kind text not null default 'info', read_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.signal_ai_usage (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null, provider text not null default '', created_at timestamptz not null default now()
);
-- 3.0 fix: the owner/workspace policy below references workspace_id, which 2.0 never created.
alter table public.signal_ai_usage add column if not exists workspace_id uuid references public.signal_workspaces(id) on delete set null;

-- Helper functions avoid recursive member-policy evaluation.
create or replace function public.signal_is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.signal_workspace_members m where m.workspace_id=target_workspace and m.user_id=auth.uid());
$$;
create or replace function public.signal_is_workspace_admin(target_workspace uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.signal_workspace_members m where m.workspace_id=target_workspace and m.user_id=auth.uid() and m.role in ('owner','admin'))
  or exists(select 1 from public.signal_workspaces w where w.id=target_workspace and w.owner_id=auth.uid());
$$;

-- Enable RLS and keep all tables closed by default.
do $$ declare t text; begin
  foreach t in array array['signal_users','signal_workspaces','signal_workspace_members','signal_content_items','signal_calendar_items','signal_competitors','signal_campaigns','signal_brand_kits','signal_metrics','signal_notifications','signal_ai_usage'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from anon, authenticated',t);
    execute format('grant select,insert,update,delete on table public.%I to authenticated',t);
  end loop;
end $$;

-- Profiles: own profile only. Auth trigger runs as its definer.
drop policy if exists signal_users_select_own on public.signal_users;
create policy signal_users_select_own on public.signal_users for select to authenticated using (id=auth.uid());
drop policy if exists signal_users_update_own on public.signal_users;
create policy signal_users_update_own on public.signal_users for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

-- Workspace access.
drop policy if exists signal_workspaces_select_member on public.signal_workspaces;
create policy signal_workspaces_select_member on public.signal_workspaces for select to authenticated using (owner_id=auth.uid() or public.signal_is_workspace_member(id));
drop policy if exists signal_workspaces_insert_owner on public.signal_workspaces;
create policy signal_workspaces_insert_owner on public.signal_workspaces for insert to authenticated with check (owner_id=auth.uid());
drop policy if exists signal_workspaces_update_admin on public.signal_workspaces;
create policy signal_workspaces_update_admin on public.signal_workspaces for update to authenticated using (public.signal_is_workspace_admin(id)) with check (public.signal_is_workspace_admin(id));
drop policy if exists signal_workspaces_delete_owner on public.signal_workspaces;
create policy signal_workspaces_delete_owner on public.signal_workspaces for delete to authenticated using (owner_id=auth.uid());

drop policy if exists signal_workspace_members_select_member on public.signal_workspace_members;
create policy signal_workspace_members_select_member on public.signal_workspace_members for select to authenticated using (user_id=auth.uid() or public.signal_is_workspace_admin(workspace_id));
drop policy if exists signal_workspace_members_manage_admin on public.signal_workspace_members;
create policy signal_workspace_members_manage_admin on public.signal_workspace_members for all to authenticated using (public.signal_is_workspace_admin(workspace_id)) with check (public.signal_is_workspace_admin(workspace_id));

-- User-owned entities. Workspace rows are shared only with workspace members.
do $$ declare t text; begin
  foreach t in array array['signal_content_items','signal_calendar_items','signal_competitors','signal_campaigns','signal_brand_kits','signal_metrics','signal_notifications','signal_ai_usage'] loop
    execute format('drop policy if exists %I on public.%I',t||'_owner_or_workspace',t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id=auth.uid() or (workspace_id is not null and public.signal_is_workspace_member(workspace_id))) with check (user_id=auth.uid() or (workspace_id is not null and public.signal_is_workspace_member(workspace_id)))',t||'_owner_or_workspace',t);
  end loop;
end $$;

-- Backfill auth profile mirror for users that existed before this trigger.
insert into public.signal_users (id,email,name,profile_type,email_verified,created_at,updated_at)
select u.id,coalesce(u.email,''),coalesce(u.raw_user_meta_data->>'name',u.raw_user_meta_data->>'full_name',''),coalesce(u.raw_user_meta_data->>'profile_type','creator'),u.email_confirmed_at is not null,coalesce(u.created_at,now()),now()
from auth.users u on conflict (id) do update set email=excluded.email,name=excluded.name,profile_type=excluded.profile_type,email_verified=excluded.email_verified,updated_at=now();
