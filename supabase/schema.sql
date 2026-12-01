-- DJ NOVA database. Run once in Supabase: SQL Editor → New query → paste → Run.
-- The site talks to these tables only from the server with the service_role key,
-- so RLS is enabled with no public policies (anonymous clients get nothing).

create table if not exists public.bookings (
  id          text primary key,
  type        text not null,
  date        date not null,
  time        text not null,
  hours       int  not null,
  venue       text not null,
  addr        text not null default '',
  km          int  not null default 0,
  guests      int  not null default 0,
  pkg         text not null,
  addons      text[] not null default '{}',
  name        text not null,
  phone       text not null,
  msgr        text not null default 'WhatsApp',
  note        text not null default '',
  pay         text not null default '',
  status      text not null default 'new' check (status in ('new','ok','paid','done','cancelled')),
  total       int  not null default 0,
  prepay      int  not null default 0,
  must        jsonb not null default '[]',
  never       jsonb not null default '[]',
  moments     jsonb not null default '{}',
  timeline    jsonb not null default '[]',
  created_at  timestamptz not null default now()
);
-- One active booking per day: protects against two clients booking the same date at once.
create unique index if not exists bookings_one_per_day on public.bookings (date) where status <> 'cancelled';

create table if not exists public.blocked_dates (
  date date primary key
);

create table if not exists public.reviews (
  id          bigint generated always as identity primary key,
  name        text not null,
  ev          text not null,
  stars       int  not null check (stars between 1 and 5),
  txt         text not null,
  approved    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.live_requests (
  id          bigint generated always as identity primary key,
  song        text not null,
  tbl         text not null default '',
  from_name   text not null default '',
  msg         text not null default '',
  vip         boolean not null default false,
  votes       int not null default 1,
  played      boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.poll (
  genre text primary key,
  votes int not null default 0
);
insert into public.poll (genre, votes) values ('Հայկական',0),('Ռուսական',0),('Club',0),('Ռետրո',0)
on conflict (genre) do nothing;

create or replace function public.vote_request(rid bigint) returns void language sql as $$
  update public.live_requests set votes = votes + 1 where id = rid and played = false;
$$;
create or replace function public.vote_poll(g text) returns void language sql as $$
  update public.poll set votes = votes + 1 where genre = g;
$$;

alter table public.bookings      enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.reviews       enable row level security;
alter table public.live_requests enable row level security;
alter table public.poll          enable row level security;

revoke execute on function public.vote_request(bigint) from anon, authenticated;
revoke execute on function public.vote_poll(text) from anon, authenticated;
