-- PostgREST role-switching model. No anonymous access to application tables.
CREATE ROLE authenticator NOINHERIT LOGIN PASSWORD 'local-only-authenticator-password';
CREATE ROLE web_anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
GRANT web_anon, authenticated TO authenticator;
