create table public.portfolio_comments (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint portfolio_comments_name_length
    check (char_length(btrim(display_name)) between 1 and 32),
  constraint portfolio_comments_content_length
    check (char_length(btrim(content)) between 1 and 500)
);

alter table public.portfolio_comments enable row level security;

grant select, insert on table public.portfolio_comments to anon, authenticated;

create policy "Public can read portfolio comments"
  on public.portfolio_comments
  for select
  to anon, authenticated
  using (true);

create policy "Visitors can post valid comments"
  on public.portfolio_comments
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(display_name)) between 1 and 32
    and char_length(btrim(content)) between 1 and 500
  );

create index portfolio_comments_created_at_idx
  on public.portfolio_comments (created_at desc);

create table public.drone_war_scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null,
  score integer not null,
  created_at timestamptz not null default now(),
  constraint drone_war_player_name_length
    check (char_length(btrim(player_name)) between 1 and 32),
  constraint drone_war_score_range
    check (score between 1 and 999)
);

alter table public.drone_war_scores enable row level security;

grant select, insert on table public.drone_war_scores to anon, authenticated;

create policy "Public can read drone war scores"
  on public.drone_war_scores
  for select
  to anon, authenticated
  using (true);

create policy "Players can post valid drone war scores"
  on public.drone_war_scores
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(player_name)) between 1 and 32
    and score between 1 and 999
  );

create index drone_war_scores_leaderboard_idx
  on public.drone_war_scores (score desc, created_at asc);
