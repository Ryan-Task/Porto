create table public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.portfolio_admins enable row level security;

grant select on public.portfolio_admins to authenticated;

create policy "Admins can read their own admin record"
  on public.portfolio_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public, anon;
grant execute on function public.is_portfolio_admin() to authenticated;

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null
    check (kind in ('project', 'certificate', 'award')),
  title text not null
    check (char_length(btrim(title)) between 1 and 120),
  category text not null
    check (char_length(btrim(category)) between 1 and 100),
  description text not null
    check (char_length(btrim(description)) between 1 and 2000),
  image_url text
    check (
      image_url is null
      or (
        char_length(image_url) <= 2048
        and (
          (image_url like '/%' and image_url not like '//%')
          or image_url ~* '^https://'
        )
      )
    ),
  image_variant text
    check (image_variant is null or image_variant = 'mobile'),
  stack text
    check (stack is null or char_length(stack) <= 200),
  sort_order integer not null default 0
    check (sort_order between 0 and 10000),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolio_items enable row level security;

grant select on public.portfolio_items to anon, authenticated;
grant insert, update, delete on public.portfolio_items to authenticated;

create policy "Public can read published portfolio items"
  on public.portfolio_items
  for select
  to anon, authenticated
  using (is_published);

create policy "Portfolio admins can read all items"
  on public.portfolio_items
  for select
  to authenticated
  using ((select public.is_portfolio_admin()));

create policy "Portfolio admins can create items"
  on public.portfolio_items
  for insert
  to authenticated
  with check ((select public.is_portfolio_admin()));

create policy "Portfolio admins can update items"
  on public.portfolio_items
  for update
  to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));

create policy "Portfolio admins can delete items"
  on public.portfolio_items
  for delete
  to authenticated
  using ((select public.is_portfolio_admin()));

create index portfolio_items_public_order_idx
  on public.portfolio_items (kind, sort_order)
  where is_published;

alter table public.portfolio_comments
  add column is_visible boolean not null default true;

drop policy if exists "Public can read portfolio comments"
  on public.portfolio_comments;

create policy "Public can read visible portfolio comments"
  on public.portfolio_comments
  for select
  to anon, authenticated
  using (is_visible);

create policy "Portfolio admins can read all comments"
  on public.portfolio_comments
  for select
  to authenticated
  using ((select public.is_portfolio_admin()));

create policy "Portfolio admins can moderate comments"
  on public.portfolio_comments
  for update
  to authenticated
  using ((select public.is_portfolio_admin()))
  with check ((select public.is_portfolio_admin()));

create policy "Portfolio admins can delete comments"
  on public.portfolio_comments
  for delete
  to authenticated
  using ((select public.is_portfolio_admin()));

revoke insert on public.portfolio_comments from anon, authenticated;
grant insert (display_name, content)
  on public.portfolio_comments to anon, authenticated;
grant update, delete on public.portfolio_comments to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view portfolio media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

create policy "Portfolio admins can upload media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin())
  );

create policy "Portfolio admins can update media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin())
  )
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin())
  );

create policy "Portfolio admins can delete media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_portfolio_admin())
  );

insert into public.portfolio_items (
  slug, kind, title, category, description, image_url, image_variant, stack, sort_order
)
values
  (
    'repair-service-platform', 'project', 'Repair Service Platform',
    'WEB PLATFORM',
    'A repair service platform with a CMS for managing services, customers, and orders, plus printable receipts and Midtrans payments.',
    '/project.png', null, 'WEB DEVELOPMENT / CMS / PAYMENTS', 10
  ),
  (
    'real-time-data-experience', 'project', 'Real Time Data Experience',
    'INTERACTIVE PRODUCT',
    'A mobile app focused on real time data visualization and clear, responsive interactions.',
    '/project2.png', null, 'FRONTEND / DATA VISUALIZATION', 20
  ),
  (
    'smart-school-platform', 'project', 'Smart School Platform',
    'AI / IOT / WEB',
    'A school website combining an AI chatbot, RFID student attendance, and an integrated online library.',
    '/project3.png', null, 'WEB DEVELOPMENT / AI / RFID', 30
  ),
  (
    'smart-car-wash-booking-app', 'project', 'Smart Car Wash Booking App',
    'MOBILE APP / BOOKING SYSTEM',
    'A mobile car wash booking system with an admin dashboard for managing bookings and service operations.',
    '/smart-carwash-booking-app.jpeg', 'mobile',
    'MOBILE APPLICATION / SMART BOOKING / ADMIN DASHBOARD', 40
  ),
  (
    'sigab-flood-risk-dashboard', 'project', 'SIGAB Flood Risk Dashboard',
    'GIS / FLOOD RISK',
    'A geographic flood information system for checking local flood risk, weather forecasts, flood history, rainfall, and early warnings down to village level.',
    '/sigab-flood-risk-dashboard.png', null,
    'GEOGRAPHIC INFORMATION / WEATHER / EARLY WARNING', 50
  ),
  (
    'ami-software-engineering-level-1-2025', 'certificate',
    'Software Engineering Competency Level 1', 'AMIGROUP / 2025',
    'Competency certificate in Software Engineering, awarded after the Level 1 skills assessment.',
    '/certificates/ami-software-engineering-level-1-2025.jpeg', null, null, 10
  ),
  (
    'maspion-software-engineering-2026', 'certificate',
    'Software Engineering Competency', 'MASPION IT / 2026',
    'Software Engineering skills competency certificate from SMK Negeri 2 Buduran and Maspion IT.',
    '/certificates/maspion-software-engineering-2026.jpeg', null, null, 20
  ),
  (
    'gauda-spark-digital-innovation', 'certificate',
    'Gauda Spark Digital Innovation', 'PARTICIPANT / 2026',
    'Participant recognition for a digital innovation and technology solution challenge.',
    '/certificates/gauda-spark-digital-innovation.jpeg', null, null, 30
  ),
  (
    'logicodix-unesa-2026', 'certificate',
    'Logicodix 2026', 'UNESA / 2026',
    'Participant certificate for Logicodix 2026, themed NextGen Digital Innovation.',
    '/certificates/logicodix-unesa-2026.jpeg', null, null, 40
  ),
  (
    'karya-inspirasi-english-training', 'certificate',
    'Certified English Learner', 'KARYA INSPIRASI / 2024',
    'Recognition for completing the Karya Inspirasi Indonesia English Training Program.',
    '/certificates/karya-inspirasi-english-training.png', null, null, 50
  ),
  (
    'proactive-robotics-industrial-visit-2024', 'certificate',
    'Proactive Robotics Industry Visit', 'INDUSTRIAL VISIT / 2024',
    'Certificate of participation in an industrial visit to Proactive Robotika.',
    '/certificates/proactive-robotics-industrial-visit-2024.png', null, null, 60
  ),
  (
    'hexa-integra-internship-2025', 'certificate',
    'Internship Certificate', 'HEXA INTEGRA MANDIRI / 2025',
    'Completed a six month Software Engineering internship with an excellent rating.',
    '/certificates/hexa-integra-internship-2025.png', null, null, 70
  ),
  (
    'jhic-most-innovative-team-2025', 'award',
    'Most Innovative Team', 'JHIC / 2025',
    'Appreciation award for contributions and achievements as Most Innovative Team in the Jagoan Hosting Infra Competition.',
    '/jhic-most-innovative-team-2025.jpeg', null, null, 10
  )
on conflict (slug) do nothing;
