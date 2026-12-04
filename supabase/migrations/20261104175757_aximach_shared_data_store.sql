create schema if not exists aximach_private;
revoke all on schema aximach_private from public, anon, authenticated;
create table if not exists aximach_private.shared_store (
  store_key text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table aximach_private.shared_store enable row level security;
revoke all on table aximach_private.shared_store from public, anon, authenticated, service_role;
insert into aximach_private.shared_store (store_key, payload, updated_at)
values (
  'primary',
  jsonb_build_object(
    'manufacturingData', null,
    'contacts', '[]'::jsonb,
    'schedules', '[]'::jsonb,
    'logs', '[]'::jsonb
  ),
  now()
)
on conflict (store_key) do nothing;