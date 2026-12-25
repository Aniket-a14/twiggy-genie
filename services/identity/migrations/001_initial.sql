create table users (
  id uuid primary key,
  name text not null,
  email text unique,
  password_hash text,
  created_at timestamptz not null default now()
);

create table profiles (
  user_id uuid primary key references users (id) on delete cascade,
  diet text not null check (diet in ('veg', 'jain', 'eggetarian', 'nonveg')),
  allergens text[] not null default '{}',
  unverifiable_allergens text[] not null default '{}',
  city text not null,
  budget_paise integer check (budget_paise > 0),
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create table addresses (
  id uuid primary key,
  user_id uuid not null references users (id) on delete cascade,
  label text not null,
  line text not null,
  city text not null,
  latitude double precision not null,
  longitude double precision not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index addresses_user on addresses (user_id);
create unique index addresses_one_default on addresses (user_id) where is_default;

-- Only a SHA-256 of each token is stored.
create table tokens (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index tokens_user on tokens (user_id);
