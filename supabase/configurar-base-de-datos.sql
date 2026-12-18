-- Mis Manhwas: base de datos compartida para dos lectoras.
-- Pegar todo esto en Supabase > SQL Editor > New query, y tocar "Run".

create table if not exists public.titulos (
  id text primary key,
  data jsonb not null,
  borrado boolean not null default false,
  actualizado timestamptz not null default now(),
  actualizado_por uuid default auth.uid()
);
alter table public.titulos enable row level security;
-- Solo las usuarias con sesión pueden usar la tabla (los visitantes sin sesión, no).
grant select, insert, update on public.titulos to authenticated;

create policy "lectoras pueden ver" on public.titulos for select to authenticated using (true);
create policy "lectoras pueden agregar" on public.titulos for insert to authenticated with check (true);
create policy "lectoras pueden editar" on public.titulos for update to authenticated using (true) with check (true);

alter publication supabase_realtime add table public.titulos;

insert into storage.buckets (id, name, public) values ('imagenes', 'imagenes', false) on conflict (id) do nothing;
create policy "lectoras ven imagenes" on storage.objects for select to authenticated using (bucket_id = 'imagenes');
create policy "lectoras suben imagenes" on storage.objects for insert to authenticated with check (bucket_id = 'imagenes');
create policy "lectoras cambian imagenes" on storage.objects for update to authenticated using (bucket_id = 'imagenes');
create policy "lectoras borran imagenes" on storage.objects for delete to authenticated using (bucket_id = 'imagenes');
