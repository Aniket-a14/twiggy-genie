import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  passwordHash: text('password_hash'),
  createdAt: createdAt(),
});

export const profiles = pgTable('profiles', {
  userId: uuid('user_id').primaryKey(),
  diet: text('diet').notNull(),
  allergens: text('allergens').array().notNull(),
  unverifiableAllergens: text('unverifiable_allergens').array().notNull(),
  city: text('city').notNull(),
  budgetPaise: integer('budget_paise'),
  version: integer('version').notNull().default(1),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const addresses = pgTable('addresses', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  label: text('label').notNull(),
  line: text('line').notNull(),
  city: text('city').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  isDefault: boolean('is_default').notNull(),
  createdAt: createdAt(),
});

export const tokens = pgTable('tokens', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  scope: text('scope').notNull().default('full'),
  createdAt: createdAt(),
});
