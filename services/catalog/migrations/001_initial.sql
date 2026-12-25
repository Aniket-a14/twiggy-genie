create table restaurants (
  id text primary key,
  name text not null,
  city text not null,
  cuisine text not null,
  -- Untrusted text. Stored for completeness; no query used by an API selects it.
  description text not null,
  latitude double precision not null,
  longitude double precision not null,
  rating real not null,
  price_band smallint not null,
  open_hours text not null,
  opens_at smallint not null,
  closes_at smallint not null,
  is_open boolean not null
);
create index restaurants_city on restaurants (city);

create table dishes (
  id text primary key,
  restaurant_id text not null references restaurants (id),
  name text not null,
  veg_type text not null check (veg_type in ('veg', 'egg', 'nonveg')),
  jain_friendly boolean not null,
  spice_level smallint not null,
  allergens text[] not null,
  price_paise integer not null check (price_paise > 0),
  prep_minutes smallint not null,
  rating real not null
);
create index dishes_restaurant on dishes (restaurant_id);

create table import_runs (
  id bigint generated always as identity primary key,
  source_sha256 jsonb not null,
  report jsonb not null,
  imported_at timestamptz not null default now()
);
