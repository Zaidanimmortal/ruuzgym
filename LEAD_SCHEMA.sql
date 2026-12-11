-- RuuzGym Lead Dashboard schema
-- Run this in Supabase SQL Editor.

create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event_name text not null check (event_name in (
    'page_view', 'product_view', 'product_click', 'product_image_open',
    'category_view', 'whatsapp_click', 'advisor_started', 'advisor_completed'
  )),
  visitor_id text not null,
  session_id text not null,
  page_path text not null default '/',
  referrer text,
  source text not null default 'direct',
  product_id integer,
  product_name text,
  category text,
  metadata jsonb not null default '{}'::jsonb,
  user_agent text
);

create index if not exists events_created_at_idx on public.events (created_at desc);
create index if not exists events_name_idx on public.events (event_name);
create index if not exists events_product_idx on public.events (product_id, product_name);
create index if not exists events_source_idx on public.events (source);

alter table public.events enable row level security;

-- The public website may write anonymous event records using the anon key.
drop policy if exists "Public can record events" on public.events;
create policy "Public can record events"
  on public.events for insert
  to anon, authenticated
  with check (
    length(visitor_id) between 12 and 100
    and length(session_id) between 12 and 100
    and length(page_path) <= 500
    and length(event_name) <= 40
  );

-- Only signed-in dashboard users may read event data.
drop policy if exists "Signed-in users can view events" on public.events;
create policy "Signed-in users can view events"
  on public.events for select
  to authenticated
  using (true);

-- Optional: create a view for future server-side reporting.
create or replace view public.event_summary as
select
  event_name,
  date_trunc('day', created_at)::date as day,
  source,
  product_id,
  product_name,
  category,
  count(*)::int as total
from public.events
group by event_name, date_trunc('day', created_at)::date, source, product_id, product_name, category;

-- Recommended Supabase settings:
-- Authentication > Providers > Email: enable Email provider.
-- Authentication > Users: create one dashboard user manually.
-- Never put the Supabase service_role key in this website.
