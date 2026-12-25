create table carts (
  user_id uuid primary key,
  -- Rises on every change; a confirmation is only valid for the version it previewed.
  version integer not null default 0,
  restaurant_id text,
  request_limit_paise integer,
  -- The highest total the user agreed to when it exceeded their limit.
  approved_total_paise integer,
  locked_by uuid,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create table cart_items (
  user_id uuid not null references carts (user_id) on delete cascade,
  dish_id text not null,
  quantity integer not null check (quantity between 1 and 50),
  position integer not null,
  primary key (user_id, dish_id)
);
