-- Profiles table for Arshad and Pragya (no auth)
create table if not exists public.profiles (
  id text primary key,
  name text not null,
  last_seen timestamptz
);

insert into public.profiles (id, name) values
  ('arshad', 'Arshad'),
  ('pragya', 'Pragya')
on conflict (id) do nothing;

-- Messages table
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id text not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  read_at timestamptz
);

create index if not exists messages_created_at_idx on public.messages (created_at);

-- Enable Row Level Security with anon access (no auth)
alter table public.profiles enable row level security;
alter table public.messages enable row level security;

create policy "Allow anon read profiles"
  on public.profiles for select
  to anon
  using (true);

create policy "Allow anon update profiles"
  on public.profiles for update
  to anon
  using (true)
  with check (true);

create policy "Allow anon read messages"
  on public.messages for select
  to anon
  using (true);

create policy "Allow anon insert messages"
  on public.messages for insert
  to anon
  with check (sender_id in ('arshad', 'pragya'));

create policy "Allow anon update messages"
  on public.messages for update
  to anon
  using (true)
  with check (true);

-- Enable Realtime for messages
alter publication supabase_realtime add table public.messages;
