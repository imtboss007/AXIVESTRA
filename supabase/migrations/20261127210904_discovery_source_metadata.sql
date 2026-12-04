alter table public.discovery_source_registry
  add column if not exists render_mode text not null default 'http'
  check (render_mode in ('http','browser'));

alter table public.discovery_source_registry
  add column if not exists field_schema jsonb not null default '{}'::jsonb
  check (jsonb_typeof(field_schema) = 'object');

comment on column public.discovery_source_registry.render_mode is
  'Approved retrieval mode. Browser rendering is restricted to permitted public pages.';
comment on column public.discovery_source_registry.field_schema is
  'Explicit source field definitions used to validate extraction mappings.';
