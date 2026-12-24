create table if not exists public.accessibility_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  text_size text not null default 'standard' check (text_size in ('standard', 'large', 'extra_large')),
  high_contrast boolean not null default false,
  reduce_motion boolean not null default false,
  quiet_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.accessibility_preferences enable row level security;

revoke all on public.accessibility_preferences from anon, authenticated;
grant select, insert, update on public.accessibility_preferences to authenticated;

create policy "Read own accessibility preferences" on public.accessibility_preferences
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Create own accessibility preferences" on public.accessibility_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Update own accessibility preferences" on public.accessibility_preferences
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);