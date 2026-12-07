-- Add pinned, starred, and vanish mode columns
alter table public.messages
  add column if not exists is_pinned boolean not null default false,
  add column if not exists is_starred boolean not null default false,
  add column if not exists is_vanish boolean not null default false;
