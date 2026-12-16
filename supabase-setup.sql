create table if not exists public.bellringer (
  id boolean primary key default true check (id),
  text text not null default 'No bell ringer has been published yet.'
    check (char_length(text) <= 1000),
  updated_at timestamptz not null default now()
);

create or replace function public.set_bellringer_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_bellringer_updated_at on public.bellringer;
create trigger set_bellringer_updated_at
  before update on public.bellringer
  for each row
  execute function public.set_bellringer_updated_at();

insert into public.bellringer (id)
values (true)
on conflict (id) do nothing;

alter table public.bellringer enable row level security;

grant select on public.bellringer to anon, authenticated;
grant update on public.bellringer to authenticated;

drop policy if exists "Anyone can read the bell ringer" on public.bellringer;
create policy "Anyone can read the bell ringer"
  on public.bellringer for select
  to anon, authenticated
  using (true);

drop policy if exists "Only the teacher can update the bell ringer" on public.bellringer;
create policy "Only the teacher can update the bell ringer"
  on public.bellringer for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ryan.harner@greatoaks.org')
  with check ((auth.jwt() ->> 'email') = 'ryan.harner@greatoaks.org');
