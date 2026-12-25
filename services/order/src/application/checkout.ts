/**
 * Preview and place. The confirmation id lives here, not in a model: it is bound to one user, one
 * cart version and one profile version, expires, and can create at most one order.
 */
import { randomUUID } from 'node:crypto';
import {
  type Approval,
  approvalSummarySchema,
  type CartSnapshot,
  cartSnapshotSchema,
  HIGH_VALUE_THRESHOLD_PAISE,
  type Preview,
  toPaise,
} from '@twiggy/contracts';
import { AppError, type CallContext, type Database, type ServiceClient } from '@twiggy/service-kit';
import { and, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  CONFIRMATION_LIFETIME_MS,
  hashConfirmationId,
  newConfirmationId,
} from '../domain/confirmation.ts';
import type { PublishEvent } from '../infrastructure/events.ts';
import {
  confirmations,
  orderItems,
  orders,
  outbox,
  statusHistory,
} from '../infrastructure/schema.ts';
import type { Outbox } from './outbox.ts';

const CLAIM_SECONDS = 30;
const nothing = z.unknown();

export interface Dependencies {
  database: Database;
  cart: ServiceClient;
  outbox: Outbox;
  publish: PublishEvent;
}

export function createCheckout({ database, cart, outbox: pending, publish }: Dependencies) {
  const snapshotOf = (context: CallContext) =>
    cart('/v1/internal/cart/snapshot', { ...context, response: cartSnapshotSchema });

  /** A cart that may be ordered has items and no problems. */
  function assertOrderable(snapshot: CartSnapshot) {
    if (snapshot.items.length === 0) throw new AppError('CART_EMPTY', 'The cart is empty');
    const [problem] = snapshot.problems;
    if (problem) throw new AppError(problem.code, problem.message);
    const { restaurant, eta_minutes: eta, delivery_address: address } = snapshot;
    if (!restaurant || eta === null || !address) {
      throw new AppError('CART_CHANGED', 'The cart is incomplete. Preview it again');
    }
    return { restaurant, eta, address };
  }

  async function claim(
    userId: string,
    idHash: string,
    approveHighValue: boolean,
    assistant: boolean,
  ) {
    const [found] = await database
      .select()
      .from(confirmations)
      .where(and(eq(confirmations.idHash, idHash), eq(confirmations.userId, userId)));
    // Another user's id is indistinguishable from one that never existed.
    if (!found) {
      throw new AppError(
        'CONFIRMATION_INVALID',
        'Unknown confirmation id. Preview the order first',
      );
    }
    if (found.status === 'USED') {
      throw new AppError('CONFIRMATION_USED', 'This confirmation has already placed an order', {
        order_id: found.orderId,
      });
    }
    if (found.expiresAt.getTime() <= Date.now()) {
      throw new AppError('CONFIRMATION_EXPIRED', 'The confirmation expired. Preview again');
    }
    // Asked before claiming, so the user's approval can follow with the same id.
    if (assistant && found.approval !== 'APPROVED') await askTheUser(idHash, found.approval);
    if (found.totalPaise > HIGH_VALUE_THRESHOLD_PAISE && !approveHighValue) {
      throw new AppError(
        'HIGH_VALUE_APPROVAL_REQUIRED',
        'This order is above ₹2,000. Ask the user to approve the amount, then retry',
        { total: found.totalPaise / 100 },
      );
    }
    const token = randomUUID();
    const claimed = await database
      .update(confirmations)
      .set({
        status: 'CLAIMED',
        claimToken: token,
        claimedUntil: sql`now() + make_interval(secs => ${CLAIM_SECONDS})`,
      })
      .where(
        and(
          eq(confirmations.idHash, idHash),
          eq(confirmations.userId, userId),
          gt(confirmations.expiresAt, sql`now()`),
          or(
            eq(confirmations.status, 'PENDING'),
            and(eq(confirmations.status, 'CLAIMED'), lt(confirmations.claimedUntil, sql`now()`)),
          ),
        ),
      )
      .returning({ idHash: confirmations.idHash });
    if (claimed.length === 0) {
      throw new AppError('CONFIRMATION_USED', 'This confirmation is already being used');
    }
    return { token, confirmation: found };
  }

  /** Puts the order in front of the user. Only they can answer, on the website. */
  async function askTheUser(idHash: string, approval: string | null): Promise<never> {
    if (approval === 'REJECTED') {
      throw new AppError('CONFIRMATION_INVALID', 'The user turned this order down');
    }
    await database
      .update(confirmations)
      .set({ approval: 'REQUIRED' })
      .where(and(eq(confirmations.idHash, idHash), isNull(confirmations.approval)));
    throw new AppError(
      'APPROVAL_REQUIRED',
      'Waiting for the user to approve this on the Orders page of the Twiggy website. Ask them to, then call place_order again with the same confirmation id',
    );
  }

  return {
    /** Orders waiting for the user's answer. */
    async awaitingApproval(userId: string): Promise<Approval[]> {
      const waiting = await database
        .select()
        .from(confirmations)
        .where(
          and(
            eq(confirmations.userId, userId),
            eq(confirmations.approval, 'REQUIRED'),
            eq(confirmations.status, 'PENDING'),
            gt(confirmations.expiresAt, sql`now()`),
          ),
        );
      return waiting.map((found) => ({
        ...approvalSummarySchema.parse(found.summary),
        approval_id: found.idHash,
        expires_at: found.expiresAt.toISOString(),
      }));
    },

    async answer(userId: string, approvalId: string, approval: 'APPROVED' | 'REJECTED') {
      const answered = await database
        .update(confirmations)
        .set({ approval })
        .where(
          and(
            eq(confirmations.idHash, approvalId),
            eq(confirmations.userId, userId),
            eq(confirmations.approval, 'REQUIRED'),
            gt(confirmations.expiresAt, sql`now()`),
          ),
        )
        .returning({ idHash: confirmations.idHash });
      if (answered.length === 0)
        throw new AppError('NOT_FOUND', 'This request is no longer waiting');
    },

    async preview(userId: string, context: CallContext): Promise<Preview> {
      // Otherwise a cart that was already ordered could still be there to order again.
      await pending.settle(userId);
      const snapshot = await snapshotOf(context);
      const { restaurant, eta, address } = assertOrderable(snapshot);
      const id = newConfirmationId();
      const expiresAt = new Date(Date.now() + CONFIRMATION_LIFETIME_MS);
      await database.transaction(async (tx) => {
        // A new preview replaces any earlier one still waiting.
        await tx
          .delete(confirmations)
          .where(and(eq(confirmations.userId, userId), eq(confirmations.status, 'PENDING')));
        await tx.insert(confirmations).values({
          idHash: hashConfirmationId(id),
          userId,
          cartVersion: snapshot.version,
          profileVersion: snapshot.profile_version,
          totalPaise: toPaise(snapshot.total),
          status: 'PENDING',
          expiresAt,
          summary: approvalSummarySchema.parse({
            restaurant_name: restaurant.name,
            items: snapshot.items,
            total: snapshot.total,
            delivery_address: address,
          }),
        });
      });
      return {
        confirmation_id: id,
        expires_at: expiresAt.toISOString(),
        restaurant,
        items: snapshot.items,
        subtotal: snapshot.subtotal,
        delivery_fee: snapshot.delivery_fee,
        tax: snapshot.tax,
        total: snapshot.total,
        eta_minutes: eta,
        delivery_address: address,
        payment_method: 'CASH_ON_DELIVERY',
        requires_high_value_approval: toPaise(snapshot.total) > HIGH_VALUE_THRESHOLD_PAISE,
      };
    },

    /** Returns the new order's id. */
    async place(
      userId: string,
      confirmationId: string,
      approveHighValue: boolean,
      context: CallContext,
      /** An outside assistant is asking, so the user has to approve first. */
      assistant = false,
    ): Promise<string> {
      await pending.settle(userId);
      const idHash = hashConfirmationId(confirmationId);
      const { token, confirmation } = await claim(userId, idHash, approveHighValue, assistant);
      const orderId = randomUUID();
      try {
        // Freeze the cart at the previewed version, then check everything again.
        await cart('/v1/internal/cart/lock', {
          ...context,
          method: 'POST',
          body: { version: confirmation.cartVersion, lock_id: token },
          response: nothing,
          idempotent: true,
        });
        const snapshot = await snapshotOf(context);
        const { restaurant, eta, address } = assertOrderable(snapshot);
        if (
          snapshot.profile_version !== confirmation.profileVersion ||
          toPaise(snapshot.total) !== confirmation.totalPaise
        ) {
          throw new AppError('CART_CHANGED', 'Your profile or prices changed. Preview again');
        }

        await database.transaction(async (tx) => {
          const used = await tx
            .update(confirmations)
            .set({ status: 'USED', orderId })
            .where(and(eq(confirmations.idHash, idHash), eq(confirmations.claimToken, token)))
            .returning({ idHash: confirmations.idHash });
          if (used.length === 0) {
            throw new AppError('CONFIRMATION_USED', 'This confirmation was taken over');
          }
          await tx.insert(orders).values({
            id: orderId,
            userId,
            confirmationHash: idHash,
            status: 'PLACED',
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            subtotalPaise: toPaise(snapshot.subtotal),
            deliveryFeePaise: toPaise(snapshot.delivery_fee),
            taxPaise: toPaise(snapshot.tax),
            totalPaise: toPaise(snapshot.total),
            deliveryAddress: address,
            etaMinutes: eta,
          });
          await tx.insert(orderItems).values(
            snapshot.items.map(({ blocked_by: _checked, ...item }, position) => ({
              orderId,
              position,
              item,
            })),
          );
          await tx.insert(statusHistory).values({ orderId, status: 'PLACED' });
          await tx
            .insert(outbox)
            .values({ payload: { user_id: userId, version: confirmation.cartVersion } });
        });
      } catch (error) {
        await Promise.allSettled([
          cart('/v1/internal/cart/release', {
            ...context,
            method: 'POST',
            body: { lock_id: token },
            response: nothing,
          }),
          database
            .update(confirmations)
            .set({ status: 'PENDING', claimToken: null, claimedUntil: null })
            .where(
              and(
                eq(confirmations.idHash, idHash),
                eq(confirmations.claimToken, token),
                eq(confirmations.status, 'CLAIMED'),
              ),
            ),
        ]);
        throw error;
      }

      publish({
        user_id: userId,
        order_id: orderId,
        status: 'PLACED',
        at: new Date().toISOString(),
      });
      // The order stands even if this fails; the outbox loop retries it.
      await pending.flush().catch(() => undefined);
      return orderId;
    },
  };
}

export type Checkout = ReturnType<typeof createCheckout>;
