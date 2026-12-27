-- Run once in the Supabase SQL Editor as the project owner.
begin;

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;
create policy "Users can check their own admin membership" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));
-- No client INSERT/UPDATE/DELETE grants or policies: signing up cannot grant admin access.

create table public.portfolio (
  id integer primary key check (id = 1),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  version integer not null default 0 check (version >= 0),
  updated_at timestamptz not null default now()
);
alter table public.portfolio enable row level security;
revoke all on public.portfolio from anon, authenticated;
grant select on public.portfolio to anon, authenticated;
grant update (content, version) on public.portfolio to authenticated;
create policy "Public portfolio is readable" on public.portfolio
  for select to anon, authenticated using (true);
create policy "Only admins may update portfolio" on public.portfolio
  for update to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));

create function public.stamp_portfolio_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.version <> old.version + 1 then
    raise exception 'Portfolio version must increase by exactly one';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
create trigger portfolio_updated before update on public.portfolio
  for each row execute function public.stamp_portfolio_update();

commit;
