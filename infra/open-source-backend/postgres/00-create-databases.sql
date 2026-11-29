-- Separate Keycloak's identity database from AXIVESTRA application data.
-- This file is executed only when the disposable local PostgreSQL volume is first created.
CREATE DATABASE keycloak;
