-- Add iMessage tapback reactions and reply-to support
alter table public.messages
  add column if not exists reactions jsonb not null default '{}'::jsonb,
  add column if not exists reply_to uuid references public.messages(id) on delete set null;
