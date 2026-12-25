-- An order an outside assistant wants to place waits for the user's answer.
alter table confirmations
  add column approval text check (approval in ('REQUIRED', 'APPROVED', 'REJECTED')),
  -- What the user is shown when asked: restaurant, dishes, total and address.
  add column summary jsonb;
