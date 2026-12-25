-- A friend's line carries who added it and the diet rules it was checked against. Null is the owner.
alter table cart_items add column eater jsonb;
alter table cart_items drop constraint cart_items_pkey;
create unique index cart_items_line on cart_items (user_id, dish_id, (coalesce(eater ->> 'id', '')));

-- At most one open invitation per cart, for one restaurant.
create table group_links (
  owner_id uuid primary key,
  code text not null unique,
  restaurant_id text not null,
  host_name text not null,
  -- The host's spending limit when the link was made.
  limit_paise integer,
  expires_at timestamptz not null
);
