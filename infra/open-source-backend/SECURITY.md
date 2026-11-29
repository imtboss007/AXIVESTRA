# Security notes for the AXIVESTRA local backend prototype

- Local-only development stack. Do not expose its ports to a public network.
- Never paste production credentials into .env.
- Do not run demo/seed.sql against any hosted database.
- The Hono bridge currently connects to PostgreSQL with the local Compose superuser for ease of testing. This is **not an acceptable production privilege**. Replace it with a narrowly scoped identity-provisioning role/function before any deployment.
- PostgREST receives only short-lived gateway-signed JWTs; the external Keycloak token is not forwarded.
- Company records and discovery rows are protected with PostgreSQL RLS. Do not disable RLS or grant web_anon table access.
- The local realm permits password grant to simplify automated smoke tests. Production must use Authorization Code + PKCE; do not enable password grant for real users.
- This pilot does not yet implement production key rotation, refresh/revocation propagation, account linking, MFA policy, rate limiting, audit export, private S3 bucket policy, or disaster recovery.
- Delete the local volume with docker compose down -v when finished.
