-- Review in staging first. NextAuth identifies rows in public.users.
begin;
create table public.custom_templates (
  user_id uuid not null references public.users(id) on delete cascade,
  id uuid not null,
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and payload ? 'id'
    and payload->>'id' = id::text and octet_length(payload::text) <= 36000
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.custom_templates enable row level security;
revoke all on public.custom_templates from anon, authenticated;
grant select, insert, update, delete on public.custom_templates to service_role;
-- Direct access requires a matching Supabase Auth UUID. NextAuth uses the
-- server action with an explicit public.users owner filter instead.
grant select on public.custom_templates to authenticated;
create policy "read own templates" on public.custom_templates
  for select to authenticated using ((select auth.uid()) = user_id);
commit;
