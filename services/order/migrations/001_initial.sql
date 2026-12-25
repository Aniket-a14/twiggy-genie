create table confirmations (
  -- SHA-256 of the confirmation id; the id itself is never stored.
  id_hash text primary key,
  user_id uuid not null,
  cart_version integer not null,
  profile_version integer not null,
  total_paise integer not null,
  status text not null check (status in ('PENDING', 'CLAIMED', 'USED')),
  claim_token uuid,
  claimed_until timestamptz,
  expires_at timestamptz not null,
  order_id uuid,
  created_at timestamptz not null default now()
);
create index confirmations_user on confirmations (user_id);

create table orders (
  id uuid primary key,
  user_id uuid not null,
  -- One order per confirmation, whatever the application does.
  confirmation_hash text not null unique,
  status text not null check (status in
    ('PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
  restaurant_id text not null,
  restaurant_name text not null,
  subtotal_paise integer not null,
  delivery_fee_paise integer not null,
  tax_paise integer not null,
  total_paise integer not null,
  delivery_address text not null,
  eta_minutes integer not null,
  placed_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now()
);
create index orders_user on orders (user_id, placed_at desc);
create index orders_active on orders (status_changed_at)
  where status not in ('DELIVERED', 'CANCELLED');

-- A snapshot: later catalog changes never alter a placed order.
create table order_items (
  order_id uuid not null references orders (id) on delete cascade,
  position integer not null,
  item jsonb not null,
  primary key (order_id, position)
);

create table status_history (
  order_id uuid not null references orders (id) on delete cascade,
  status text not null,
  at timestamptz not null default now(),
  primary key (order_id, status)
);

create table outbox (
  id bigint generated always as identity primary key,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index outbox_pending on outbox (id) where processed_at is null;
