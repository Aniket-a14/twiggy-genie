import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  real,
  smallint,
  text,
} from 'drizzle-orm/pg-core';

export const restaurants = pgTable('restaurants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  cuisine: text('cuisine').notNull(),
  description: text('description').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  rating: real('rating').notNull(),
  priceBand: smallint('price_band').notNull(),
  openHours: text('open_hours').notNull(),
  opensAt: smallint('opens_at').notNull(),
  closesAt: smallint('closes_at').notNull(),
  isOpen: boolean('is_open').notNull(),
});

export const dishes = pgTable('dishes', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurant_id').notNull(),
  name: text('name').notNull(),
  vegType: text('veg_type').notNull(),
  jainFriendly: boolean('jain_friendly').notNull(),
  spiceLevel: smallint('spice_level').notNull(),
  allergens: text('allergens').array().notNull(),
  pricePaise: integer('price_paise').notNull(),
  prepMinutes: smallint('prep_minutes').notNull(),
  rating: real('rating').notNull(),
});

export const importRuns = pgTable('import_runs', {
  sourceSha256: jsonb('source_sha256').notNull(),
  report: jsonb('report').notNull(),
});
