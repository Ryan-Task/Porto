create table public.admin_login_codes (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  code_hash text not null check (char_length(code_hash) = 64),
  attempts integer not null default 0 check (attempts between 0 and 5),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);

alter table public.admin_login_codes enable row level security;
revoke all on public.admin_login_codes from public, anon, authenticated;
grant all on public.admin_login_codes to service_role;

create index admin_login_codes_rate_limit_idx
  on public.admin_login_codes (user_id, created_at desc);

create unique index admin_login_codes_one_active_per_session_idx
  on public.admin_login_codes (user_id, session_id)
  where consumed_at is null;

create table public.admin_mfa_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  verified_until timestamptz not null
);

alter table public.admin_mfa_sessions enable row level security;
revoke all on public.admin_mfa_sessions from public, anon, authenticated;
grant all on public.admin_mfa_sessions to service_role;

create index admin_mfa_sessions_user_idx
  on public.admin_mfa_sessions (user_id, verified_until desc);

create or replace function public.claim_admin_login_code(
  p_challenge_id uuid,
  p_user_id uuid,
  p_session_id uuid
)
returns table(code_hash text, attempts integer, expires_at timestamptz)
language sql
security definer
set search_path = ''
as $$
  update public.admin_login_codes as challenge
  set attempts = challenge.attempts + 1
  where challenge.id = p_challenge_id
    and challenge.user_id = p_user_id
    and challenge.session_id = p_session_id
    and challenge.consumed_at is null
    and challenge.expires_at > now()
    and challenge.attempts < 5
  returning challenge.code_hash, challenge.attempts, challenge.expires_at;
$$;

revoke all on function public.claim_admin_login_code(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_admin_login_code(uuid, uuid, uuid)
  to service_role;

create or replace function public.is_portfolio_admin_mfa()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_admins as admin
    join public.admin_mfa_sessions as verified
      on verified.user_id = admin.user_id
    where admin.user_id = (select auth.uid())
      and verified.session_id::text = ((select auth.jwt())->>'session_id')
      and verified.verified_until > now()
  );
$$;

revoke all on function public.is_portfolio_admin_mfa() from public, anon;
grant execute on function public.is_portfolio_admin_mfa() to authenticated;

drop policy "Portfolio admins can read all items"
  on public.portfolio_items;
drop policy "Portfolio admins can create items"
  on public.portfolio_items;
drop policy "Portfolio admins can update items"
  on public.portfolio_items;
drop policy "Portfolio admins can delete items"
  on public.portfolio_items;

create policy "Verified portfolio admins can read all items"
  on public.portfolio_items
  for select
  to authenticated
  using ((select public.is_portfolio_admin_mfa()));

create policy "Verified portfolio admins can create items"
  on public.portfolio_items
  for insert
  to authenticated
  with check ((select public.is_portfolio_admin_mfa()));

create policy "Verified portfolio admins can update items"
  on public.portfolio_items
  for update
  to authenticated
  using ((select public.is_portfolio_admin_mfa()))
  with check ((select public.is_portfolio_admin_mfa()));

create policy "Verified portfolio admins can delete items"
  on public.portfolio_items
  for delete
  to authenticated
  using ((select public.is_portfolio_admin_mfa()));

drop policy "Portfolio admins can read all comments"
  on public.portfolio_comments;
drop policy "Portfolio admins can moderate comments"
  on public.portfolio_comments;
drop policy "Portfolio admins can delete comments"
  on public.portfolio_comments;

create policy "Verified portfolio admins can read all comments"
  on public.portfolio_comments
  for select
  to authenticated
  using ((select public.is_portfolio_admin_mfa()));

create policy "Verified portfolio admins can moderate comments"
  on public.portfolio_comments
  for update
  to authenticated
  using ((select public.is_portfolio_admin_mfa()))
  with check ((select public.is_portfolio_admin_mfa()));

create policy "Verified portfolio admins can delete comments"
  on public.portfolio_comments
  for delete
  to authenticated
  using ((select public.is_portfolio_admin_mfa()));

drop policy "Portfolio admins can upload media"
  on storage.objects;
drop policy "Portfolio admins can update media"
  on storage.objects;
drop policy "Portfolio admins can delete media"
  on storage.objects;

create policy "Verified portfolio admins can upload media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin_mfa())
  );

create policy "Verified portfolio admins can update media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin_mfa())
  )
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin_mfa())
  );

create policy "Verified portfolio admins can delete media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin_mfa())
  );
