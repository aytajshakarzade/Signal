-- Signal Studio 3.0 — additive migration on top of supabase/schema.sql (2.0).
-- Safe to run more than once. It never drops tables or deletes rows.
-- NOTE: the running Node API still persists to data/app-data.json (see
-- ARCHITECTURE.md → "Data layer"). This migration prepares the normalized,
-- RLS-protected Postgres model that mirrors the 3.0 JSON collections 1:1.

-- 1) Workspaces: account type + personal flag; 2.0 roles extended (owner/admin/editor/viewer kept).
alter table public.signal_workspaces add column if not exists account_type text not null default 'individual';
alter table public.signal_workspaces add column if not exists personal boolean not null default false;
do $$ begin
  alter table public.signal_workspaces add constraint signal_workspaces_account_type_chk check (account_type in ('individual','agency','business'));
exception when duplicate_object then null; end $$;
alter table public.signal_workspace_members drop constraint if exists signal_workspace_members_role_check;
do $$ begin
  alter table public.signal_workspace_members add constraint signal_workspace_members_role_check check (role in ('owner','admin','manager','editor','content_creator','viewer'));
exception when duplicate_object then null; end $$;
alter table public.signal_workspace_members add column if not exists invited_by uuid references auth.users(id) on delete set null;

-- 2) Clients and per-member client access (agency isolation).
create table if not exists public.signal_clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  notes text not null default '',
  status text not null default 'active' check (status in ('active','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists signal_clients_ws_idx on public.signal_clients(workspace_id);
create table if not exists public.signal_client_access (
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  client_id uuid not null references public.signal_clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (client_id, user_id)
);

-- 3) Social connections (official OAuth). Tokens are stored only as AES-256-GCM
--    ciphertext produced by the server; the browser never receives them.
create table if not exists public.signal_social_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  client_id uuid references public.signal_clients(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('instagram','tiktok','youtube','facebook','linkedin')),
  status text not null default 'connected' check (status in ('connected','expired','error','revoked')),
  account_id text not null, handle text not null default '', name text not null default '', avatar_url text not null default '',
  meta jsonb not null default '{}'::jsonb, scopes text[] not null default '{}',
  token_ciphertext text not null default '', token_expires_at timestamptz,
  last_sync_at timestamptz, last_sync_status text, last_error text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (workspace_id, platform, account_id)
);
create table if not exists public.signal_oauth_states (
  state_hash text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade, client_id uuid,
  platform text not null, verifier_ciphertext text not null default '', expires_at timestamptz not null, created_at timestamptz not null default now()
);
create table if not exists public.signal_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.signal_social_connections(id) on delete cascade,
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('queued','running','done','failed')),
  requested int not null, date_from date, date_to date, fetched int not null default 0, imported int not null default 0, updated int not null default 0,
  progress int not null default 0, error text, created_at timestamptz not null default now(), started_at timestamptz, finished_at timestamptz
);

-- 4) Content items = existing signal_metrics, extended (no duplicate table).
alter table public.signal_metrics add column if not exists client_id uuid references public.signal_clients(id) on delete set null;
alter table public.signal_metrics add column if not exists social_connection_id uuid references public.signal_social_connections(id) on delete cascade;
alter table public.signal_metrics add column if not exists external_id text;
alter table public.signal_metrics add column if not exists metric_availability jsonb not null default '{}'::jsonb;
alter table public.signal_metrics add column if not exists details jsonb not null default '{}'::jsonb; -- url, caption, hashtags, duration, thumbnail, transcript
alter table public.signal_metrics alter column views drop not null;    -- unavailable ≠ 0
alter table public.signal_metrics alter column likes drop not null;
alter table public.signal_metrics alter column comments drop not null;
alter table public.signal_metrics alter column shares drop not null;
alter table public.signal_metrics alter column saves drop not null;
create unique index if not exists signal_metrics_connection_external_uidx on public.signal_metrics(social_connection_id, external_id) where social_connection_id is not null;
create index if not exists signal_metrics_ws_client_idx on public.signal_metrics(workspace_id, client_id, published_at desc);

-- Drafts/plan/campaigns: existing tables gain client attribution.
alter table public.signal_content_items add column if not exists client_id uuid references public.signal_clients(id) on delete set null;
alter table public.signal_calendar_items add column if not exists client_id uuid references public.signal_clients(id) on delete set null;
alter table public.signal_calendar_items add column if not exists campaign_id uuid references public.signal_campaigns(id) on delete set null;
alter table public.signal_campaigns add column if not exists client_id uuid references public.signal_clients(id) on delete set null;

-- 5) Analyses, references, AI context and conversations.
create table if not exists public.signal_content_analyses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.signal_workspaces(id) on delete cascade, client_id uuid references public.signal_clients(id) on delete set null,
  kind text not null check (kind in ('text','video','forecast','optimize','reference_compare','account')),
  input jsonb not null default '{}'::jsonb, result jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.signal_reference_collections (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, name text not null, created_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create table if not exists public.signal_reference_items (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, client_id uuid references public.signal_clients(id) on delete set null,
  collection_id uuid references public.signal_reference_collections(id) on delete set null,
  platform text not null, type text not null, url text not null, handle text not null default '', external_id text not null default '',
  note text not null default '', status text not null default 'saved', message text not null default '',
  items jsonb not null default '[]'::jsonb, analysis jsonb, fetched_at timestamptz, created_at timestamptz not null default now(),
  unique (workspace_id, url)
);
create table if not exists public.signal_ai_contexts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade, client_id uuid,
  source_key text not null default '', label text not null, item_ids uuid[] not null default '{}', item_count int not null default 0,
  date_from date, date_to date, analytics jsonb, reference_ids uuid[] not null default '{}', analysis_ids uuid[] not null default '{}',
  origin text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.signal_ai_conversations (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  context_id uuid references public.signal_ai_contexts(id) on delete set null, kind text not null default 'chat',
  title text not null default '', guided jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.signal_ai_messages (
  id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.signal_ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, role text not null check (role in ('user','assistant')),
  content text not null, sources jsonb, created_at timestamptz not null default now()
);

-- 6) AI usage ledger (credits ≠ tokens) — extends 2.0 signal_ai_usage.
alter table public.signal_ai_usage add column if not exists request_id text;
alter table public.signal_ai_usage add column if not exists workspace_id uuid references public.signal_workspaces(id) on delete set null;
alter table public.signal_ai_usage add column if not exists client_id uuid references public.signal_clients(id) on delete set null;
alter table public.signal_ai_usage add column if not exists model text not null default '';
alter table public.signal_ai_usage add column if not exists input_tokens int not null default 0;
alter table public.signal_ai_usage add column if not exists output_tokens int not null default 0;
alter table public.signal_ai_usage add column if not exists credits int not null default 0;
alter table public.signal_ai_usage add column if not exists status text not null default 'succeeded';
alter table public.signal_ai_usage add column if not exists counts_toward_limit boolean not null default false;
-- Duplicate-billing guard: one successful row per (user, request_id).
create unique index if not exists signal_ai_usage_request_uidx on public.signal_ai_usage(user_id, request_id) where request_id is not null and status = 'succeeded';

-- 7) Audit log.
create table if not exists public.signal_audit_logs (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.signal_workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null, action text not null, target_type text not null default '', target_id text not null default '',
  meta jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index if not exists signal_audit_logs_ws_idx on public.signal_audit_logs(workspace_id, created_at desc);

-- 8) RLS helpers (security definer; avoid recursive policy evaluation).
create or replace function public.signal_member_role(target_workspace uuid)
returns text language sql stable security definer set search_path=public as $$
  select role from public.signal_workspace_members where workspace_id=target_workspace and user_id=auth.uid() limit 1;
$$;
create or replace function public.signal_can_access_client(target_workspace uuid, target_client uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select target_client is null
    or public.signal_member_role(target_workspace) in ('owner','admin','manager')
    or exists(select 1 from public.signal_client_access a where a.client_id=target_client and a.user_id=auth.uid());
$$;

do $$ declare t text; begin
  foreach t in array array['signal_clients','signal_client_access','signal_social_connections','signal_oauth_states','signal_sync_jobs','signal_content_analyses','signal_reference_collections','signal_reference_items','signal_ai_contexts','signal_ai_conversations','signal_ai_messages','signal_audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
  end loop;
end $$;
do $$ declare t text; begin
  foreach t in array array['signal_clients','signal_client_access','signal_sync_jobs','signal_content_analyses','signal_reference_collections','signal_reference_items','signal_ai_contexts','signal_ai_conversations','signal_ai_messages','signal_audit_logs'] loop
    execute format('grant select,insert,update,delete on table public.%I to authenticated', t);
  end loop;
end $$;
-- Tokens and OAuth state are server-only (the service role bypasses RLS).
-- Authenticated clients get no access to oauth_states and a column-limited view
-- of social connections that excludes token_ciphertext.
revoke all on table public.signal_oauth_states from authenticated;
revoke all on table public.signal_social_connections from authenticated;
grant select (id, workspace_id, client_id, user_id, platform, status, account_id, handle, name, avatar_url, meta, scopes, token_expires_at, last_sync_at, last_sync_status, last_error, created_at, updated_at) on public.signal_social_connections to authenticated;

drop policy if exists signal_clients_member on public.signal_clients;
create policy signal_clients_member on public.signal_clients for select to authenticated using (public.signal_can_access_client(workspace_id, id));
drop policy if exists signal_clients_manage on public.signal_clients;
create policy signal_clients_manage on public.signal_clients for all to authenticated using (public.signal_member_role(workspace_id) in ('owner','admin','manager')) with check (public.signal_member_role(workspace_id) in ('owner','admin','manager'));
drop policy if exists signal_client_access_read on public.signal_client_access;
create policy signal_client_access_read on public.signal_client_access for select to authenticated using (user_id=auth.uid() or public.signal_member_role(workspace_id) in ('owner','admin'));
drop policy if exists signal_social_read on public.signal_social_connections;
create policy signal_social_read on public.signal_social_connections for select to authenticated using (public.signal_member_role(workspace_id) is not null and public.signal_can_access_client(workspace_id, client_id));
drop policy if exists signal_sync_jobs_read on public.signal_sync_jobs;
create policy signal_sync_jobs_read on public.signal_sync_jobs for select to authenticated using (public.signal_member_role(workspace_id) is not null);
drop policy if exists signal_refs_member on public.signal_reference_items;
create policy signal_refs_member on public.signal_reference_items for all to authenticated using (public.signal_member_role(workspace_id) is not null and public.signal_can_access_client(workspace_id, client_id)) with check (public.signal_member_role(workspace_id) in ('owner','admin','manager','editor','content_creator'));
drop policy if exists signal_ref_cols_member on public.signal_reference_collections;
create policy signal_ref_cols_member on public.signal_reference_collections for all to authenticated using (public.signal_member_role(workspace_id) is not null) with check (public.signal_member_role(workspace_id) in ('owner','admin','manager','editor','content_creator'));
drop policy if exists signal_audit_read on public.signal_audit_logs;
create policy signal_audit_read on public.signal_audit_logs for select to authenticated using (public.signal_member_role(workspace_id) in ('owner','admin','manager'));
-- Private per-user AI data: never shared across users, even inside one workspace.
do $$ declare t text; begin
  foreach t in array array['signal_content_analyses','signal_ai_contexts','signal_ai_conversations','signal_ai_messages'] loop
    execute format('drop policy if exists %I on public.%I', t||'_own', t);
    execute format('create policy %I on public.%I for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid())', t||'_own', t);
  end loop;
end $$;
-- Metrics: replace the 2.0 owner/workspace policy with client-aware access.
drop policy if exists signal_metrics_owner_or_workspace on public.signal_metrics;
drop policy if exists signal_metrics_client_aware on public.signal_metrics;
create policy signal_metrics_client_aware on public.signal_metrics for all to authenticated
  using (user_id=auth.uid() or (workspace_id is not null and public.signal_member_role(workspace_id) is not null and public.signal_can_access_client(workspace_id, client_id)))
  with check (user_id=auth.uid());
