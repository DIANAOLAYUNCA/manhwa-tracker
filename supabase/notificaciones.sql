-- Notificaciones al celular: pega todo esto en Supabase > SQL Editor > Run.
-- Se puede correr más de una vez sin problema.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Los celulares que aceptaron recibir notificaciones.
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null,
  tz text,
  hora int default 19,
  creado timestamptz default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "cada una sus avisos" on public.push_subs;
create policy "cada una sus avisos" on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;

-- Configuración privada (llaves de las notificaciones). Nadie desde la app puede leerla.
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid jsonb
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config (id) values (1) on conflict do nothing;

-- La función "recordatorios" usa estos permisos.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.push_subs, public.push_config to service_role;
grant select on public.titulos to service_role;

-- Cada hora, a en punto, la base de datos llama a la función (ella decide a quién avisar).
select cron.unschedule('recordatorios-manhwa') where exists (select 1 from cron.job where jobname = 'recordatorios-manhwa');
select cron.schedule('recordatorios-manhwa', '0 * * * *', $$
  select net.http_post(
    url := 'https://cysglggjiahpprxkuhow.supabase.co/functions/v1/recordatorios',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-token', (select token from public.push_config where id = 1)),
    body := '{}'::jsonb
  );
$$);
