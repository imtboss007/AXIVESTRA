create or replace function public.get_axivestra_search_gateway_token()
returns text
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret
  from vault.decrypted_secrets
  where name = 'axivestra_search_gateway_token'
  order by created_at desc
  limit 1
$$;

revoke all on function public.get_axivestra_search_gateway_token() from public, anon, authenticated;
grant execute on function public.get_axivestra_search_gateway_token() to service_role;

comment on function public.get_axivestra_search_gateway_token() is
  'Returns the encrypted-at-rest SearXNG gateway bearer token to trusted service-role Edge Functions only.';
