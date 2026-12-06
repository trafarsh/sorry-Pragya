-- Add edited_at column for message editing
alter table public.messages
  add column if not exists edited_at timestamptz;

-- Allow anon delete for unsend
create policy "Allow anon delete messages"
  on public.messages for delete
  to anon
  using (true);
