import { bigint, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });

export const confirmations = pgTable('confirmations', {
  idHash: text('id_hash').primaryKey(),
  userId: uuid('user_id').notNull(),
  cartVersion: integer('cart_version').notNull(),
  profileVersion: integer('profile_version').notNull(),
  totalPaise: integer('total_paise').notNull(),
  status: text('status').notNull(),
  claimToken: uuid('claim_token'),
  claimedUntil: time('claimed_until'),
  expiresAt: time('expires_at').notNull(),
  orderId: uuid('order_id'),
  approval: text('approval'),
  summary: jsonb('summary'),
});

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  confirmationHash: text('confirmation_hash').notNull(),
  status: text('status').notNull(),
  restaurantId: text('restaurant_id').notNull(),
  restaurantName: text('restaurant_name').notNull(),
  subtotalPaise: integer('subtotal_paise').notNull(),
  deliveryFeePaise: integer('delivery_fee_paise').notNull(),
  taxPaise: integer('tax_paise').notNull(),
  totalPaise: integer('total_paise').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  etaMinutes: integer('eta_minutes').notNull(),
  placedAt: time('placed_at').notNull().defaultNow(),
  statusChangedAt: time('status_changed_at').notNull().defaultNow(),
});

export const orderItems = pgTable('order_items', {
  orderId: uuid('order_id').notNull(),
  position: integer('position').notNull(),
  item: jsonb('item').notNull(),
});

export const statusHistory = pgTable('status_history', {
  orderId: uuid('order_id').notNull(),
  status: text('status').notNull(),
  at: time('at').notNull().defaultNow(),
});

export const outbox = pgTable('outbox', {
  id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity(),
  payload: jsonb('payload').notNull(),
  processedAt: time('processed_at'),
});
