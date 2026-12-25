#!/bin/sh
# One schema and one login role per service. A role can only use its own schema.
set -eu

create_owner() {
  psql -v ON_ERROR_STOP=1 -v owner="$1" -v password="$2" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
create role :"owner" login password :'password';
create schema :"owner" authorization :"owner";
alter role :"owner" set search_path = :"owner";
SQL
}

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -c 'revoke all on schema public from public;'

create_owner identity "$IDENTITY_DB_PASSWORD"
create_owner catalog "$CATALOG_DB_PASSWORD"
create_owner cart "$CART_DB_PASSWORD"
create_owner orders "$ORDER_DB_PASSWORD"
create_owner agent "$AGENT_DB_PASSWORD"
