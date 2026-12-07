-- Add email to profiles
alter table public.profiles
  add column if not exists email text;

-- Add media_url and media_type to messages
alter table public.messages
  add column if not exists media_url text,
  add column if not exists media_type text;

-- Create public storage bucket for chat images and audio
insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', true)
on conflict (id) do nothing;

-- Allow anon upload and read in chat-media bucket
create policy "Allow anon upload chat-media"
  on storage.objects for insert
  to anon
  with check (bucket_id = 'chat-media');

create policy "Allow anon read chat-media"
  on storage.objects for select
  to anon
  using (bucket_id = 'chat-media');
