import { randomUUID } from 'node:crypto';
import {
  type Allergen,
  type addressInputSchema,
  type City,
  type Diet,
  type Profile,
  type ProfileUpdate,
  toPaise,
  toRupees,
} from '@twiggy/contracts';
import { type Database, notFound } from '@twiggy/service-kit';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { cityCentre } from '../domain/location.ts';
import { addresses, profiles, users } from '../infrastructure/schema.ts';
import { allergenColumns, requireCity } from './profile-values.ts';

type AddressInput = z.infer<typeof addressInputSchema>;
type AddressRow = typeof addresses.$inferSelect;

export function createProfiles(database: Database) {
  const bumpVersion = { version: sql`${profiles.version} + 1`, updatedAt: new Date() };

  async function read(userId: string): Promise<Profile> {
    const [row] = await database
      .select()
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId))
      .where(eq(profiles.userId, userId));
    if (!row) throw notFound('Profile');
    const city = row.profiles.city as City;
    const [address] = await database
      .select()
      .from(addresses)
      .where(
        and(eq(addresses.userId, userId), eq(addresses.isDefault, true), eq(addresses.city, city)),
      );
    return {
      user_id: userId,
      name: row.users.name,
      email: row.users.email,
      diet: row.profiles.diet as Diet,
      allergens: row.profiles.allergens as Allergen[],
      unverifiable_allergens: row.profiles.unverifiableAllergens,
      city,
      budget: row.profiles.budgetPaise === null ? null : toRupees(row.profiles.budgetPaise),
      delivery_location: address
        ? {
            label: `${address.label}: ${address.line}`,
            latitude: address.latitude,
            longitude: address.longitude,
          }
        : cityCentre(city),
      version: row.profiles.version,
    };
  }

  const toAddress = (row: AddressRow) => ({
    id: row.id,
    label: row.label,
    line: row.line,
    city: row.city as City,
    latitude: row.latitude,
    longitude: row.longitude,
    is_default: row.isDefault,
  });

  return {
    read,

    async update(userId: string, changes: ProfileUpdate): Promise<Profile> {
      const { name, diet, allergens, city, budget } = changes;
      await database.transaction(async (tx) => {
        await tx
          .update(profiles)
          .set({
            ...bumpVersion,
            ...(diet && { diet }),
            ...(city && { city: requireCity(city) }),
            ...(allergens && allergenColumns(allergens)),
            ...(budget !== undefined && {
              budgetPaise: budget === null ? null : toPaise(budget),
            }),
          })
          .where(eq(profiles.userId, userId));
        if (name) await tx.update(users).set({ name }).where(eq(users.id, userId));
      });
      return read(userId);
    },

    async listAddresses(userId: string) {
      const rows = await database
        .select()
        .from(addresses)
        .where(eq(addresses.userId, userId))
        .orderBy(asc(addresses.createdAt));
      return rows.map(toAddress);
    },

    /** A new default address also moves the user's ordering city to it. */
    async addAddress(userId: string, input: AddressInput) {
      const city = requireCity(input.city);
      const centre = cityCentre(city);
      const row = {
        id: randomUUID(),
        userId,
        label: input.label,
        line: input.line,
        city,
        latitude: input.latitude ?? centre.latitude,
        longitude: input.longitude ?? centre.longitude,
        isDefault: input.is_default,
      };
      const saved = await database.transaction(async (tx) => {
        if (row.isDefault) {
          await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
        }
        const [inserted] = await tx.insert(addresses).values(row).returning();
        await tx
          .update(profiles)
          .set({ ...bumpVersion, ...(row.isDefault && { city }) })
          .where(eq(profiles.userId, userId));
        return inserted as AddressRow;
      });
      return toAddress(saved);
    },

    async removeAddress(userId: string, addressId: string): Promise<void> {
      await database.transaction(async (tx) => {
        const removed = await tx
          .delete(addresses)
          .where(and(eq(addresses.id, addressId), eq(addresses.userId, userId)))
          .returning({ id: addresses.id });
        if (removed.length === 0) throw notFound('Address');
        await tx.update(profiles).set(bumpVersion).where(eq(profiles.userId, userId));
      });
    },
  };
}

export type Profiles = ReturnType<typeof createProfiles>;
